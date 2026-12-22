# SmartMeet AI v3.0 — Brain Documentation (Single Source of Truth)

## Project Purpose
SmartMeet AI v3.0 is a multi-agent meeting intelligence, organizational memory, and execution platform. It transforms raw meeting audio or transcripts (`.vtt`, `.srt`, `.txt`, `.md`, live Google Meet captions, or browser mic streams) into verified action plans, explainable health scores, speaker participation analytics, tracked decision lifecycles, and live SQLite-backed execution.

---

## High-Level Architecture
1. **Capture Interface (`frontend/` + `extension/`)**:
   - **Chrome Extension (Manifest V3)**: Captures live Google Meet captions across modern & legacy DOM selectors and streams to `/api/live-captions`.
   - **Live Microphone & Speaker Studio**: Web Speech API real-time transcription with active speaker switching, `+ Add Speaker`, and bulk rename.
   - **Drag-and-Drop File & Paste Upload**: Supports `.vtt`, `.srt`, `.txt`, and `.md` files with live transcript signal counters + 3 curated 1-click demo scenarios.
2. **11-Agent Backend Pipeline (`backend/agents/`)**:
   - **Speech Agent**: VTT/SRT cleaning, diarization, stutter removal, open questions & speaker talk-time stats.
   - **Intent Classifier**: 8-class priority-ordered regex classifier separating actions, decisions, risks, completions, questions & noise.
   - **Summary Agent**: Abstractive executive summary + categorized Decisions, Risks, Completed Work & Questions.
   - **Action Agent**: `Verb + Object` extraction with conditional clauses & timestamps.
   - **Owner Agent**: 5-rule assigner vs. owner cascade + known speaker matching.
   - **Deadline Agent**: Dynamic resolution of weekdays, EOD/EOW, `in N days`, named months, and ISO dates.
   - **Priority Agent**: Urgency scoring, effort-hour estimates, contextual starter subtasks & dependency inference.
   - **Validation Agent**: 65% word-overlap deduplication & calibrated confidence scoring.
   - **Cross-Meeting Agent**: Historical task reconciliation, token-similarity recall, recurring blocker clustering, Delta Briefing & Next Sync Agenda.
   - **Meeting Intelligence Agent**: Dynamic explainable Meeting Health Score breakdown, Sentiment/Tone analysis, Follow-up Agenda & Slack/Email Digest.
   - **Copilot Agent**: SQLite-grounded AI Copilot chat, Semantic RAG Search (`⌘K`), and executable Workload Auto-Rebalancer.
3. **Auto-Migrating Relational SQLite Database (`backend/database.py`)**:
   - Four tables: `meetings`, `tasks` (with subtasks, dependencies, effort hours & immutable JSON `history`), `decisions` (lifecycle status + reuse counter), and `reminders`.
4. **Execution & Intelligence Dashboard (`frontend/src/`)**:
   - Warm Parchment Light & Obsidian Dark modes, live SQLite status indicator, non-blocking toast system, and keyboard shortcuts (`⌘K` Search, `⌘J` Copilot).
   - **Human Approval Portal**: Click-to-trace split-screen transcript, dynamic Health Score, Speaker Talk-Time bars, digest copy & `.md` export.
   - **Drag-and-Drop Execution Board**: 4-column Kanban (`Pending`, `In Progress`, `Blocked`, `Completed`), real date-bucketed Timeline view, persisted subtasks, `+ New Task`, 1-click Rebalance, `.ics` export & Audit Drawer.
   - **Cross-Meeting Memory**: Interactive Decision Lifecycle, Semantic Recall & Reuse, Delta Briefing, Auto-Agenda & Clickable Meeting Archive.
   - **Analytics Panel**: Custom SVG Donut, Health Trend & Capacity charts, live Reminder Scheduler (`Send Now`) & CSV/JSON/`.ics` exports.

---

## Core API Endpoints (33 Routes in `backend/main.py`)
- **Health & Captions**: `GET /api/health`, `POST/GET/DELETE /api/live-captions`
- **Meetings & Pipeline**: `GET /api/meetings`, `GET/DELETE /api/meetings/{id}`, `POST /api/upload-meeting`, `POST /api/orchestrate`, `GET /api/meetings/{id}/export/markdown`
- **Tasks & Execution**: `GET/POST /api/tasks`, `POST /api/tasks/approve`, `PATCH /api/tasks/{id}`, `POST /api/tasks/{id}/status`, `DELETE /api/tasks/{id}`, `POST /api/tasks/rebalance`, `GET /api/tasks/export/ics`
- **Decisions Lifecycle**: `GET /api/decisions`, `POST /api/decisions/{id}/status`, `POST /api/decisions/{id}/reuse`
- **Reminders**: `GET/POST /api/reminders`, `POST /api/reminders/{id}/send`
- **Copilot, Search & Analytics**: `POST /api/copilot/chat`, `POST /api/search/query`, `GET /api/cross-meeting/recap`, `GET /api/dashboard/stats`

---

## Automated Verification
- `backend/test_demo.py`: Validates the full multi-agent pipeline, health score, talk-time stats, memory recall, Copilot & RAG search.
- `backend/test_api.py`: End-to-end integration tests across all API routes using an isolated temporary SQLite DB.
