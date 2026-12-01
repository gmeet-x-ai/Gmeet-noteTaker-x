# PRD — Meeting Notetaker
**Botless, dual-audio AI meeting assistant**
Version: 0.1 (MVP) · Owner: [you] · Last updated: 2026-09-14

---

## 1. Vision

Meeting Notetaker captures a user's meetings **without joining as a bot**. It records the user's own microphone and their system/speaker audio (loopback) directly from their Windows machine, transcribes both streams live via Sarvam AI, shows a real-time "You vs Them" dual transcript on a web dashboard, and — once the meeting ends — hands the full transcript to an n8n workflow that generates structured notes and emails them to the host and attendees.

## 2. Problem Statement

Existing meeting-notetaker tools join meetings as a visible bot participant, which is intrusive, easy to notice, and sometimes blocked by IT policy. Users want the same automated notes and action items without an extra "participant" in the call, and without needing anyone else's cooperation to enable it.

## 3. Target Users

- Founders, operators, and knowledge workers who take frequent 1:1s and calls on Google Meet.
- Users who are the *host or attendee* on their own machine (this is inherently a single-device, first-person tool — it captures what one user hears and says, not a server-side recording of the whole meeting).

## 4. MVP Scope

| In scope (v1) | Explicitly out of scope (v1) |
|---|---|
| Windows desktop capture agent (mic + system audio loopback) | macOS / Linux capture (planned v2, needs virtual audio driver research) |
| Google Sign-In (OAuth) | Email/password auth shown in login UI, wired later |
| Google Calendar read (fetch upcoming meetings + Meet link) | Writing back to Calendar, multi-calendar support |
| Live streaming transcription via Sarvam AI (two parallel streams: mic = "You", loopback = "Them") | Speaker diarization beyond the You/Them split |
| Live dashboard: dual-pane transcript, meeting list, action items, notes | Slack/Notion/Loom integrations shown in marketing page |
| Post-meeting handoff to n8n (full transcript → notes → email to attendees/host) | In-app note editing UI, analytics dashboards (stub only) |
| Supabase as the system of record (auth, meetings, transcripts, notes, action items) | Billing/plans |

## 5. Core User Flows

1. **Onboarding** — user opens the web app → login modal → "Continue with Google" → OAuth consent (calendar.readonly + profile/email) → account created in Supabase → calendar sync begins.
2. **Meeting list** — upcoming meetings pulled from Google Calendar show on the dashboard with "Recording will auto-start" once the desktop agent is installed and running.
3. **Live capture** — user starts (or auto-starts) the desktop agent for a meeting → agent opens two audio streams (WASAPI mic + WASAPI loopback) → streams PCM chunks over WebSocket to the backend → backend relays each stream to its own Sarvam AI streaming session → transcript chunks stream back to the dashboard's **Live Meeting** view in real time, rendered in the You/Them split pane.
4. **Meeting ends** — desktop agent detects end (manual stop or app closed) → backend finalizes both transcript streams, merges by timestamp → full transcript JSON POSTed to the n8n webhook.
5. **Notes & delivery** — n8n generates a structured summary + action items (via its own LLM step) and emails the host and attendees; note status reflects in the dashboard (`Draft` → `Sent` → `Follow-up sent`).

## 6. Functional Requirements

### 6.1 Auth
- Google OAuth sign-in only for v1 (email/password fields exist in the UI but are not functional yet — display only).
- Session persisted via Supabase Auth; "Remember device for 30 days" maps to a long-lived refresh token.

### 6.2 Calendar Integration
- On login, request `https://www.googleapis.com/auth/calendar.readonly`.
- Poll or webhook-sync upcoming events; extract title, start/end time, attendees, and the Google Meet link.
- Store events in Supabase, surfaced in "Upcoming meetings" and the Calendar page.

### 6.3 Desktop Capture Agent (Windows)
- Captures default microphone input and default output device loopback as two independent PCM streams.
- Streams both to the backend over a persistent WebSocket, chunked (e.g. every 250–500ms).
- Must reconnect with backoff on network drop and buffer briefly rather than drop audio.
- Signals meeting start/end to the backend explicitly.

