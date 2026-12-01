import logging
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.auth.google_oauth import router as auth_router
from app.calendar.google_calendar import router as calendar_router
from app.ingest.agent_ws import router as agent_ws_router
from app.dashboard.live_ws import router as live_ws_router
from app.automation.n8n_webhook import router as n8n_router
from app.db.supabase_client import (
    get_supabase,
    create_or_update_meeting,
    get_meeting,
    get_meeting_transcripts
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("meeting-notetaker-backend")

app = FastAPI(
    title="Meeting Notetaker API",
    description="Botless dual-audio AI meeting assistant backend",
    version="1.0.0"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all for local dev & frontends
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register Routers
app.include_router(auth_router)
app.include_router(calendar_router)
app.include_router(agent_ws_router)
app.include_router(live_ws_router)
app.include_router(n8n_router)

@app.get("/health")
async def health_check():
    """Service health check endpoint."""
    return {
        "status": "healthy",
        "service": "meeting-notetaker-backend",
        "sarvam_configured": bool(settings.SARVAM_API_KEY),
        "google_oauth_configured": bool(settings.GOOGLE_CLIENT_ID),
        "n8n_configured": bool(settings.N8N_TRANSCRIPT_WEBHOOK_URL)
    }

# Additional REST endpoints for frontend

@app.get("/api/meetings")
async def list_meetings(user_id: str = Query(...)):
    """Lists all meetings for a user."""
    supabase = get_supabase()
    res = supabase.table("meetings").select("*, calendar_events(*)").eq("user_id", user_id).order("created_at", desc=True).execute()
    return {"meetings": res.data or []}

@app.post("/api/meetings")
async def create_meeting(meeting: dict):
    """Creates a new meeting."""
    created = create_or_update_meeting(meeting)
    return created

@app.get("/api/meetings/{meeting_id}")
async def get_meeting_details(meeting_id: str):
    """Gets meeting details along with transcript segments and notes."""
    supabase = get_supabase()
    meeting = get_meeting(meeting_id)
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    transcripts = get_meeting_transcripts(meeting_id)
    notes_res = supabase.table("notes").select("*").eq("meeting_id", meeting_id).execute()
    actions_res = supabase.table("action_items").select("*").eq("meeting_id", meeting_id).execute()

    return {
        "meeting": meeting,
        "transcripts": transcripts,
        "notes": notes_res.data or [],
        "action_items": actions_res.data or []
    }

@app.get("/api/action-items")
async def list_action_items(user_id: str = Query(...)):
    """Lists all action items for meetings belonging to user."""
    supabase = get_supabase()
    # Query action items for user's meetings
    res = supabase.table("action_items").select("*, meetings!inner(user_id, title)").eq("meetings.user_id", user_id).order("created_at", desc=True).execute()
    return {"action_items": res.data or []}

@app.patch("/api/action-items/{item_id}")
async def update_action_item(item_id: str, update: dict):
    """Updates action item status or description."""
    supabase = get_supabase()
    res = supabase.table("action_items").update(update).eq("id", item_id).execute()
    return res.data[0] if res.data else {}

@app.get("/api/notes")
async def list_notes(user_id: str = Query(...)):
    """Lists all notes for meetings belonging to user."""
    supabase = get_supabase()
    res = supabase.table("notes").select("*, meetings!inner(user_id, title, started_at)").eq("meetings.user_id", user_id).order("created_at", desc=True).execute()
    return {"notes": res.data or []}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.BACKEND_PORT, reload=True)
