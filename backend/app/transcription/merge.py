import logging
from typing import List, Dict, Any
from app.db.supabase_client import insert_transcript_segment, get_meeting_transcripts

logger = logging.getLogger(__name__)

def merge_and_sort_transcripts(segments: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Merges and chronologically sorts transcript segments by start_ts."""
    return sorted(segments, key=lambda s: (s.get("start_ts", 0), s.get("end_ts", 0)))

async def persist_segment(segment: Dict[str, Any]) -> Dict[str, Any]:
    """Persists a final transcript segment to Supabase."""
    try:
        data = {
            "meeting_id": str(segment["meeting_id"]),
            "speaker": segment["speaker"],
            "text": segment["text"],
            "start_ts": segment.get("start_ts", 0.0),
            "end_ts": segment.get("end_ts", 0.0)
        }
        res = insert_transcript_segment(data)
        return res
    except Exception as e:
        logger.error(f"Failed to persist transcript segment to Supabase: {e}")
        return segment
