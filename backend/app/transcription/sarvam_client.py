import asyncio
import io
import json
import logging
import time
import wave
from typing import Callable, Optional, Dict, Any, List
import httpx
import websockets
from websockets.exceptions import ConnectionClosed
from app.config import settings

logger = logging.getLogger(__name__)

SARVAM_REST_STT_URL = "https://api.sarvam.ai/speech-to-text"

def create_wav_bytes(pcm_data: bytes, sample_rate: int = 16000) -> bytes:
    """Encapsulates raw 16kHz 16-bit mono PCM data into a standard WAV container."""
    wav_io = io.BytesIO()
    with wave.open(wav_io, "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)  # 16-bit
        wav_file.setframerate(sample_rate)
        wav_file.writeframes(pcm_data)
    return wav_io.getvalue()

class SarvamStreamingSession:
    """Manages audio buffer, live transcription via Sarvam AI API, and broadcasts to dashboard."""

    def __init__(
        self,
        speaker: str,
        meeting_id: str,
        on_transcript: Callable[[Dict[str, Any]], Any],
        language_code: Optional[str] = None
    ):
        self.speaker = speaker  # 'you' or 'them'
        self.meeting_id = meeting_id
        self.on_transcript = on_transcript
        self.language_code = language_code or settings.SARVAM_LANGUAGE_CODE
        self.is_running = False
        self.audio_queue: asyncio.Queue = asyncio.Queue(maxsize=1000)
        self.worker_task: Optional[asyncio.Task] = None
        self.start_time = time.time()
        self.chunk_buffer = bytearray()
        self.last_transcript_time = time.time()

    async def start(self):
        """Starts the audio transcription worker."""
        self.is_running = True
        self.start_time = time.time()
        self.last_transcript_time = time.time()
        self.worker_task = asyncio.create_task(self._process_audio_loop())
        logger.info(f"[{self.speaker.upper()}] Sarvam audio transcription session started for meeting {self.meeting_id}")

    async def feed_audio(self, pcm_data: bytes):
        """Receives incoming PCM audio chunk and adds it to the buffer."""
        if not self.is_running:
            return
        try:
            self.audio_queue.put_nowait(pcm_data)
        except asyncio.QueueFull:
            try:
                _ = self.audio_queue.get_nowait()
                self.audio_queue.put_nowait(pcm_data)
            except Exception:
                pass

    async def _process_audio_loop(self):
        """Buffers audio into ~2.5s chunks and transcribes via Sarvam AI."""
        # 16000 samples/sec * 2 bytes/sample * 2.5 seconds = ~80,000 bytes
        TARGET_CHUNK_BYTES = 16000 * 2 * 2.5

        while self.is_running:
            try:
                # Wait for audio chunks
                chunk = await asyncio.wait_for(self.audio_queue.get(), timeout=1.0)
                if chunk is not None:
                    self.chunk_buffer.extend(chunk)
                    self.audio_queue.task_done()

                # When we have enough audio (or after pause), transcribe
                time_since_last = time.time() - self.last_transcript_time
                if len(self.chunk_buffer) >= TARGET_CHUNK_BYTES or (len(self.chunk_buffer) >= 32000 and time_since_last > 3.0):
                    audio_to_send = bytes(self.chunk_buffer)
                    self.chunk_buffer.clear()
                    self.last_transcript_time = time.time()

                    # Transcribe chunk asynchronously
                    asyncio.create_task(self._transcribe_pcm_chunk(audio_to_send))

            except asyncio.TimeoutError:
                # If there's pending audio on timeout, transcribe it
                if len(self.chunk_buffer) >= 32000:
                    audio_to_send = bytes(self.chunk_buffer)
                    self.chunk_buffer.clear()
                    self.last_transcript_time = time.time()
                    asyncio.create_task(self._transcribe_pcm_chunk(audio_to_send))
            except Exception as e:
                logger.warning(f"[{self.speaker.upper()}] Audio processing error: {e}")
                await asyncio.sleep(0.5)

    async def _transcribe_pcm_chunk(self, pcm_data: bytes):
        """Transcribes a PCM audio buffer using Sarvam AI."""
        if not settings.SARVAM_API_KEY:
            logger.warning(f"[{self.speaker.upper()}] SARVAM_API_KEY not set. Skipping transcription.")
            return

        try:
            wav_data = create_wav_bytes(pcm_data, 16000)
            elapsed = time.time() - self.start_time
            start_ts = max(0.0, round(elapsed - 2.5, 2))
            end_ts = round(elapsed, 2)

            headers = {
                "api-subscription-key": settings.SARVAM_API_KEY,
            }

            files = {
                "file": ("audio.wav", wav_data, "audio/wav")
            }
            data = {
                "model": settings.SARVAM_MODEL or "saaras:v3",
                "language_code": self.language_code or "en-IN",
                "with_diarization": "false"
            }

            async with httpx.AsyncClient(timeout=15.0) as client:
                res = await client.post(SARVAM_REST_STT_URL, headers=headers, files=files, data=data)

                if res.status_code == 200:
                    result = res.json()
                    transcript_text = result.get("transcript", "").strip()

                    if transcript_text:
                        logger.info(f"[{self.speaker.upper()} Transcribed]: {transcript_text}")
                        segment = {
                            "speaker": self.speaker,
                            "meeting_id": self.meeting_id,
                            "text": transcript_text,
                            "start_ts": start_ts,
                            "end_ts": end_ts,
                            "is_final": True
                        }
                        if asyncio.iscoroutinefunction(self.on_transcript):
                            await self.on_transcript(segment)
                        else:
                            self.on_transcript(segment)
                else:
                    logger.warning(f"[{self.speaker.upper()}] Sarvam API returned {res.status_code}: {res.text}")

        except Exception as e:
            logger.error(f"[{self.speaker.upper()}] Error calling Sarvam STT: {e}")

    async def stop(self):
        """Stops the session and flushes any remaining audio."""
        self.is_running = False
        if len(self.chunk_buffer) >= 16000:
            audio_to_send = bytes(self.chunk_buffer)
            self.chunk_buffer.clear()
            await self._transcribe_pcm_chunk(audio_to_send)

        if self.worker_task:
            self.worker_task.cancel()
        logger.info(f"[{self.speaker.upper()}] Sarvam session stopped for meeting {self.meeting_id}")
