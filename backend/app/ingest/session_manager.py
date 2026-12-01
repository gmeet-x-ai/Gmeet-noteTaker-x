import asyncio
import logging
import json
from datetime import datetime
from typing import Dict, List, Set, Optional, Any
from fastapi import WebSocket
from app.transcription.sarvam_client import SarvamStreamingSession
from app.transcription.merge import persist_segment, merge_and_sort_transcripts
from app.db.supabase_client import (
    create_or_update_meeting,
    get_meeting,
    get_meeting_transcripts
)

logger = logging.getLogger(__name__)

class ActiveMeetingSession:
    """Coordinates audio ingest, dual Sarvam STT streams, live dashboard broadcasts, and persistence."""

    def __init__(self, meeting_id: str, user_id: Optional[str] = None):
        self.meeting_id = meeting_id
        self.user_id = user_id
        self.dashboard_clients: Set[WebSocket] = set()
        self.agent_clients: Set[WebSocket] = set()
        
        # Dual Sarvam STT streaming sessions
        self.sarvam_you: Optional[SarvamStreamingSession] = None
        self.sarvam_them: Optional[SarvamStreamingSession] = None
        
        # In-memory buffer of segments for live session
        self.segments: List[Dict[str, Any]] = []
        self.is_active = False
        self.start_time: Optional[datetime] = None

    async def start(self):
        """Initializes both Sarvam streaming sessions."""
        if self.is_active:
            return

        self.is_active = True
        self.start_time = datetime.utcnow()
        logger.info(f"Starting meeting session {self.meeting_id}")

        # Update DB meeting status to 'recording'
        try:
            create_or_update_meeting({
                "id": self.meeting_id,
                "status": "recording",
                "started_at": self.start_time.isoformat()
            })
        except Exception as e:
            logger.warning(f"Failed to update meeting status to recording: {e}")

        # Initialize Sarvam You & Them sessions
        self.sarvam_you = SarvamStreamingSession(
            speaker="you",
            meeting_id=self.meeting_id,
            on_transcript=self.handle_transcript_segment
        )
        self.sarvam_them = SarvamStreamingSession(
            speaker="them",
            meeting_id=self.meeting_id,
            on_transcript=self.handle_transcript_segment
        )

        await self.sarvam_you.start()
        await self.sarvam_them.start()

        # Broadcast session start
        await self.broadcast_event({
            "type": "session_status",
            "status": "recording",
            "meeting_id": self.meeting_id,
            "started_at": self.start_time.isoformat()
        })

    async def feed_audio(self, speaker: str, pcm_data: bytes):
        """Routes PCM audio data to the appropriate Sarvam stream."""
        if not self.is_active:
            await self.start()

        if speaker == "you" and self.sarvam_you:
            await self.sarvam_you.feed_audio(pcm_data)
        elif speaker == "them" and self.sarvam_them:
            await self.sarvam_them.feed_audio(pcm_data)

    async def handle_transcript_segment(self, segment: Dict[str, Any]):
        """Handles incoming transcript segment: buffers, broadcasts to dashboard, and persists."""
        self.segments.append(segment)

        # Broadcast to all live dashboard WebSockets
        delta_payload = {
            "type": "transcript_segment",
            "meeting_id": self.meeting_id,
            "speaker": segment["speaker"],
            "text": segment["text"],
            "start_ts": segment.get("start_ts", 0.0),
            "end_ts": segment.get("end_ts", 0.0),
            "is_final": segment.get("is_final", False),
            "timestamp": datetime.utcnow().isoformat()
        }
        await self.broadcast_event(delta_payload)

        # Incrementally persist to Supabase if final
        if segment.get("is_final", True):
            asyncio.create_task(persist_segment(segment))

    async def broadcast_event(self, payload: Dict[str, Any]):
        """Sends a JSON payload to all connected frontend dashboard clients."""
        dead_clients = set()
        message_str = json.dumps(payload)

        for client in list(self.dashboard_clients):
            try:
                await client.send_text(message_str)
            except Exception:
                dead_clients.add(client)

        for dead in dead_clients:
            self.dashboard_clients.discard(dead)

    def add_dashboard_client(self, ws: WebSocket):
        self.dashboard_clients.add(ws)

    def remove_dashboard_client(self, ws: WebSocket):
        self.dashboard_clients.discard(ws)

    def add_agent_client(self, ws: WebSocket):
        self.agent_clients.add(ws)

    def remove_agent_client(self, ws: WebSocket):
        self.agent_clients.discard(ws)

    async def stop(self) -> List[Dict[str, Any]]:
        """Stops the meeting, cleans up STT, and returns full merged transcript."""
        self.is_active = False
        ended_at = datetime.utcnow()

        if self.sarvam_you:
            await self.sarvam_you.stop()
        if self.sarvam_them:
            await self.sarvam_them.stop()

        # Update meeting status in Supabase to 'processing'
        try:
            create_or_update_meeting({
                "id": self.meeting_id,
                "status": "processing",
                "ended_at": ended_at.isoformat()
            })
        except Exception as e:
            logger.warning(f"Failed to update meeting status to processing: {e}")

        # Broadcast end to live viewers
        await self.broadcast_event({
            "type": "session_status",
            "status": "processing",
            "meeting_id": self.meeting_id,
            "ended_at": ended_at.isoformat()
        })

        # Fetch all transcript segments from DB or local memory
        db_segments = get_meeting_transcripts(self.meeting_id)
        all_segments = db_segments if db_segments else self.segments
        sorted_transcripts = merge_and_sort_transcripts(all_segments)

        return sorted_transcripts

class SessionManager:
    """Singleton registry for active meeting sessions."""

    def __init__(self):
        self.active_sessions: Dict[str, ActiveMeetingSession] = {}

    def get_or_create_session(self, meeting_id: str, user_id: Optional[str] = None) -> ActiveMeetingSession:
        if meeting_id not in self.active_sessions:
            self.active_sessions[meeting_id] = ActiveMeetingSession(meeting_id, user_id)
        return self.active_sessions[meeting_id]

    def get_session(self, meeting_id: str) -> Optional[ActiveMeetingSession]:
        return self.active_sessions.get(meeting_id)

    async def close_session(self, meeting_id: str) -> Optional[List[Dict[str, Any]]]:
        session = self.active_sessions.pop(meeting_id, None)
        if session:
            return await session.stop()
        return None

session_manager = SessionManager()
