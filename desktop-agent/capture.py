import asyncio
import logging
import platform
import struct
import numpy as np
from typing import Callable, Optional

logger = logging.getLogger("desktop-capture")

# Target audio format for Sarvam STT: 16000Hz, 16-bit mono PCM
SAMPLE_RATE = 16000
CHUNK_DURATION_MS = 250  # 250ms per chunk
CHUNK_SIZE = int(SAMPLE_RATE * (CHUNK_DURATION_MS / 1000.0))

class DualAudioCapture:
    """Captures dual audio channels on Windows: Microphone ('you') and System Loopback ('them')."""

    def __init__(self, on_audio_chunk: Callable[[str, bytes], Any]):
        self.on_audio_chunk = on_audio_chunk
        self.is_running = False
        self.mic_stream = None
        self.loopback_stream = None
        self._pa = None

    def start(self):
        """Initializes and starts microphone and loopback audio recording."""
        self.is_running = True
        logger.info("Initializing DualAudioCapture engine...")

        if platform.system() == "Windows":
            self._start_windows_capture()
        else:
            self._start_sounddevice_capture()

    def _start_windows_capture(self):
        """Uses pyaudiowpatch on Windows for native WASAPI loopback + mic capture."""
        try:
            import pyaudiowpatch as pyaudio

            self._pa = pyaudio.PyAudio()

            # 1. Locate default WASAPI host API
            wasapi_info = self._pa.get_host_api_info_by_type(pyaudio.paWASAPI)
            default_speakers = self._pa.get_device_info_by_index(wasapi_info["defaultOutputDevice"])
            
            # Find loopback device for default speakers
            if not default_speakers.get("isLoopbackDevice"):
                for loopback in self._pa.get_loopback_device_info_generator():
                    if default_speakers["name"] in loopback["name"]:
                        default_speakers = loopback
                        break

            # Find default mic
            default_mic = self._pa.get_device_info_by_index(wasapi_info["defaultInputDevice"])

            logger.info(f"Using Mic Device: {default_mic['name']}")
            logger.info(f"Using Loopback Device: {default_speakers['name']}")

            # Setup Mic Callback
            def mic_callback(in_data, frame_count, time_info, status):
                if self.is_running:
                    # Convert to 16kHz mono PCM if needed
                    pcm_16k = self._resample_to_16k(in_data, int(default_mic.get("defaultSampleRate", 44100)), int(default_mic.get("maxInputChannels", 1)))
                    self.on_audio_chunk("you", pcm_16k)
                return (None, pyaudio.paContinue)

            # Setup Loopback Callback
            def loopback_callback(in_data, frame_count, time_info, status):
                if self.is_running:
                    pcm_16k = self._resample_to_16k(in_data, int(default_speakers.get("defaultSampleRate", 48000)), int(default_speakers.get("maxInputChannels", 2)))
                    self.on_audio_chunk("them", pcm_16k)
                return (None, pyaudio.paContinue)

            # Open Mic Stream
            self.mic_stream = self._pa.open(
                format=pyaudio.paInt16,
                channels=1,
                rate=SAMPLE_RATE,
                input=True,
                input_device_index=default_mic["index"],
                frames_per_buffer=CHUNK_SIZE,
                stream_callback=mic_callback
            )

            # Open Loopback Stream
            self.loopback_stream = self._pa.open(
                format=pyaudio.paInt16,
                channels=int(default_speakers.get("maxInputChannels", 2)),
                rate=int(default_speakers.get("defaultSampleRate", 48000)),
                input=True,
                input_device_index=default_speakers["index"],
                frames_per_buffer=CHUNK_SIZE,
                stream_callback=loopback_callback
            )

            self.mic_stream.start_stream()
            self.loopback_stream.start_stream()
            logger.info("Dual audio streams active (Mic + Loopback).")

        except Exception as e:
            logger.warning(f"pyaudiowpatch capture initialization failed: {e}. Falling back to sounddevice.")
            self._start_sounddevice_capture()

    def _start_sounddevice_capture(self):
        """Fallback capture using sounddevice."""
        try:
            import sounddevice as sd

            def sd_mic_callback(indata, frames, time, status):
                if self.is_running:
                    pcm_data = (indata[:, 0] * 32767).astype(np.int16).tobytes()
                    self.on_audio_chunk("you", pcm_data)

            self.mic_stream = sd.InputStream(
                samplerate=SAMPLE_RATE,
                channels=1,
                dtype='float32',
                blocksize=CHUNK_SIZE,
                callback=sd_mic_callback
            )
            self.mic_stream.start()
            logger.info("Mic capture active via sounddevice.")
        except Exception as e:
            logger.error(f"sounddevice capture also failed: {e}")

    def _resample_to_16k(self, raw_bytes: bytes, orig_rate: int, channels: int) -> bytes:
        """Converts raw PCM audio to 16kHz mono 16-bit integer PCM."""
        if orig_rate == SAMPLE_RATE and channels == 1:
            return raw_bytes
        try:
            audio_data = np.frombuffer(raw_bytes, dtype=np.int16)
            if channels > 1:
                # Downmix to mono by averaging channels
                audio_data = audio_data.reshape(-1, channels).mean(axis=1).astype(np.int16)
            if orig_rate != SAMPLE_RATE:
                # Resample
                num_target_samples = int(len(audio_data) * (SAMPLE_RATE / orig_rate))
                indices = np.linspace(0, len(audio_data) - 1, num_target_samples)
                audio_data = np.interp(indices, np.arange(len(audio_data)), audio_data).astype(np.int16)
            return audio_data.tobytes()
        except Exception:
            return raw_bytes

    def stop(self):
        """Stops and cleans up audio streams."""
        self.is_running = False
        try:
            if self.mic_stream:
                self.mic_stream.stop() if hasattr(self.mic_stream, 'stop') else self.mic_stream.stop_stream()
                self.mic_stream.close() if hasattr(self.mic_stream, 'close') else self.mic_stream.close()
            if self.loopback_stream:
                self.loopback_stream.stop_stream()
                self.loopback_stream.close()
            if self._pa:
                self._pa.terminate()
        except Exception as e:
            logger.warning(f"Error during audio cleanup: {e}")
        logger.info("Dual audio capture engine stopped.")
