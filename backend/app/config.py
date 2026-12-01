import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional

# Path to root .env or backend .env
ROOT_DIR = Path(__file__).resolve().parent.parent.parent
ENV_FILE = ROOT_DIR / ".env"
BACKEND_ENV_FILE = Path(__file__).resolve().parent.parent / ".env"

class Settings(BaseSettings):
    # Supabase
    SUPABASE_URL: str = "https://fiutniqvyuxieuvtdino.supabase.co"
    SUPABASE_ANON_KEY: str = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZpdXRuaXF2eXV4aWV1dnRkaW5vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzNjQ1ODgsImV4cCI6MjEwNDk0MDU4OH0.LxKWzN1ntOvgO7No0PZO8n1v-5J2IICMnSb0bI6x3i0"
    SUPABASE_SERVICE_ROLE_KEY: Optional[str] = None

    # Google OAuth + Calendar
    GOOGLE_CLIENT_ID: Optional[str] = None
    GOOGLE_CLIENT_SECRET: Optional[str] = None
    GOOGLE_REDIRECT_URI: str = "http://localhost:8000/auth/google/callback"

    # Sarvam AI
    SARVAM_API_KEY: Optional[str] = None
    SARVAM_STREAMING_WS_URL: str = "wss://api.sarvam.ai/speech-to-text/ws"
    SARVAM_MODEL: str = "saaras:v3"
    SARVAM_LANGUAGE_CODE: str = "en-IN"

    # n8n
    N8N_TRANSCRIPT_WEBHOOK_URL: Optional[str] = None
    N8N_CALLBACK_SHARED_SECRET: Optional[str] = None

    # Application
    BACKEND_PORT: int = 8000
    FRONTEND_URL: str = "http://localhost:5173"
    JWT_SECRET: str = "meeting-notetaker-super-secret-key-2026"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRATION_MINUTES: int = 60 * 24 * 30  # 30 days

    model_config = SettingsConfigDict(
        env_file=(str(BACKEND_ENV_FILE), str(ENV_FILE)),
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
