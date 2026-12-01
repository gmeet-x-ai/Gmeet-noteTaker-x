import logging
import httpx
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, HTTPException, Header, status
from app.config import settings
from app.models.schemas import N8nCallbackPayload
from app.db.supabase_client import (
    get_meeting,
    get_meeting_transcripts,
    upsert_note,
    upsert_action_items,
    create_or_update_meeting,
    get_supabase
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/n8n", tags=["n8n Automation"])

async def trigger_n8n_automation(meeting_id: str, transcripts: Optional[List[Dict[str, Any]]] = None) -> bool:
    """Dispatches complete meeting transcript and metadata to the n8n webhook."""
    meeting = get_meeting(meeting_id)
    if not meeting:
        logger.warning(f"Meeting {meeting_id} not found when attempting to trigger n8n.")
        return False

    if transcripts is None:
        transcripts = get_meeting_transcripts(meeting_id)

    # Fetch calendar event if associated
    calendar_event = None
    attendees = []
    if meeting.get("calendar_event_id"):
        supabase = get_supabase()
        ev_res = supabase.table("calendar_events").select("*").eq("id", meeting["calendar_event_id"]).execute()
        if ev_res.data:
            calendar_event = ev_res.data[0]
            attendees = calendar_event.get("attendees", [])

    payload = {
        "meeting_id": str(meeting_id),
        "title": meeting.get("title", "Meeting"),
        "started_at": meeting.get("started_at"),
        "ended_at": meeting.get("ended_at"),
        "attendees": attendees,
        "calendar_event": calendar_event,
        "transcript": transcripts
    }

    # Update meeting status to complete
    create_or_update_meeting({
        "id": meeting_id,
        "status": "complete"
    })

    if not settings.N8N_TRANSCRIPT_WEBHOOK_URL:
        logger.info(f"N8N_TRANSCRIPT_WEBHOOK_URL not configured. Skipping webhook POST for meeting {meeting_id}.")
        return True

    logger.info(f"POSTing transcript for meeting {meeting_id} ({len(transcripts)} segments) to n8n: {settings.N8N_TRANSCRIPT_WEBHOOK_URL}")
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            headers = {"Content-Type": "application/json"}
            if settings.N8N_CALLBACK_SHARED_SECRET:
                headers["X-Secret-Token"] = settings.N8N_CALLBACK_SHARED_SECRET

            res = await client.post(
                settings.N8N_TRANSCRIPT_WEBHOOK_URL,
                json=payload,
                headers=headers
            )
            if res.status_code in (200, 201, 202):
                logger.info(f"n8n webhook received payload successfully for meeting {meeting_id}.")
                return True
            else:
                logger.warning(f"n8n webhook returned status {res.status_code}: {res.text}")
                return False
    except Exception as e:
        logger.error(f"Failed to deliver payload to n8n webhook: {e}")
        return False

@router.post("/callback")
async def n8n_callback(payload: N8nCallbackPayload, x_secret_token: Optional[str] = Header(None)):
    """Inbound callback endpoint for n8n to persist summaries, note status, and action items."""
    if settings.N8N_CALLBACK_SHARED_SECRET:
        token = x_secret_token or payload.shared_secret
        if token != settings.N8N_CALLBACK_SHARED_SECRET:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid shared secret")

    meeting_id = payload.meeting_id
    meeting = get_meeting(meeting_id)
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    # 1. Upsert Summary Note
    if payload.summary:
        note_data = {
            "meeting_id": meeting_id,
            "summary": payload.summary,
            "status": payload.note_status or "sent",
            "sent_at": "now()" if payload.note_status in ("sent", "follow_up_sent") else None
        }
        upsert_note(note_data)

    # 2. Upsert Action Items
    if payload.action_items:
        items = []
        for item in payload.action_items:
            items.append({
                "meeting_id": meeting_id,
                "description": item.get("description", ""),
                "owner_user_id": item.get("owner_user_id"),
                "status": item.get("status", "open")
            })
        upsert_action_items(items)

    return {"status": "success", "meeting_id": meeting_id}
