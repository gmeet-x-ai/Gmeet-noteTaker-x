import json
import logging
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.ingest.session_manager import session_manager
from app.db.supabase_client import get_meeting_transcripts, get_meeting
from app.automation.n8n_webhook import trigger_n8n_automation

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Live Dashboard WebSocket"])

@router.websocket("/ws/live/{meeting_id}")
async def live_meeting_websocket(websocket: WebSocket, meeting_id: str):
    """Pushes real-time transcript segments to the React frontend dashboard."""
    await websocket.accept()
    logger.info(f"Dashboard client connected to live transcript for meeting: {meeting_id}")

    session = session_manager.get_or_create_session(meeting_id)
    session.add_dashboard_client(websocket)

    try:
        # 1. Send initial session state & historical segments
        meeting = get_meeting(meeting_id)
        history = get_meeting_transcripts(meeting_id)
        
        await websocket.send_json({
            "type": "init",
            "meeting_id": meeting_id,
            "status": meeting.get("status") if meeting else "recording",
            "history": history or session.segments
        })

        # 2. Listen for any control actions from frontend (e.g. End Meeting, Ping)
        while True:
            data_text = await websocket.receive_text()
            try:
                data = json.loads(data_text)
                action = data.get("action")

                if action == "ping":
                    await websocket.send_json({"type": "pong"})

                elif action == "end_meeting":
                    logger.info(f"End meeting action triggered from dashboard for {meeting_id}")
                    transcripts = await session_manager.close_session(meeting_id)
                    import asyncio
                    asyncio.create_task(trigger_n8n_automation(meeting_id, transcripts))
                    await websocket.send_json({
                        "type": "session_status",
                        "status": "complete",
                        "meeting_id": meeting_id
                    })

            except json.JSONDecodeError:
                pass

    except WebSocketDisconnect:
        logger.info(f"Dashboard client disconnected for meeting: {meeting_id}")
    except Exception as e:
        logger.error(f"Error in dashboard live WS for {meeting_id}: {e}")
    finally:
        session.remove_dashboard_client(websocket)
