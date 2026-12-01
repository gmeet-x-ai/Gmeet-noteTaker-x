import logging
from typing import Optional, Dict, Any, List
from supabase import create_client, Client
from app.config import settings

logger = logging.getLogger(__name__)

_supabase_client: Optional[Client] = None

def get_supabase() -> Client:
    """Returns a singleton Supabase client instance."""
    global _supabase_client
    if _supabase_client is None:
        key = settings.SUPABASE_SERVICE_ROLE_KEY or settings.SUPABASE_ANON_KEY
        if not key or not settings.SUPABASE_URL:
            raise ValueError("Supabase URL and Key must be configured in environment.")
        _supabase_client = create_client(settings.SUPABASE_URL, key)
        logger.info("Supabase client initialized.")
    return _supabase_client

# DB Helper Functions

def get_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    client = get_supabase()
    res = client.table("users").select("*").eq("id", user_id).execute()
    return res.data[0] if res.data else None

def upsert_user(user_data: Dict[str, Any]) -> Dict[str, Any]:
    client = get_supabase()
    res = client.table("users").upsert(user_data).execute()
    return res.data[0] if res.data else {}

def store_oauth_token(user_id: str, provider: str, access_token: str, refresh_token: Optional[str] = None, expires_at: Optional[str] = None):
    client = get_supabase()
    data = {
        "user_id": user_id,
        "provider": provider,
        "access_token": access_token,
        "updated_at": "now()"
    }
    if refresh_token:
        data["refresh_token"] = refresh_token
    if expires_at:
        data["expires_at"] = expires_at
    
    res = client.table("oauth_tokens").upsert(data, on_conflict="user_id,provider").execute()
    return res.data

def get_oauth_token(user_id: str, provider: str = "google") -> Optional[Dict[str, Any]]:
    client = get_supabase()
    res = client.table("oauth_tokens").select("*").eq("user_id", user_id).eq("provider", provider).execute()
    return res.data[0] if res.data else None

def upsert_calendar_events(events: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    if not events:
        return []
    client = get_supabase()
    res = client.table("calendar_events").upsert(events).execute()
    return res.data or []

def get_calendar_events(user_id: str) -> List[Dict[str, Any]]:
    client = get_supabase()
    res = client.table("calendar_events").select("*").eq("user_id", user_id).order("start_time", desc=False).execute()
    return res.data or []

def create_or_update_meeting(meeting_data: Dict[str, Any]) -> Dict[str, Any]:
    client = get_supabase()
    res = client.table("meetings").upsert(meeting_data).execute()
    return res.data[0] if res.data else {}

def get_meeting(meeting_id: str) -> Optional[Dict[str, Any]]:
    client = get_supabase()
    res = client.table("meetings").select("*").eq("id", meeting_id).execute()
    return res.data[0] if res.data else None

def insert_transcript_segment(segment: Dict[str, Any]) -> Dict[str, Any]:
    client = get_supabase()
    res = client.table("transcript_segments").insert(segment).execute()
    return res.data[0] if res.data else {}

def get_meeting_transcripts(meeting_id: str) -> List[Dict[str, Any]]:
    client = get_supabase()
    res = client.table("transcript_segments").select("*").eq("meeting_id", meeting_id).order("start_ts", desc=False).execute()
    return res.data or []

def upsert_note(note_data: Dict[str, Any]) -> Dict[str, Any]:
    client = get_supabase()
    res = client.table("notes").upsert(note_data).execute()
    return res.data[0] if res.data else {}

def upsert_action_items(items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    if not items:
        return []
    client = get_supabase()
    res = client.table("action_items").upsert(items).execute()
    return res.data or []
