import asyncio
import json
import logging
import base64
from typing import Optional
import websockets
from websockets.exceptions import ConnectionClosed

logger = logging.getLogger("desktop-streamer")

class AudioStreamer:
    """Streams dual-channel audio to the backend via WebSocket with buffer & backoff."""

    def __init__(self, backend_ws_url: str, meeting_id: str, user_id: Optional[str] = None):
        self.backend_ws_url = backend_ws_url
        self.meeting_id = meeting_id
        self.user_id = user_id
        self.is_running = False
        self.ws = None
        self.queue: asyncio.Queue = asyncio.Queue(maxsize=2000)
        self.reconnect_attempts = 0

    async def start(self):
        """Starts the streamer connection loop."""
        self.is_running = True
        logger.info(f"Starting streamer for meeting {self.meeting_id} -> {self.backend_ws_url}")
        asyncio.create_task(self._run_loop())

    def enqueue_chunk(self, speaker: str, pcm_bytes: bytes):
        """Enqueues an audio chunk for transmission."""
        if not self.is_running:
            return
        try:
            self.queue.put_nowait((speaker, pcm_bytes))
        except asyncio.QueueFull:
            try:
                _ = self.queue.get_nowait()
                self.queue.put_nowait((speaker, pcm_bytes))
            except Exception:
                pass

    async def _run_loop(self):
        """Main reconnect and sending loop."""
        ws_endpoint = f"{self.backend_ws_url}/ws/agent/{self.meeting_id}"

        while self.is_running:
            try:
                logger.info(f"Connecting to backend WS: {ws_endpoint}...")
                async with websockets.connect(ws_endpoint, ping_interval=20, ping_timeout=10) as ws:
                    self.ws = ws
                    self.reconnect_attempts = 0
                    logger.info("Connected to backend agent ingest WebSocket!")

                    # Send start action
                    await ws.send(json.dumps({
                        "action": "start",
                        "meeting_id": self.meeting_id,
                        "user_id": self.user_id
                    }))

                    # Sender loop
                    while self.is_running:
                        speaker, pcm_bytes = await self.queue.get()
                        # Send as tagged binary packet: 0x01 for 'you', 0x02 for 'them'
                        header_byte = b"\x01" if speaker == "you" else b"\x02"
                        packet = header_byte + pcm_bytes
                        await ws.send(packet)
                        self.queue.task_done()

            except ConnectionClosed:
                logger.warning("Backend WS disconnected. Attempting to reconnect...")
            except Exception as e:
                logger.warning(f"WebSocket connection error: {e}")

            if not self.is_running:
                break

            self.reconnect_attempts += 1
            backoff = min(2 ** self.reconnect_attempts, 10)
            logger.info(f"Retrying connection in {backoff}s...")
            await asyncio.sleep(backoff)

    async def stop(self):
        """Sends stop signal and terminates the connection."""
        self.is_running = False
        if self.ws:
            try:
                await self.ws.send(json.dumps({
                    "action": "stop",
                    "meeting_id": self.meeting_id
                }))
                await self.ws.close()
            except Exception:
                pass
        logger.info("Audio streamer stopped.")
