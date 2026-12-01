# Build Prompt — Meeting Notetaker
Paste this into Antigravity as your task, or save it in the repo root as `AGENTS.md` so every agent run picks it up automatically.

---

## 0. Role & Objective

You are building **Meeting Notetaker**, a botless dual-audio AI meeting assistant, end to end: React frontend, Python/FastAPI backend, Windows desktop capture agent, and a Supabase database. This is not a prototype pass — **every piece of core logic listed in §6 must actually work**, not be stubbed with mock data or TODOs. Read `PRD.md` in the repo root first for full product context before writing any code.

## 1. Design Source of Truth

Do not invent new UI. Before building any screen:

1. Connect to the **Google Stitch MCP server** and fetch the current design for each screen listed below. Pull exact layout, spacing, and component structure from Stitch.
2. Use `DESIGN.md` (in the repo root) as the authoritative source for **design tokens** — colors, typography, spacing, radii, elevation — since Stitch may not export raw token values. If Stitch and `DESIGN.md` ever disagree on a token, `DESIGN.md` wins.
3. Screens to fetch and build, in this order:
   - Login modal (Google sign-in + email/password fields, UI-only for the latter)
   - Marketing landing page
   - Dashboard — Executive Overview
   - Live Meeting view (dual-pane You/Them transcript — extend the pattern shown in the landing page's product mock, since this screen isn't in Stitch yet; ask before inventing layout beyond that reference)
   - All Meetings, Action Items, Calendar, Analytics, Workspace, Settings (secondary priority — build shells matching the sidebar nav, full functionality only for Action Items and Calendar per §6)
4. Implement with Tailwind, mapping every color/spacing/radius value to a CSS variable or Tailwind theme token pulled from `DESIGN.md` — no hardcoded hex values in components.

## 2. Tech Stack

- **Frontend**: React + Vite + TypeScript, Tailwind CSS, React Query for data fetching, native WebSocket for live transcript streaming.
- **Backend**: Python 3.11+, FastAPI, WebSockets for both the desktop-agent ingest and the dashboard live-transcript push, `httpx` for outbound calls (Sarvam, Google, n8n).
- **Database**: Supabase (Postgres + Auth + Row Level Security). **Connect via the Supabase MCP server** — use it to create every table in §5 directly, rather than hand-writing SQL migrations the agent hasn't verified. Confirm each table exists via the MCP server after creation.
- **Desktop capture agent**: Python, Windows-only for v1, using WASAPI loopback (e.g. `soundcard` or `pyaudiowpatch`) for system audio and standard mic input capture; packaged later with PyInstaller (not required for this build pass — a runnable script is enough for v1).
- **Transcription**: Sarvam AI streaming Speech-to-Text WebSocket API (`saaras:v3` / realtime), one session per audio stream per active meeting.
- **Automation handoff**: outbound webhook POST to n8n at meeting end; optional inbound callback endpoint for n8n to update note status.
- **Auth**: Google OAuth via Supabase Auth.

## 3. Repository File Structure

```
meeting-notetaker/
├── PRD.md
├── DESIGN.md
├── ANTIGRAVITY_BUILD_PROMPT.md
├── .env.example
├── .gitignore
├── frontend/
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── routes/
│   │   │   ├── landing.tsx
│   │   │   ├── login-modal.tsx
│   │   │   ├── dashboard/
│   │   │   │   ├── overview.tsx
│   │   │   │   ├── live-meeting.tsx
│   │   │   │   ├── all-meetings.tsx
│   │   │   │   ├── action-items.tsx
│   │   │   │   ├── calendar.tsx
│   │   │   │   ├── analytics.tsx
│   │   │   │   ├── workspace.tsx
│   │   │   │   └── settings.tsx
│   │   ├── components/
│   │   │   ├── ui/                # buttons, pills, chips, cards — token-driven, from DESIGN.md
│   │   │   ├── transcript/
│   │   │   │   ├── DualPaneTranscript.tsx
│   │   │   │   └── SpeakerChip.tsx
│   │   │   └── layout/
│   │   │       ├── Sidebar.tsx
│   │   │       └── TopBar.tsx
│   │   ├── hooks/
│   │   │   ├── useLiveTranscript.ts   # subscribes to backend WS
│   │   │   ├── useCalendar.ts
│   │   │   └── useAuth.ts
│   │   ├── lib/
│   │   │   ├── supabaseClient.ts
│   │   │   └── ws.ts
│   │   └── styles/
│   │       └── tokens.css             # generated from DESIGN.md
│   ├── tailwind.config.ts
│   └── package.json
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py                  # loads .env
│   │   ├── auth/
│   │   │   └── google_oauth.py
│   │   ├── calendar/
│   │   │   └── google_calendar.py     # fetch events + Meet link
│   │   ├── ingest/
│   │   │   ├── agent_ws.py            # receives mic + loopback PCM from desktop agent
│   │   │   └── session_manager.py     # maps agent connection -> user -> dashboard session
│   │   ├── transcription/
│   │   │   ├── sarvam_client.py       # opens/manages Sarvam streaming sessions
│   │   │   └── merge.py               # timestamp-merges you/them segments
│   │   ├── dashboard/
│   │   │   └── live_ws.py             # pushes transcript segments to frontend
│   │   ├── automation/
│   │   │   └── n8n_webhook.py         # POST full transcript at meeting end
│   │   ├── db/
│   │   │   └── supabase_client.py
│   │   └── models/
│   │       └── schemas.py             # pydantic models matching §5 tables
│   └── requirements.txt
└── desktop-agent/
    ├── capture.py                     # mic + WASAPI loopback capture
    ├── streamer.py                    # WS client -> backend, reconnect/backoff
    └── requirements.txt
```

