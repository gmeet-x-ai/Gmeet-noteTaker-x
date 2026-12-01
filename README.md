# Meeting Notetaker — Botless Dual-Audio AI Meeting Assistant

> **Discreet, botless AI meeting assistant that captures microphone and system audio directly on your device, transcribes both streams live in parallel via Sarvam AI, and auto-dispatches structured notes and action items after every call.**

---

## 🌟 Overview

Unlike traditional meeting bots that join as an awkward visible participant in your calls, **Meeting Notetaker** runs discreetly on your local machine. It uses Windows WASAPI audio subsystem capture to separate:
1. **Microphone Audio (You)** — What you speak.
2. **System Audio Loopback (Them)** — What other participants say on Google Meet.

Both streams are relayed in real time to **Sarvam AI STT** (`saaras:v3`), streamed live to a React dual-pane dashboard, and posted to **n8n** at meeting conclusion to email structured summaries and assign action items.

```
                  ┌──────────────────────────────────────────────────┐
                  │              Windows Desktop Agent               │
                  │  (WASAPI Direct Mic + Speaker Loopback Capture)  │
                  └─────────────┬──────────────────────┬─────────────┘
                                │ (Mic PCM: "you")     │ (Loopback PCM: "them")
                                ▼                      ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           FastAPI Python Backend                                │
│                         (Session & Ingest Manager)                              │
└──────────────┬─────────────────────────┬────────────────────────┬───────────────┘
               │ (Stream 1)              │ (Stream 2)             │
               ▼                         ▼                        │ (Live WS Broadcast)
┌──────────────────────────┐ ┌──────────────────────────┐         ▼
│    Sarvam AI STT (You)   │ │   Sarvam AI STT (Them)   │ ┌───────────────────────┐
│     (Streaming WS)       │ │     (Streaming WS)       │ │   React Frontend      │
└──────────────┬───────────┘ └───────────┬──────────────┘ │   (Stitch UI Design   │
               │                         │                │   Dual-Pane Stream)   │
               └───────────┬─────────────┘                └───────────────────────┘
                           ▼
               ┌───────────────────────┐
               │    Supabase Postgres  │
               │  (RLS + Realtime Sync)│
               └───────────┬───────────┘
                           │ (Meeting End)
                           ▼
               ┌───────────────────────┐
               │   n8n Automation      │
               │ (Notes & Email Handoff│
               └───────────────────────┘
```

---

## ⚡ Key Features

- **🛡️ 100% Botless Privacy**: No bot joins the call. Audio is captured directly from the OS audio engine.
- **🎙️ Dual-Audio You vs. Them Split**: Physical separation between your speech and remote attendees without relying on complex speaker diarization models.
- **⚡ Live Streaming Transcription**: Sub-second transcript updates via Sarvam AI (`saaras:v3`) streaming STT WebSocket.
- **🎨 Stitch UI & Lumina Dual Note Design System**: Pixel-perfect design built with Plus Jakarta Sans typography, pill geometry, luminous gradients, and glassmorphic depth.
- **📅 Google Calendar & Meet Sync**: Auto-syncs upcoming calls, extracts Google Meet links, and enables 1-click recording.
- **🤖 Post-Meeting n8n Handoff**: Auto-compiles the merged chronological transcript and dispatches to n8n webhooks for AI summarization and email delivery.
- **🔒 Supabase System of Record**: Row Level Security (RLS) on all tables (`users`, `oauth_tokens`, `calendar_events`, `meetings`, `transcript_segments`, `notes`, `action_items`).

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, TanStack React Query, Lucide Icons |
| **Backend** | Python 3.11+, FastAPI, WebSockets, Uvicorn, HTTPX, Pydantic v2 |
| **Desktop Agent** | Python, `pyaudiowpatch` (Windows WASAPI loopback + mic), `sounddevice`, `numpy` |
| **Database & Auth** | Supabase (PostgreSQL 17 + Row Level Security + Realtime) |
| **AI Transcription** | Sarvam AI Realtime Speech-to-Text WebSocket API (`saaras:v3`) |
| **Automation** | n8n Webhook Workflow (Notes generation & email delivery) |

---

## 📁 Repository Structure

