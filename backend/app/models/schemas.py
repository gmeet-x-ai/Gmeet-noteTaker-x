from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any, Literal
from datetime import datetime
from uuid import UUID

# User Schemas
class UserBase(BaseModel):
    email: str
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None

class UserResponse(UserBase):
    id: UUID
    created_at: datetime

# Calendar Schemas
class Attendee(BaseModel):
    email: str
    name: Optional[str] = None
    response_status: Optional[str] = None
    organizer: Optional[bool] = False

class CalendarEventBase(BaseModel):
    google_event_id: Optional[str] = None
    title: str
    start_time: datetime
    end_time: datetime
    meet_link: Optional[str] = None
    attendees: List[Dict[str, Any]] = []

class CalendarEventCreate(CalendarEventBase):
    user_id: UUID

class CalendarEventResponse(CalendarEventBase):
    id: UUID
    user_id: UUID
    created_at: datetime

# Meeting Schemas
MeetingStatus = Literal["scheduled", "recording", "processing", "complete"]

class MeetingBase(BaseModel):
    title: str
    calendar_event_id: Optional[UUID] = None
    status: MeetingStatus = "scheduled"

class MeetingCreate(MeetingBase):
    user_id: UUID

class MeetingUpdate(BaseModel):
    title: Optional[str] = None
    status: Optional[MeetingStatus] = None
    started_at: Optional[datetime] = None
    ended_at: Optional[datetime] = None

class MeetingResponse(MeetingBase):
    id: UUID
    user_id: UUID
    started_at: Optional[datetime] = None
    ended_at: Optional[datetime] = None
    created_at: datetime

# Transcript Segment Schemas
SpeakerType = Literal["you", "them"]

class TranscriptSegmentBase(BaseModel):
    speaker: SpeakerType
    text: str
    start_ts: float = 0.0
    end_ts: float = 0.0

class TranscriptSegmentCreate(TranscriptSegmentBase):
    meeting_id: UUID

class TranscriptSegmentResponse(TranscriptSegmentBase):
    id: UUID
    meeting_id: UUID
    created_at: datetime

class LiveTranscriptDelta(BaseModel):
    type: Literal["transcript_delta", "transcript_final", "session_status", "error"] = "transcript_delta"
    speaker: SpeakerType
    text: str
    start_ts: float = 0.0
    end_ts: float = 0.0
    is_final: bool = False
    timestamp: datetime = Field(default_factory=datetime.utcnow)

# Notes Schemas
NoteStatus = Literal["draft", "sent", "follow_up_sent"]

class NoteBase(BaseModel):
    summary: str
    status: NoteStatus = "draft"
    sent_at: Optional[datetime] = None

class NoteCreate(NoteBase):
    meeting_id: UUID

class NoteResponse(NoteBase):
    id: UUID
    meeting_id: UUID
    created_at: datetime

# Action Item Schemas
ActionItemStatus = Literal["open", "done"]

class ActionItemBase(BaseModel):
    description: str
    owner_user_id: Optional[UUID] = None
    status: ActionItemStatus = "open"

class ActionItemCreate(ActionItemBase):
    meeting_id: UUID

class ActionItemResponse(ActionItemBase):
    id: UUID
    meeting_id: UUID
    created_at: datetime

# n8n Schemas
class N8nHandoffPayload(BaseModel):
    meeting_id: str
    title: str
    started_at: Optional[str] = None
    ended_at: Optional[str] = None
    attendees: List[Dict[str, Any]] = []
    calendar_event: Optional[Dict[str, Any]] = None
    transcript: List[Dict[str, Any]] = []

class N8nCallbackPayload(BaseModel):
    meeting_id: str
    shared_secret: Optional[str] = None
    summary: Optional[str] = None
    note_status: Optional[NoteStatus] = None
    action_items: Optional[List[Dict[str, Any]]] = None
