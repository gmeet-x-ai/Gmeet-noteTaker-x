import argparse
import asyncio
import logging
import signal
import sys
import httpx
from capture import DualAudioCapture
from streamer import AudioStreamer

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("desktop-agent")

BACKEND_HTTP = "http://localhost:8000"
BACKEND_WS = "ws://localhost:8000"

async def get_or_create_active_meeting(user_id: str, title: str = "Live Meeting") -> str:
    """Fetches or creates a live meeting from the backend API."""
    async with httpx.AsyncClient() as client:
        try:
            res = await client.post(
                f"{BACKEND_HTTP}/api/meetings",
                json={"user_id": user_id, "title": title, "status": "recording"}
            )
            if res.status_code == 200:
                data = res.json()
                return data.get("id")
        except Exception as e:
            logger.warning(f"Could not reach backend to register meeting: {e}")
    
    # Fallback to demo UUID
    import uuid
    return str(uuid.uuid4())

async def main():
    parser = argparse.ArgumentParser(description="Meeting Notetaker Desktop Capture Agent")
    parser.add_argument("--meeting-id", type=str, help="Specific meeting UUID to record")
    parser.add_argument("--user-id", type=str, default="00000000-0000-0000-0000-000000000000", help="User UUID")
    parser.add_argument("--title", type=str, default="Quick Sync", help="Meeting title")
    args = parser.parse_args()

    meeting_id = args.meeting_id
    if not meeting_id:
        logger.info("No meeting ID provided. Creating active meeting session...")
        meeting_id = await get_or_create_active_meeting(args.user_id, args.title)

    logger.info(f"=== Starting Meeting Notetaker Agent ===")
    logger.info(f"Target Meeting ID: {meeting_id}")
    logger.info("Botless Dual-Audio capture: Mic (You) + WASAPI Loopback (Them)")
    logger.info("Press Ctrl+C to stop capture and trigger post-meeting automation.\n")

    # 1. Initialize Streamer
    streamer = AudioStreamer(backend_ws_url=BACKEND_WS, meeting_id=meeting_id, user_id=args.user_id)
    await streamer.start()

    loop = asyncio.get_running_loop()

    # 2. Initialize Audio Capture Engine
    def on_chunk(speaker: str, pcm_bytes: bytes):
        loop.call_soon_threadsafe(streamer.enqueue_chunk, speaker, pcm_bytes)

    capture = DualAudioCapture(on_audio_chunk=on_chunk)
    capture.start()

    # 3. Handle shutdown signals
    stop_event = asyncio.Event()

    def handle_signal():
        logger.info("\nReceived stop signal...")
        stop_event.set()

    if sys.platform != "win32":
        for s in (signal.SIGINT, signal.SIGTERM):
            loop.add_signal_handler(s, handle_signal)

    try:
        while not stop_event.is_set():
            await asyncio.sleep(0.5)
    except KeyboardInterrupt:
        logger.info("\nKeyboard interrupt received...")
    finally:
        logger.info("Stopping audio capture...")
        capture.stop()
        logger.info("Finalizing transcript and notifying backend...")
        await streamer.stop()
        logger.info("Meeting concluded successfully!")

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