```
Gmeet ai agent/
├── backend/
│   ├── app/
│   │   ├── auth/
│   │   │   └── google_oauth.py       # Google OAuth 2.0 flow & token refresh
│   │   ├── calendar/
│   │   │   └── google_calendar.py    # Google Calendar event & Meet link sync
│   │   ├── ingest/
│   │   │   ├── agent_ws.py           # Audio ingest WebSocket from desktop agent
│   │   │   └── session_manager.py    # Dual Sarvam stream coordinator
│   │   ├── transcription/
│   │   │   ├── sarvam_client.py      # Sarvam AI streaming STT WebSocket client
│   │   │   └── merge.py              # Chronological transcript merger & DB persistence
│   │   ├── dashboard/
│   │   │   └── live_ws.py            # Live transcript broadcast WebSocket to frontend
│   │   ├── automation/
│   │   │   └── n8n_webhook.py        # Post-meeting handoff to n8n webhook
│   │   ├── db/
│   │   │   └── supabase_client.py    # Supabase client wrapper & queries
│   │   ├── models/
│   │   │   └── schemas.py            # Pydantic models for all entities
│   │   ├── config.py                 # Pydantic BaseSettings environment config
│   │   └── main.py                   # FastAPI application entry point
│   └── requirements.txt
├── desktop-agent/
│   ├── capture.py                    # WASAPI dual-audio capture (Mic + Speaker Loopback)
│   ├── streamer.py                   # Resilient WebSocket audio streaming client
│   ├── main.py                       # Desktop agent CLI runner
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/               # Sidebar, TopBar (Stitch UI)
│   │   │   └── transcript/           # DualPaneTranscript, SpeakerChip
│   │   ├── hooks/
│   │   │   ├── useAuth.ts            # Google & Supabase auth hook
│   │   │   ├── useCalendar.ts        # Calendar sync & realtime query hook
│   │   │   └── useLiveTranscript.ts  # WebSocket live transcript hook
│   │   ├── routes/
│   │   │   ├── landing.tsx           # Marketing Landing Page
│   │   │   ├── login-modal.tsx       # Auth Modal
│   │   │   └── dashboard/            # Overview, Live Meeting, All Meetings, Action Items, Calendar...
│   │   ├── styles/
│   │   │   └── tokens.css            # Lumina Dual Note design tokens
│   │   ├── App.tsx                   # React Router
│   │   └── main.tsx
│   ├── tailwind.config.ts
│   └── package.json
├── Project info/                     # Stitch UI exports, PRD, DESIGN.md, Prompts
├── .env.example
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** v18+ and `npm`
- **Python** 3.11+
- **Windows OS** (for WASAPI loopback desktop audio capture)
- A **Supabase** project (schema already provided)
- A **Google Cloud** project (for OAuth & Calendar API)
- A **Sarvam AI** API Key

---

### 2. Environment Variables Configuration

Copy `.env.example` to `.env` in the root and in `backend/.env`:

```env
# Supabase
SUPABASE_URL=https://fiutniqvyuxieuvtdino.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Google OAuth + Calendar
GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:8000/auth/google/callback

# Sarvam AI
SARVAM_API_KEY=your_sarvam_api_key
SARVAM_STREAMING_WS_URL=wss://api.sarvam.ai/speech-to-text/ws

# n8n Post-Meeting Webhook
N8N_TRANSCRIPT_WEBHOOK_URL=https://your-n8n-instance.com/webhook/meeting-notes
N8N_CALLBACK_SHARED_SECRET=your-shared-secret

# Application
BACKEND_PORT=8000
FRONTEND_URL=http://localhost:5173
JWT_SECRET=your-jwt-secret-key-change-in-production
```

---

### 3. Backend Setup

```bash
cd backend
python -m venv venv
.\venv\Scripts\activate

pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
Backend API will be running on `http://127.0.0.1:8000` (Swagger docs available at `http://127.0.0.1:8000/docs`).

---

### 4. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```
Frontend will be running on `http://localhost:5173`.

---

### 5. Desktop Capture Agent (Windows)

When you are ready to record a live Google Meet call:

```bash
cd desktop-agent
python main.py --title "Client Strategy Sync"
```

The desktop agent will automatically capture your default microphone and default output device (speakers/headphones), streaming live chunks into the backend.

---

## 🧪 Testing & Verification

1. **Live Dual-Pane Transcript Test**:
   - Navigate to `http://localhost:5173/dashboard/live`.
   - Use the built-in **Interactive Audio Testing** bar at the bottom to simulate live audio chunks for "You" and "Them" to see the real-time split rendering, timestamps, and equalizer animations.
2. **Google Calendar Sync**:
   - In the Overview dashboard or Calendar page, click **Sync Google Calendar**.
   - Upcoming Google Meet calls will populate with instant "Join Meet" and "Record Call" buttons.
3. **Post-Meeting n8n Handoff**:
   - Click **End Meeting** on the Live Meeting screen.
   - The backend finalizes and chronologically merges the transcript, updates Supabase meeting status to `complete`, and POSTs the structured payload to `N8N_TRANSCRIPT_WEBHOOK_URL`.

---

## 📄 License
MIT License. Built with ❤️ for botless productivity.
#   G m e e t - n o t e T a k e r - x  
 #   G m e e t - n o t e T a k e r - x  
 #   G m e e t - n o t e T a k e r - x  
 #   G m e e t - n o t e T a k e r - x  
 