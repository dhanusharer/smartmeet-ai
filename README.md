<div align="center">

# 🧠 SmartMeet AI

### The AI Chief of Staff That Turns Every Meeting Into Executed Strategy

[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-smartmeet--ai.vercel.app-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://smartmeet-ai.vercel.app)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React_18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Python](https://img.shields.io/badge/Python_3.11-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org/)
[![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://sqlite.org/)
[![Chrome Extension](https://img.shields.io/badge/Chrome_Extension-MV3-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/mv3/)

---

**SmartMeet AI** is an end-to-end, multi-agent meeting intelligence platform that captures live meeting conversations, classifies every sentence by intent, extracts verified action items with owners and deadlines, enables human-in-the-loop approval, and builds persistent organizational memory across meetings — so nothing ever falls through the cracks again.

[Live Demo](https://smartmeet-ai.vercel.app) · [Architecture](#-system-architecture) · [How It Works](#-how-it-works) · [Getting Started](#-getting-started)

</div>

---

## 🔥 The Problem

> **73% of action items agreed in meetings are never completed.**
> — *Harvard Business Review, 2024*

Every organization runs meetings. But after the meeting ends:
- **Decisions get forgotten** — "Wait, did we agree on that?"
- **Action items have no owners** — "I thought *you* were doing it."
- **Deadlines slip silently** — No one tracks what was promised.
- **Knowledge is lost** — The same blockers resurface meeting after meeting.
- **No accountability** — Tasks exist in notes no one reads.

The gap between **what's discussed** and **what actually gets done** is where organizations lose millions.

---

## 💡 The Solution

**SmartMeet AI** bridges that gap with a 7-stage autonomous intelligence pipeline:

```
🎤 Capture  →  🧠 Understand  →  📋 Plan  →  🛡️ Verify  →  ⚡ Execute  →  🌐 Remember  →  📊 Learn
```

It doesn't just take notes. It **thinks**, **classifies**, **assigns**, **validates**, and **remembers** — then puts humans in the loop for final approval before anything executes.

### What Makes SmartMeet AI Different

| Feature | Traditional Tools | SmartMeet AI |
|---|---|---|
| **Input** | Manual note-taking | 🎤 Live Google Meet capture via Chrome Extension |
| **Understanding** | Keyword search | 🧠 8-class intent classification (Action / Decision / Risk / Completed / Question / Discussion / Information) |
| **Task Extraction** | Copy-paste from notes | 📋 Automatic `Verb + Object` structured extraction with owner & deadline resolution |
| **Validation** | None | 🛡️ Confidence scoring, duplicate detection, and human-in-the-loop approval |
| **Execution** | Separate project tool | ⚡ Built-in Kanban board with subtasks, dependencies, and progress tracking |
| **Memory** | Siloed per meeting | 🌐 Cross-meeting intelligence — tracks decisions, recurring blockers, and team velocity |
| **Analytics** | Basic dashboards | 📊 AI workload balancer, execution scoring, and reassignment recommendations |

---

## 🏗️ System Architecture

```
┌──────────────────────────────────────────────────────────────────────────┐
│                        SmartMeet AI Architecture                        │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌─────────────┐    ┌─────────────┐    ┌──────────────────────────────┐  │
│  │   Chrome     │    │   React     │    │     FastAPI Backend         │  │
│  │  Extension   │───▶│  Frontend   │───▶│                            │  │
│  │  (MV3)      │    │  (Vite+TS)  │    │  ┌──────────────────────┐  │  │
│  │             │    │             │    │  │ Multi-Agent Pipeline  │  │  │
│  │ • DOM Scrape│    │ • Pipeline  │    │  │                      │  │  │
│  │ • Caption   │    │   Visualizer│    │  │ 1. Speech Agent      │  │  │
│  │   Capture   │    │ • Human     │    │  │ 2. Intent Classifier │  │  │
│  │ • Speaker   │    │   Approval  │    │  │ 3. Summary Agent     │  │  │
│  │   Detection │    │   Portal    │    │  │ 4. Action Extractor  │  │  │
│  │ • Real-time │    │ • Execution │    │  │ 5. Owner Agent       │  │  │
│  │   Streaming │    │   Board     │    │  │ 6. Deadline Agent    │  │  │
│  └─────────────┘    │ • Analytics │    │  │ 7. Priority Agent    │  │  │
│                      │ • Cross-Mtg │    │  │ 8. Validation Agent  │  │  │
│                      │   Memory    │    │  │ 9. Cross-Meeting     │  │  │
│                      └─────────────┘    │  │    Reconciliation    │  │  │
│                                          │  └──────────────────────┘  │  │
│                                          │                            │  │
│                                          │  ┌──────────────────────┐  │  │
│                                          │  │   SQLite Database    │  │  │
│                                          │  │  • Meetings Table    │  │  │
│                                          │  │  • Tasks Table       │  │  │
│                                          │  │  • Reminders Table   │  │  │
│                                          │  └──────────────────────┘  │  │
│                                          └──────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## ⚙️ How It Works

### Stage 1 — 🎤 Capture: Speech Recognition & Diarization

The **Speech Agent** normalizes raw transcript input from three sources:

- **Google Meet Live Capture** — Chrome Extension (Manifest V3) scrapes live captions directly from the Google Meet DOM using precision selectors (`.T4LgNc`, `.iT2bBf`, `[jsname="YSZttd"]`), detects speaker names, deduplicates repeated caption events, and streams lines to the FastAPI backend at 1-second intervals.
- **Paste Transcript** — Users paste raw meeting minutes or transcripts.
- **Demo Mode** — 1-click preloaded sample meeting for instant demonstration.

```python
# Speech Agent — Handles concatenated speaker labels, stuttering, repeated words
cleaned_text = re.sub(r'([^\n])((?:Speaker\s+\d+|[A-Z][a-zA-Z]{2,20}):)', r'\1\n\2', raw_text)
```

The Speech Agent also handles:
- Double/triple speaker prefix unnesting (`Rahul: BHUVAN: hello` → `BHUVAN: hello`)
- Self-introduction detection (`"my name is Kevin"` → Speaker = Kevin)
- Repeated word deduplication (`"hello hello hello"` → `"hello"`)

### Stage 2 — 🧠 Understand: Intent Classification Engine

Every sentence is classified into **exactly one** of 8 intents:

| Intent | Example | AI Response |
|---|---|---|
| **Action** | *"Kevin, please improve the prompt templates by Friday"* | → Extract as task with owner + deadline |
| **Decision** | *"We decided to prioritize real-time diarization"* | → Log as strategic decision |
| **Risk** | *"OCR worker queue has a CPU bottleneck"* | → Flag as technical risk |
| **Completed** | *"YOLOv11 model trained with 95% accuracy"* | → Record as milestone |
| **Question** | *"Can we ship by Friday?"* | → Classify, do not extract as task |
| **Discussion** | *"Good morning everyone"* | → Filter out (noise) |
| **Information** | *"I'm investigating the latency issue"* | → Status update, not a task |

```python
# Intent Classifier — 40+ regex patterns across 8 intent categories
# Greetings like "Good morning everyone" are NEVER extracted as tasks
greetings = ['good morning', 'hello', 'welcome', 'how is everyone', ...]
if any(g in clause_lower for g in greetings):
    return "Discussion", 0.95  # Filtered out
```

### Stage 3 — 📋 Plan: Action Extraction & Enrichment

Three specialized agents work in sequence:

**Action Agent** → Extracts tasks in clean `Verb + Object` format:
- ❌ `"Alex: Kevin, please improve the prompt templates by Friday"` (raw)
- ✅ `"Improve prompt templates"` (extracted)

**Owner Agent** → Resolves who is *assigned* vs who is *assigning*:
- `"Alex: Kevin, please..."` → Owner = **Kevin**, Assigned By = **Alex**
- `"I will prepare the report"` → Owner = **Speaker** (self-commitment)
- `"Everyone should review..."` → Owner = **Team** (group directive)

**Deadline Agent** → Resolves relative dates dynamically:
- `"by Friday"` → `2026-08-01` (calculated from today)
- `"next week"` → `2026-08-02`
- `"tomorrow"` → `2026-07-27`

### Stage 4 — 🛡️ Verify: Validation & Confidence Scoring

The **Validation Agent** performs three critical checks:

1. **Near-Duplicate Merging** — Uses word-overlap ratio (≥65% threshold) to merge semantically similar tasks into a single canonical task.
2. **Completeness Scoring** — Tasks with missing owners, no deadlines, or low confidence are flagged as `"Pending Approval (Review Needed)"`.
3. **Confidence Aggregation** — Calculates overall pipeline confidence score across all extracted items.

```python
# Validation Agent — Word overlap duplicate detection
t_words = set(re.findall(r'\w{4,}', clean_title))
ex_words = set(re.findall(r'\w{4,}', existing_title))
overlap = len(t_words & ex_words) / max(min(len(t_words), len(ex_words)), 1)
if overlap >= 0.65:  # Semantic duplicate detected
    merge_into_canonical_task()
```

### Stage 5 — 👤 Human-in-the-Loop Approval Portal

**No task executes without human verification.**

The split-screen approval portal shows:

| Left Panel (Transcript Inspector) | Right Panel (Task Review) |
|---|---|
| Full meeting transcript with color-coded tags | Editable task cards with priority, owner, deadline |
| 🎯 `Extracted Action Item` highlighted in green | 🧠 **Explainable AI Reason**: *"Detected clause: 'Kevin, please improve...' \| Verb = improve \| Owner = Kevin"* |
| 🔵 `Key Decision` highlighted in blue | **96% High Confidence** badge |
| 🟡 `Strategic Risk` highlighted in amber | ✅ Approve / ❌ Reject / ✏️ Edit controls |

### Stage 6 — ⚡ Execute: Kanban Execution Board

Approved tasks flow into a full-featured execution board:

- **Kanban Columns**: Pending → In Progress → Completed → Blocked
- **Subtask Checklists**: Break down tasks with interactive progress bars
- **Dependency Tracking**: `Depends on: OCR Accuracy ≥98% → QA Review`
- **Explainable Execution Score**: `Why 85%?` → Detailed breakdown modal

### Stage 7 — 🌐 Remember & 📊 Learn: Cross-Meeting Intelligence

The **Cross-Meeting Agent** builds persistent organizational memory:

- **Decision Lifecycle Tracking** — Tracks how decisions evolve across meetings (`Proposed → Implemented → Verified`)
- **Recurring Blocker Detection** — `"Database Recovery has appeared in 5 of the last 7 meetings"`
- **Memory Match Scoring** — `94% Match with Meeting #4` — Suggests reusing previous decisions
- **Owner Workload Balancing** — AI recommends reassigning overloaded team members
- **Weekly Execution Velocity** — Tracks completion rates across sprints

---

## 🖥️ Platform Modules

### 1. AI Meeting Capture Engine
> Live Google Meet integration via Chrome Extension + Paste Transcript + Demo Mode

### 2. Multi-Agent Processing Pipeline
> 7-step animated pipeline with live step progression, confidence scoring, and progressive output cards

### 3. Human Approval & Verification Portal
> Split-screen transcript inspector with explainable AI reasoning and 1-click approve/reject/edit

### 4. Execution Board
> Kanban task management with subtasks, dependencies, status transitions, and execution scoring

### 5. Cross-Meeting Intelligence
> Decision lifecycle tracking, recurring blocker detection, memory reuse suggestions, and workload AI

### 6. Analytics & Productivity Dashboard
> Team velocity metrics, execution rate trends, AI workload balancer, and reassignment recommendations

### 7. AI Execution Copilot
> Interactive AI assistant for querying meeting history and getting contextual recommendations

### 8. Meeting Search (⌘K)
> Full-text search across all indexed meetings and decisions with keyboard shortcut

---

## 🚀 Getting Started

### Prerequisites

- **Python 3.10+** with pip
- **Node.js 18+** with npm
- **Google Chrome** (for the extension)

### 1. Clone the Repository

```bash
git clone https://github.com/dhanusharer/smartmeet-ai.git
cd smartmeet-ai
```

### 2. Start the Backend (FastAPI + SQLite)

```bash
cd backend
pip install -r requirements.txt
python main.py
```

The API server starts at `http://localhost:8000`

### 3. Start the Frontend (React + Vite + TypeScript)

```bash
cd frontend
npm install
npm run dev
```

The web app opens at `http://localhost:5173`

### 4. Install the Chrome Extension (Optional — for Live Google Meet Capture)

1. Open `chrome://extensions/` in Google Chrome
2. Enable **Developer Mode** (top-right toggle)
3. Click **"Load unpacked"** and select the `extension/` folder
4. Join a Google Meet call — the extension captures captions automatically

---

## 🧬 Multi-Agent Pipeline — Technical Deep Dive

```
Input (Transcript)
      │
      ▼
┌─────────────┐
│ Speech Agent │  ← Diarization, dedup, speaker normalization
└──────┬──────┘
       │
       ▼
┌──────────────────┐
│ Intent Classifier │  ← 8-class sentence classification (40+ patterns)
└──────┬───────────┘
       │
       ├──────────────────┐
       ▼                  ▼
┌──────────────┐  ┌──────────────┐
│ Summary Agent│  │ Action Agent │  ← Parallel execution
│ (Decisions,  │  │ (Verb+Object │
│  Risks,      │  │  extraction) │
│  Completed)  │  │              │
└──────────────┘  └──────┬───────┘
                         │
                         ▼
                  ┌──────────────┐
                  │ Owner Agent  │  ← "Kevin, please..." → Owner: Kevin
                  └──────┬───────┘
                         │
                         ▼
                  ┌────────────────┐
                  │ Deadline Agent │  ← "by Friday" → 2026-08-01
                  └──────┬─────────┘
                         │
                         ▼
                  ┌────────────────┐
                  │ Priority Agent │  ← "highest priority" → High
                  └──────┬─────────┘
                         │
                         ▼
                  ┌────────────────────┐
                  │ Validation Agent   │  ← Dedup, confidence, review flags
                  └──────┬─────────────┘
                         │
                         ▼
                  ┌────────────────────────┐
                  │ Cross-Meeting Agent    │  ← Memory reconciliation
                  └──────┬─────────────────┘
                         │
                         ▼
                  ┌──────────────┐
                  │ Human Review │  ← Approve / Reject / Edit
                  └──────┬───────┘
                         │
                         ▼
                  ┌──────────────┐
                  │   SQLite DB  │  ← Persistent execution & memory
                  └──────────────┘
```

### Agent Responsibilities

| # | Agent | Role | Output |
|---|---|---|---|
| 1 | **Speech Agent** | Normalize transcript, extract speakers, clean artifacts | `SpeechOutput` (transcript, speakers, confidence) |
| 2 | **Intent Classifier** | Classify each sentence into 1 of 8 intents | `(intent, confidence)` per clause |
| 3 | **Summary Agent** | Generate executive brief, extract decisions & risks | `SummaryOutput` (summary, decisions, risks, completed) |
| 4 | **Action Agent** | Extract action items in `Verb + Object` format | `RawTaskList` (tasks with context & conditions) |
| 5 | **Owner Agent** | Resolve task owner vs assigner | `List[EnrichedTask]` with owner + assigned_by |
| 6 | **Deadline Agent** | Parse relative dates into ISO deadlines | Tasks with resolved deadlines |
| 7 | **Priority Agent** | Score urgency (High / Medium / Low) | Tasks with priority levels |
| 8 | **Validation Agent** | Merge duplicates, compute confidence, flag reviews | `ValidatedTaskList` with status |
| 9 | **Cross-Meeting Agent** | Reconcile with historical memory, detect patterns | Reconciled tasks + organizational memory |

---

## 📁 Project Structure

```
smartmeet-ai/
├── backend/                          # FastAPI Python Backend
│   ├── main.py                       # API routes & server entry point
│   ├── models.py                     # Pydantic data models
│   ├── database.py                   # SQLite ORM & seed data
│   ├── requirements.txt              # Python dependencies
│   └── agents/                       # Multi-Agent Intelligence Engine
│       ├── orchestrator.py           # Pipeline coordinator (9 agents)
│       ├── speech_agent.py           # Speech normalization & diarization
│       ├── intent_classifier.py      # 8-class sentence intent classifier
│       ├── summary_agent.py          # Executive summary & decision extraction
│       ├── action_agent.py           # Verb+Object task extraction
│       ├── owner_agent.py            # Owner/delegator resolution
│       ├── deadline_agent.py         # Relative date → ISO deadline resolver
│       ├── priority_agent.py         # Urgency scoring (High/Medium/Low)
│       ├── validation_agent.py       # Duplicate merging & confidence scoring
│       └── cross_meeting_agent.py    # Cross-meeting memory & reconciliation
│
├── frontend/                         # React + TypeScript + Vite Frontend
│   ├── src/
│   │   ├── App.tsx                   # Main application & tab routing
│   │   ├── types.ts                  # TypeScript interfaces
│   │   ├── services/api.ts           # API client service layer
│   │   └── components/
│   │       ├── MeetingUpload.tsx      # Pipeline visualizer & capture engine
│   │       ├── HumanApprovalModal.tsx # Split-screen verification portal
│   │       ├── TaskBoard.tsx          # Kanban execution board
│   │       ├── CrossMeetingIntelligence.tsx  # Organizational memory
│   │       ├── AnalyticsPanel.tsx     # Productivity analytics & AI balancer
│   │       ├── AiExecutionCopilot.tsx # Interactive AI assistant
│   │       ├── MeetingSearchModal.tsx # ⌘K search modal
│   │       └── Header.tsx            # Navigation & controls
│   ├── index.html
│   ├── vite.config.ts
│   └── package.json
│
├── extension/                        # Chrome Extension (Manifest V3)
│   ├── manifest.json                 # Extension configuration
│   ├── content.js                    # Google Meet DOM caption scraper
│   ├── background.js                 # Service worker
│   └── popup/                        # Extension popup UI
│       ├── popup.html
│       ├── popup.css
│       └── popup.js
│
└── README.md
```

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React 18, TypeScript, Vite | Responsive SPA with live pipeline visualization |
| **Backend** | FastAPI, Python 3.11, Pydantic | RESTful API with data validation |
| **Database** | SQLite | Persistent storage for meetings, tasks, reminders |
| **Extension** | Chrome Manifest V3, Content Scripts | Real-time Google Meet caption capture |
| **Deployment** | Vercel (Frontend), Local/Render (Backend) | Production hosting |

---

## 🔌 API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Health check & API info |
| `POST` | `/api/orchestrate` | Run full 9-agent pipeline on transcript |
| `POST` | `/api/upload-meeting` | Upload transcript or audio file |
| `POST` | `/api/tasks/approve` | Human-approved tasks → database |
| `POST` | `/api/tasks/{id}/status` | Update task status (Pending → Completed) |
| `GET` | `/api/meetings` | List all meeting records |
| `GET` | `/api/tasks` | List all tasks across meetings |
| `GET` | `/api/cross-meeting/recap` | Cross-meeting intelligence summary |
| `GET` | `/api/dashboard/stats` | Dashboard statistics & metrics |
| `POST` | `/api/live-captions` | Receive real-time captions from Chrome Extension |
| `GET` | `/api/live-captions` | Poll new caption lines (consumed by frontend) |
| `DELETE` | `/api/live-captions` | Clear caption buffer |

---

## 🎯 Key Design Principles

1. **Human-in-the-Loop** — AI extracts, humans verify. No task executes without explicit human approval.
2. **Explainable AI** — Every extracted task includes a reasoning trace: *"Why did the AI generate this?"*
3. **Intent-First Architecture** — Sentences are classified by intent *before* extraction, eliminating false positives (greetings never become tasks).
4. **Organizational Memory** — Decisions and patterns persist across meetings, building institutional knowledge.
5. **Progressive Disclosure** — Complex information is revealed in layers, never overwhelming the user.

---

## 👥 Team

Built with ❤️ by **Trust Builders**

---

## 📄 License

This project is built for the hackathon demonstration. All rights reserved.

---

<div align="center">

**SmartMeet AI** — *Because meetings should produce results, not just minutes.*

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/dhanusharer/smartmeet-ai)

</div>