### 6.4 Transcription Pipeline
- Backend opens two Sarvam AI streaming STT WebSocket sessions per active meeting — one per audio stream — tagged `you` / `them` at the source (no reliance on diarization).
- Each returned transcript segment is timestamped, labeled, and pushed to the frontend over its own WebSocket channel, and persisted to Supabase incrementally (not only at the end) so a crash doesn't lose the transcript.

### 6.5 Live Dashboard
- **Live Meeting** view: dual-pane transcript (You left / Them right), updating as segments arrive, matching the layout already designed (see §8).
- **All Meetings**: list with status, attendee count, and recording state.
- **Action Items**: generated post-meeting, assignable, status pill (Draft/Sent/Follow-up sent).
- **Notes**: AI-generated summaries per meeting.

### 6.6 Post-Meeting Automation
- On meeting end, backend POSTs `{ meeting_id, attendees, transcript: [{speaker, text, start_ts, end_ts}], calendar_event }` to the configured n8n webhook URL.
- n8n owns note generation and email delivery; the backend only needs to accept an optional callback/webhook from n8n to update note status in Supabase.

## 7. Non-Functional Requirements

- **Latency**: transcript segments should appear in the dashboard within ~1–2s of being spoken (bounded by Sarvam's streaming latency + network hop).
- **Reliability**: no silent data loss — buffer and retry on any link failure (agent↔backend, backend↔Sarvam, backend↔Supabase).
- **Security**: all API keys server-side only, never shipped in the desktop agent or frontend bundle; Supabase row-level security scoped per user.
- **Consent/Privacy**: a persistent, visible "recording" indicator (already reflected in the design as the pulsating red dot / "Botless Capture Active" badge) must be shown whenever capture is active.

## 8. Screens Already Designed

These are implemented in Figma/Stitch and captured in `DESIGN.md` (design tokens) — build to match, don't restyle:

1. **Login modal** — Google + email/password (email/password is UI-only for v1), "256-bit encrypted • Botless on-device privacy guarantee" trust footer.
2. **Marketing landing page** — hero, "No bot joins your call" / "Auto action-item emails" / "Synced with Google Calendar" feature cards, testimonial, integrations row (display-only for v1), footer.
3. **Executive Overview dashboard** — sidebar nav (Live Meeting, All Meetings, Action Items, Calendar, Analytics, Workspace, Settings), stat cards (meetings this week, pending action items, notes sent), upcoming meetings list, recent notes list, "100% Botless Audio Pipeline" trust banner.
4. **Live Meeting view** *(referenced by dashboard, not yet a separate screenshot — build per §6.5 using the same dual-pane pattern shown inside the landing page mock)*.

## 9. Success Metrics (v1)

- End-to-end works for a real Google Meet call: capture → live transcript → notes emailed, with zero bot visible in the meeting.
- Transcript segments correctly attributed You vs Them ≥95% of the time (bounded by clean separation of mic vs loopback, not by diarization accuracy).
- No audio/transcript loss across a 45+ minute meeting with at least one simulated network blip.

## 10. Risks & Assumptions

- **Consent/legal**: recording other participants' audio via loopback may require disclosure depending on jurisdiction — the visible recording indicator is a product mitigation, not a legal opinion.
- **Windows-only v1**: macOS needs a virtual audio driver (e.g. BlackHole-equivalent) and is deferred.
- **Sarvam accuracy** on cross-talk/noisy audio is a dependency risk, not something the app controls.
- Marketing-page integrations (Slack/Notion/Loom/Canva) are **display-only** in v1 — do not build those integrations yet.

## 11. Phased Delivery

1. **Phase 1**: Auth + Calendar sync + Supabase schema + static dashboard shell.
2. **Phase 2**: Desktop agent + streaming pipeline to Sarvam + live dual-pane transcript.
3. **Phase 3**: Meeting-end handoff to n8n + notes/action-items surfaced in dashboard.
4. **Phase 4 (later)**: macOS support, real integrations, analytics.
