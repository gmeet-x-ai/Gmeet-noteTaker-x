import base64
import json
import logging
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.ingest.session_manager import session_manager
from app.automation.n8n_webhook import trigger_n8n_automation

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Agent Ingest WebSocket"])

@router.websocket("/ws/agent/{meeting_id}")
async def agent_audio_websocket(websocket: WebSocket, meeting_id: str):
    """Receives dual-channel audio streams (Mic='you', Loopback='them') from the Windows desktop agent."""
    await websocket.accept()
    logger.info(f"Desktop capture agent connected for meeting: {meeting_id}")

    session = session_manager.get_or_create_session(meeting_id)
    session.add_agent_client(websocket)

    try:
        while True:
            # Can receive text (control/JSON) or binary (raw tagged PCM)
            message = await websocket.receive()

            if "text" in message and message["text"]:
                try:
                    data = json.loads(message["text"])
                    action = data.get("action")

                    if action == "start":
                        user_id = data.get("user_id")
                        if user_id:
                            session.user_id = user_id
                        await session.start()
                        await websocket.send_json({"status": "started", "meeting_id": meeting_id})

                    elif action == "stop":
                        logger.info(f"Received stop signal from agent for meeting {meeting_id}")
                        transcripts = await session_manager.close_session(meeting_id)
                        # Trigger n8n webhook automation
                        import asyncio
                        asyncio.create_task(trigger_n8n_automation(meeting_id, transcripts))
                        await websocket.send_json({"status": "stopped", "meeting_id": meeting_id})
                        break

                    elif action == "audio_chunk":
                        speaker = data.get("speaker", "you")
                        audio_b64 = data.get("audio_b64")
                        if audio_b64:
                            pcm_bytes = base64.b64decode(audio_b64)
                            await session.feed_audio(speaker, pcm_bytes)

                    elif action == "transcript_direct":
                        # Support direct transcription inject (e.g. from local Whisper or test runner)
                        speaker = data.get("speaker", "you")
                        text = data.get("text", "")
                        start_ts = data.get("start_ts", 0.0)
                        end_ts = data.get("end_ts", 0.0)
                        if text:
                            await session.handle_transcript_segment({
                                "speaker": speaker,
                                "meeting_id": meeting_id,
                                "text": text,
                                "start_ts": start_ts,
                                "end_ts": end_ts,
                                "is_final": True
                            })

                except json.JSONDecodeError:
                    logger.warning("Invalid JSON received from agent WS.")

            elif "bytes" in message and message["bytes"]:
                raw_bytes = message["bytes"]
                if len(raw_bytes) > 1:
                    header_byte = raw_bytes[0]
                    pcm_data = raw_bytes[1:]
                    # 1 = 'you' (mic), 2 = 'them' (loopback)
                    speaker = "you" if header_byte == 1 else "them"
                    await session.feed_audio(speaker, pcm_data)

    except WebSocketDisconnect:
        logger.info(f"Desktop agent disconnected for meeting: {meeting_id}")
    except Exception as e:
        logger.error(f"Error in agent WS for meeting {meeting_id}: {e}")
    finally:
        session.remove_agent_client(websocket)
