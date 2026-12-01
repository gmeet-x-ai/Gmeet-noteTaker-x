import logging
import httpx
from datetime import datetime, timedelta, timezone
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, HTTPException, Depends, Header, Query
from app.auth.google_oauth import get_valid_google_token
from app.db.supabase_client import (
    upsert_calendar_events,
    get_calendar_events,
    create_or_update_meeting,
    get_supabase
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/calendar", tags=["Google Calendar"])

GOOGLE_CALENDAR_EVENTS_URL = "https://www.googleapis.com/calendar/v3/calendars/primary/events"

async def fetch_google_calendar_events(access_token: str) -> List[Dict[str, Any]]:
    """Calls Google Calendar API v3 to fetch upcoming events with conference/Meet links."""
    now = datetime.now(timezone.utc)
    time_min = (now - timedelta(hours=4)).isoformat()
    time_max = (now + timedelta(days=14)).isoformat()

    params = {
        "timeMin": time_min,
        "timeMax": time_max,
        "singleEvents": "true",
        "orderBy": "startTime",
        "maxResults": 50
    }

    async with httpx.AsyncClient() as client:
        res = await client.get(
            GOOGLE_CALENDAR_EVENTS_URL,
            headers={"Authorization": f"Bearer {access_token}"},
            params=params
        )

        if res.status_code != 200:
            logger.error(f"Google Calendar API error {res.status_code}: {res.text}")
            raise HTTPException(status_code=res.status_code, detail=f"Google Calendar error: {res.text}")

        data = res.json()
        raw_items = data.get("items", [])
        parsed_events = []

        for item in raw_items:
            # Extract start and end time
            start = item.get("start", {})
            end = item.get("end", {})
            start_str = start.get("dateTime") or start.get("date")
            end_str = end.get("dateTime") or end.get("date")

            if not start_str or not end_str:
                continue

            # Extract Meet link
            meet_link = item.get("hangoutLink")
            if not meet_link and "conferenceData" in item:
                entry_points = item["conferenceData"].get("entryPoints", [])
                for ep in entry_points:
                    if ep.get("entryPointType") == "video":
                        meet_link = ep.get("uri")
                        break

            # Extract attendees
            attendees = []
            for a in item.get("attendees", []):
                attendees.append({
                    "email": a.get("email"),
                    "name": a.get("displayName") or a.get("email", "").split("@")[0],
                    "response_status": a.get("responseStatus"),
                    "organizer": a.get("organizer", False)
                })

            parsed_events.append({
                "google_event_id": item.get("id"),
                "title": item.get("summary", "Untitled Meeting"),
                "start_time": start_str,
                "end_time": end_str,
                "meet_link": meet_link,
                "attendees": attendees,
                "status": item.get("status", "confirmed")
            })

        return parsed_events

@router.post("/sync")
async def sync_calendar(user_id: str = Query(..., description="User UUID")):
    """Syncs Google Calendar events for the user into Supabase."""
    token = await get_valid_google_token(user_id)
    if not token:
        raise HTTPException(
            status_code=401,
            detail="Google Calendar is not connected or token expired. Please connect Google account."
        )

    try:
        events = await fetch_google_calendar_events(token)
        formatted_events = []
        for e in events:
            formatted_events.append({
                "user_id": user_id,
                "google_event_id": e["google_event_id"],
                "title": e["title"],
                "start_time": e["start_time"],
                "end_time": e["end_time"],
                "meet_link": e["meet_link"],
                "attendees": e["attendees"]
            })

        # Save to database
        saved = upsert_calendar_events(formatted_events)

        # Also ensure meetings exist for each synced event
        for ev in saved:
            existing_meeting = get_supabase().table("meetings").select("id").eq("calendar_event_id", ev["id"]).execute()
            if not existing_meeting.data:
                create_or_update_meeting({
                    "user_id": user_id,
                    "calendar_event_id": ev["id"],
                    "title": ev["title"],
                    "status": "scheduled"
                })

        return {
            "status": "success",
            "synced_count": len(saved),
            "events": saved
        }
    except Exception as ex:
        logger.exception(f"Error syncing calendar for user {user_id}: {ex}")
        raise HTTPException(status_code=500, detail=str(ex))

@router.get("/events")
async def list_calendar_events(user_id: str = Query(..., description="User UUID")):
    """Returns stored calendar events for user."""
    events = get_calendar_events(user_id)
    return {"events": events}