## 4. Environment Variables

Create `.env.example` in the repo root with **placeholder values only** — I will fill in the real keys myself afterward. Do not fetch or guess real API keys.

```env
# Supabase
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Google OAuth + Calendar
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:8000/auth/google/callback

# Sarvam AI
SARVAM_API_KEY=
SARVAM_STREAMING_WS_URL=wss://api.sarvam.ai/speech-to-text/ws

# n8n
N8N_TRANSCRIPT_WEBHOOK_URL=
N8N_CALLBACK_SHARED_SECRET=

# App
BACKEND_PORT=8000
FRONTEND_URL=http://localhost:5173
JWT_SECRET=
```

Both `backend/app/config.py` (pydantic `BaseSettings`) and the desktop agent must read from this file via `python-dotenv`; the frontend only needs `SUPABASE_URL` and `SUPABASE_ANON_KEY` exposed as `VITE_` prefixed vars in its own `.env.example`. Never commit a populated `.env` — add it to `.gitignore`.

## 5. Supabase Schema — create these via the MCP server

Create all tables below directly through the Supabase MCP server (don't just write SQL files and leave them unapplied — actually run the creation and verify each table exists before moving on).

- **users** — id (uuid, pk, = auth.users.id), email, full_name, avatar_url, created_at
- **calendar_events** — id, user_id (fk users), google_event_id, title, start_time, end_time, meet_link, attendees (jsonb), created_at
- **meetings** — id, user_id (fk users), calendar_event_id (fk calendar_events, nullable), title, started_at, ended_at, status (enum: scheduled/recording/processing/complete), created_at
- **transcript_segments** — id, meeting_id (fk meetings), speaker (enum: you/them), text, start_ts, end_ts, created_at
- **notes** — id, meeting_id (fk meetings), summary, status (enum: draft/sent/follow_up_sent), sent_at, created_at
- **action_items** — id, meeting_id (fk meetings), description, owner_user_id (fk users, nullable), status (enum: open/done), created_at
- **oauth_tokens** — id, user_id (fk users), provider (text, e.g. 'google'), access_token, refresh_token, expires_at

Apply Row Level Security on every table scoped to `auth.uid() = user_id` (or the equivalent join through `meeting_id` → `meetings.user_id` for child tables). Confirm RLS is enabled, not just table creation.

## 6. Core Logic That Must Actually Work (no stubs)

1. **Google OAuth + Calendar fetch** — real OAuth flow, real token storage in `oauth_tokens`, real call to the Calendar API returning upcoming events with the Meet link, persisted into `calendar_events`.
2. **Desktop agent → backend ingest** — the agent must genuinely capture mic + loopback audio and stream it over a WebSocket to `backend/app/ingest/agent_ws.py`; the backend must genuinely forward those chunks into two live Sarvam streaming sessions per meeting.
3. **Live transcript in the dashboard** — as Sarvam returns segments, the backend must push them over `dashboard/live_ws.py` to the frontend's `useLiveTranscript` hook, and `DualPaneTranscript.tsx` must render them in real time in the You/Them split — this is the centerpiece feature, treat it as the priority to get fully working end-to-end before polishing secondary screens.
4. **Reconnect/backoff** on both the agent↔backend and backend↔Sarvam links — don't silently drop audio on a blip.
5. **Meeting-end handoff** — on stop, merge and persist the full transcript, then POST it to `N8N_TRANSCRIPT_WEBHOOK_URL`.
6. **Action items and notes list views** should read real rows from Supabase, not mock arrays — it's fine if they're empty until n8n starts writing to them.

## 7. Build Order

1. Scaffold repo structure (§3), `.env.example` files, `.gitignore`.
2. Supabase schema via MCP (§5), confirm tables + RLS.
3. Backend auth + calendar fetch; verify against a real Google account.
4. Frontend: login modal, landing page, dashboard shell (pulled from Stitch + `DESIGN.md`), wired to Supabase Auth and the calendar endpoint.
5. Desktop agent capture + streaming to backend.
6. Sarvam streaming integration + live WS push to frontend; build `Live Meeting` view.
7. Meeting-end n8n handoff.
8. Remaining dashboard screens (Action Items, Calendar, Analytics shell, Workspace, Settings) wired to real Supabase data where specified in §6.

At the end of each numbered step, verify the feature actually works (e.g. via Antigravity's browser verification) before moving to the next step — don't batch everything to the end.
