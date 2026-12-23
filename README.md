<div align="center">

<img src="https://img.shields.io/badge/🧠_SmartMeet_AI-v4.0-000000?style=for-the-badge&labelColor=000000" alt="SmartMeet AI v4.0" />

# SmartMeet AI v4.0

### Autonomous Multi-Agent Meeting Intelligence, Organizational Memory & Execution Operating System

**Transform any meeting into verified decisions, assigned owners, tracked execution, dynamic health analytics, and compounding organizational memory — with zero cloud leakage and full explainability.**

[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-Visit_App-00C853?style=for-the-badge&logo=vercel&logoColor=white)](https://smartmeet-ai.vercel.app)
&nbsp;&nbsp;
[![GitHub](https://img.shields.io/badge/Source_Code-GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/dhanusharer/smartmeet-ai)

---

[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React 18](https://img.shields.io/badge/React_18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript_5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Python 3.11](https://img.shields.io/badge/Python_3.11-3776AB?style=flat-square&logo=python&logoColor=white)](https://python.org/)
[![SQLite](https://img.shields.io/badge/SQLite_3-003B57?style=flat-square&logo=sqlite&logoColor=white)](https://sqlite.org/)
[![Vite 5](https://img.shields.io/badge/Vite_5-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Pydantic v2](https://img.shields.io/badge/Pydantic_v2-E92063?style=flat-square&logo=pydantic&logoColor=white)](https://docs.pydantic.dev/)
[![Chrome MV3](https://img.shields.io/badge/Chrome_Extension-MV3-4285F4?style=flat-square&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/mv3/)

</div>

---

## 📖 Abstract (Report-Ready)

Modern engineering and enterprise organizations spend an estimated 15–25% of total employee work hours in synchronous meetings, yet empirical workplace studies show that up to 73% of verbally agreed action items are either forgotten, unassigned, or miss target deadlines. Existing commercial meeting assistants (such as Otter.ai, Fireflies.ai, and Fathom) primarily solve **speech transcription and passive summarization**, leaving a persistent **Meeting-to-Execution Gap**: transcripts suffer from greeting/chatter false positives, fail to distinguish between the *assigner* and the *assignee*, lack human verification safeguards, offer zero cross-meeting continuity, and do not track deliverables through completion.

**SmartMeet AI v3.0** addresses this gap by architecting a full-stack, local-first **Multi-Agent Meeting Intelligence and Execution Operating System**. Rather than relying on monolithic, high-latency, opaque cloud LLM prompts, SmartMeet AI deploys a modular **11-agent deterministic NLP and reasoning architecture** orchestrated over FastAPI (Python 3.11) and backed by an auto-migrating relational SQLite persistence engine (`meetings`, `tasks`, `decisions`, and `reminders`). Conversations are ingested via four capture modalities: a Manifest V3 Google Meet live caption Chrome extension, browser Web Speech microphone capture with an interactive Speaker Studio, drag-and-drop `.vtt`/`.srt`/`.txt`/`.md` subtitle/transcript upload, and curated simulation scenarios.

Every meeting passes through a coordinated pipeline performing diarization and talk-time equity analytics, 8-class sentence intent classification, abstractive executive summarization, `Verb + Object` task extraction with conditional trigger parsing, 5-rule ownership resolution, dynamic ISO deadline resolution, priority/effort/subtask enrichment, word-overlap deduplication, cross-meeting semantic recall, and explainable health/sentiment scoring. Crucially, SmartMeet AI enforces a **Human-in-the-Loop Verification Gate** with split-screen transcript traceability before tasks enter a **4-column drag-and-drop Kanban board** with persisted subtasks, date-bucketed timeline scheduling, immutable audit trails, interactive decision lifecycle tracking, custom SVG productivity analytics, and a **SQLite-grounded AI Execution Copilot** capable of executing 1-click workload rebalancing and follow-up interventions. End-to-end verification demonstrates sub-500ms pipeline execution, sub-10ms database latency, a 78 KB gzipped frontend bundle, and 100% pass rates across automated unit and integration test suites.

**Keywords:** *Multi-Agent Systems, Meeting Intelligence, Natural Language Processing, Intent Classification, Human-in-the-Loop AI, Organizational Memory, Retrieval-Augmented Generation (RAG), FastAPI, React, SQLite, Chrome Manifest V3.*

---

## 📑 Master Table of Contents (Aligned for a 60-Page Technical Project Report)

<details open>
<summary><strong>Click to expand / collapse full chapter index</strong></summary>

1. [Chapter 1: Introduction & Problem Formulation](#chapter-1-introduction--problem-formulation)
2. [Chapter 2: Literature Survey & Comparative Market Analysis](#chapter-2-literature-survey--comparative-market-analysis)
3. [Chapter 3: Feasibility Study & System Requirements Specification (SRS)](#chapter-3-feasibility-study--system-requirements-specification-srs)
4. [Chapter 4: System Architecture & High-Level Design (HLD)](#chapter-4-system-architecture--high-level-design-hld)
5. [Chapter 5: 11-Agent Intelligence Engine & Mathematical Formulations (LLD)](#chapter-5-11-agent-intelligence-engine--mathematical-formulations-lld)
6. [Chapter 6: Database Design, ER Model & Data Dictionary](#chapter-6-database-design-er-model--data-dictionary)
7. [Chapter 7: Complete REST API Specification (33 FastAPI Routes)](#chapter-7-complete-rest-api-specification-33-fastapi-routes)
8. [Chapter 8: Frontend Architecture, Design System & UI Walkthrough](#chapter-8-frontend-architecture-design-system--ui-walkthrough)
9. [Chapter 9: Chrome Extension Architecture (Manifest V3)](#chapter-9-chrome-extension-architecture-manifest-v3)
10. [Chapter 10: Implementation, Project Structure & Deployment Guide](#chapter-10-implementation-project-structure--deployment-guide)
11. [Chapter 11: Testing Strategy, Test Case Matrix & Performance Evaluation](#chapter-11-testing-strategy-test-case-matrix--performance-evaluation)
12. [Chapter 12: Security, Data Privacy & Ethical AI Analysis](#chapter-12-security-data-privacy--ethical-ai-analysis)
13. [Chapter 13: Challenges Faced, Limitations, Lessons Learned & Roadmap](#chapter-13-challenges-faced-limitations-lessons-learned--roadmap)
14. [Chapter 14: Conclusion, 60-Page Report Page-Budget Blueprint & References](#chapter-14-conclusion-60-page-report-page-budget-blueprint--references)

</details>

---

# Chapter 1: Introduction & Problem Formulation

## 1.1 Background & Motivation

> *"Meetings are where organizations think together. But thinking is worthless without execution."*

In hybrid and remote-first engineering organizations, synchronous video meetings (Google Meet, Zoom, Microsoft Teams) are the primary decision-making mechanism. Despite massive investments in video conferencing and project tracking software, teams suffer from severe post-meeting execution decay:

- **73% of verbally agreed action items** from team meetings are never completed on time (*Harvard Business Review*).
- **$37 billion is lost annually** in the United States alone due to unproductive, unexecuted, or repeated meetings (*Atlassian State of Teams Survey*).
- Knowledge workers spend an average of **30 minutes manually summarizing** and copying tasks after every 60-minute sync.
- Critical technical decisions, trade-offs, and blockers stay trapped in ephemeral audio or siloed static documents that are rarely revisited in subsequent sprints.

## 1.2 The Meeting-to-Execution Gap

```
  Discussed in Meeting (100%)          Captured as Notes (~60%)           Executed Outcomes (~25%)
 ┌──────────────────────────┐        ┌──────────────────────────┐        ┌──────────────────────────┐
 │ • 12 Action Commitments  │        │ • Unstructured bullets   │        │ • 3 Tasks completed      │
 │ • 4 Key Architecture     │  ───►  │ • Missing owners         │  ───►  │ • 2 Decisions forgotten  │
 │   Decisions              │        │ • Ambiguous "by Friday"  │        │ • 9 Commitments slipped  │
 │ • 3 Technical Blockers   │        │ • No follow-up tracking  │        │ • Same blockers repeated │
 └──────────────────────────┘        └──────────────────────────┘        └──────────────────────────┘
```

Formally, if a meeting $M_k$ produces a ground-truth set of verbal commitments $C_k$, decisions $D_k$, and risks $R_k$, the **Execution Conversion Efficiency** is defined as:

$$\eta_{\text{exec}}(M_k) = \frac{|C_k^{\text{completed}}|}{|C_k^{\text{discussed}}|} \times 100\%$$

Conventional meeting workflows fail because the transition from raw speech $T_k$ to tracked tasks $C_k^{\text{tracked}}$ requires manual human transcription, ownership disambiguation, date resolution, deduplication, and cross-meeting reconciliation.

## 1.3 Core Problem Statement

SmartMeet AI v3.0 solves eight tightly coupled engineering problems:

| ID | Problem Area | Root Cause in Current Workflows | Organizational Impact |
|---|---|---|---|
| **P1** | **Decision Amnesia** | Decisions are buried in linear transcripts without lifecycle tracking | Teams repeatedly re-debate already settled technical choices |
| **P2** | **Ownership Ambiguity** | Passive NLP confuses *who spoke* with *who owns* a delegated task | Bystander effect (*"I thought you were handling that"*) |
| **P3** | **Relative Deadline Drift** | Phrases like *"by Friday"* or *"next Wednesday"* stay as static text | Deadlines lose calendar grounding once the meeting ends |
| **P4** | **Greeting & Chatter Pollution** | Naïve extractors convert *"Good morning team"* or *"Let's review"* into tasks | Noise erodes user trust in AI-generated minutes |
| **P5** | **Zero Cross-Meeting Continuity** | Every meeting is processed in isolation without historical memory | Same blockers resurface across 4–7 consecutive sprints undetected |
| **P6** | **Black-Box AI Extraction** | Users cannot inspect *why* a task was extracted or verify accuracy before commit | Resistance to automated task creation in enterprise boards |
| **P7** | **Disconnected Execution & Workload Blindness** | Notes live in docs while tasks live in Kanban; nobody sees hour-based overload | Key engineers quietly reach >150% sprint capacity while teammates sit idle |
| **P8** | **Cloud Privacy & Token Latency** | Sending proprietary meetings to external LLM APIs adds cost, latency & privacy risk | Enterprise security blockers for sensitive internal meetings |

## 1.4 Project Objectives

### Primary Objectives
1. **Multi-Modal Capture**: Ingest live Google Meet captions, microphone audio with dynamic speaker switching, and `.vtt`/`.srt`/`.txt`/`.md` transcript uploads.
2. **Modular 11-Agent Processing**: Decompose meeting understanding into 11 single-responsibility agents achieving zero external API cost and < 500ms end-to-end execution.
3. **Human-in-the-Loop Governance**: Enforce explicit human verification with split-screen verbatim transcript traceability and explainable AI reasoning before database persistence.
4. **Closed-Loop Execution Tracking**: Provide an integrated 4-column drag-and-drop Kanban board, date-bucketed timeline, persisted subtasks, dependencies, and immutable audit logs.
5. **Compounding Organizational Memory**: Build a relational cross-meeting memory graph tracking decision lifecycles, semantic recall matches, recurring blockers, Delta Briefings, and auto-generated next-meeting agendas.
6. **Grounded Actionable Copilot**: Deliver a live SQLite-backed AI Copilot (`⌘J`) and Semantic Search (`⌘K`) capable of answering workspace queries and triggering 1-click interventions.

## 1.5 Project Scope

| In Scope (Delivered in v3.0) | Out of Scope (Planned for v3.1–v4.0) |
|---|---|
| Local-first 11-agent NLP & reasoning pipeline in Python 3.11 | Mandatory paid external LLM API keys (kept optional for v3.1) |
| Auto-migrating relational SQLite persistence (`meetings`, `tasks`, `decisions`, `reminders`) | Multi-tenant cloud PostgreSQL cluster & enterprise SSO/RBAC |
| Chrome Manifest V3 extension for live Google Meet captions | Native Zoom / MS Teams desktop SDK plugins |
| React 18 + TypeScript SPA with Warm Parchment Light & Obsidian Dark themes | Native iOS/Android mobile apps |
| Real exports: Markdown (`.md`), Calendar (`.ics`), CSV, JSON & Slack/Email digest copy | Live two-way OAuth sync with external Jira/Slack workspaces |

---

# Chapter 2: Literature Survey & Comparative Market Analysis

## 2.1 Review of Academic & Industry Approaches

Research in automated meeting understanding spans four historical generations:

1. **Extractive Text Summarization (2005–2016)**: Early work on the AMI and ICSI Meeting Corpora (Murray et al., 2005; Garg et al., 2009) used TF-IDF, MMR (Maximal Marginal Relevance), and supervised SVM/CRF classifiers to detect dialogue acts and action items. While interpretable and fast, these pipelines lacked end-to-end task tracking and cross-meeting reconciliation.
2. **Neural Sequence-to-Sequence & Transformer Summarizers (2018–2022)**: Models such as BART, PEGASUS, and DialogLED (Zhong et al., 2021) improved fluency on conversational corpora (QMSum, MeetingBank) but suffered from context-window truncation on long transcripts, factual hallucinations, and opaque decision-making.
3. **Commercial Transcription-First SaaS Assistants (2020–2025)**: Products such as **Otter.ai**, **Fireflies.ai**, **tl;dv**, **Fathom**, **Krisp**, and **Fellow.app** popularized automated meeting bots and post-call summaries. However, they treat each meeting as an isolated document, rely on cloud APIs with recurring per-seat costs, frequently generate false-positive tasks from casual banter, and stop short of integrated execution tracking.
4. **Agentic Execution Operating Systems (2025–Present — SmartMeet AI v3.0)**: Rather than single-prompt summarization, multi-agent systems decompose meeting intelligence into specialized cognitive stages (diarization → intent classification → entity/owner resolution → temporal normalization → deduplication → organizational memory reconciliation → health scoring → human verification → execution tracking).

## 2.2 Detailed Competitive Comparison Matrix

| Evaluation Dimension | Otter.ai | Fireflies.ai | tl;dv | Fathom | Fellow.app | **SmartMeet AI v3.0** |
|---|---|---|---|---|---|---|
| **Primary Focus** | Transcription | Call Recording & CRM | Video Clips | Call Notes | Agenda Templates | **End-to-End Execution OS** |
| **Architecture** | Cloud ASR + LLM | Cloud ASR + LLM | Cloud LLM | Cloud LLM | Manual + LLM | **11-Agent Modular Local Engine** |
| **8-Class Intent Pre-Filter** | ❌ No | ⚠️ Partial | ❌ No | ⚠️ Partial | ❌ No | **✅ Explicit Priority-Ordered Engine** |
| **Greeting / Noise Filtering** | ⚠️ Often leaks | ⚠️ Occasional | ⚠️ Occasional | ✅ Good | Manual | **✅ Systematic Pre-Extraction Filter** |
| **Assigner vs. Owner Disambiguation** | ❌ Weak | ⚠️ Partial | ❌ Weak | ⚠️ Partial | Manual | **✅ 5-Rule Cascading Resolution** |
| **Dynamic ISO Deadline Resolution** | ❌ Static text | ⚠️ Partial | ❌ Static text | ❌ Static text | Manual | **✅ ISO + Relative + EOD/EOW + Named Months** |
| **Human-in-the-Loop Verification Gate** | ❌ Auto-dumps | ❌ Auto-dumps | ❌ Auto-dumps | ❌ Auto-dumps | Manual | **✅ Split-Screen Click-to-Trace Portal** |
| **Explainable AI Reasoning Trace** | ❌ Black-box | ❌ Black-box | ❌ Black-box | ❌ Black-box | ❌ N/A | **✅ Per-Task Reasoning + Score Breakdown** |
| **Built-In Drag-and-Drop Kanban + Subtasks** | ❌ Export only | ❌ Export only | ❌ Export only | ❌ Export only | ⚠️ Lists only | **✅ 4-Col Kanban + Timeline + Audit Trail** |
| **Cross-Meeting Decision Lifecycle** | ❌ Isolated | ❌ Isolated | ❌ Isolated | ❌ Isolated | ⚠️ Manual | **✅ Proposed→Approved→Implemented→Verified→Changed** |
| **Semantic Cross-Meeting Recall & Reuse** | ❌ No | ⚠️ Keyword search | ⚠️ Clips | ❌ No | ❌ No | **✅ Token Similarity Recall + Reuse Counter** |
| **Workload Balancer & Actionable Copilot** | ❌ Chat only | ⚠️ Chat only | ❌ No | ❌ No | ❌ No | **✅ 1-Click Live SQLite Interventions** |
| **Speaker Talk-Time & Meeting Health Score** | ⚠️ Basic % | ✅ Talk ratio | ⚠️ Basic | ❌ No | ❌ No | **✅ Equity Bars + Explainable Health Score + Tone** |
| **Data Locality & Zero API Cost** | ❌ Cloud Paid | ❌ Cloud Paid | ❌ Cloud Paid | ❌ Cloud Paid | ❌ Cloud Paid | **✅ 100% Local SQLite, \$0 Token Cost** |

## 2.3 Identified Research & Engineering Gaps

The comparative survey surfaces four clear gaps that define SmartMeet AI v3.0's novelty:
1. **Intent-First Pipeline Ordering**: Classifying sentences into 8 mutually exclusive intents *before* task extraction eliminates greeting pollution and cleanly separates Decisions, Risks, Completed Milestones, Questions, and Actions.
2. **Explainable Governance**: Every extracted task carries its verbatim quote, approximate timestamp, extraction rule trace, confidence calibration, and cross-meeting match note.
3. **Stateful Organizational Memory**: Persisting normalized meetings, tasks, decisions, and reminders in a single relational SQLite store enables dynamic Delta Briefings, recurring blocker clustering, and decision stability metrics across sprints.
4. **Actionable RAG Copilot**: Moving beyond read-only Q&A so the Copilot can directly mutate execution state (rebalance overloaded engineers, extend overdue deadlines, unblock stalled items, schedule reminders) with full audit logging.

---

# Chapter 3: Feasibility Study & System Requirements Specification (SRS)

## 3.1 Feasibility Study

| Feasibility Type | Assessment | Justification |
|---|---|---|
| **Technical Feasibility** | **High** | Built on mature, open-source, industry-standard technologies: Python 3.11, FastAPI, Pydantic v2, SQLite 3, React 18, TypeScript 5, Vite 5, and Chrome Manifest V3. Zero external GPU or paid API dependencies required. |
| **Economic Feasibility** | **High (\$0 Operating Cost)** | Deterministic rule-based + token-similarity NLP runs on standard laptop CPUs with zero per-token API charges, zero vector database hosting fees, and free-tier Vercel/Render deployment options. |
| **Operational Feasibility** | **High** | Zero-configuration SQLite auto-initialization with seeded demo data, 3 one-click scenarios, drag-and-drop transcript upload, and a 5-step guided navigation pill minimize onboarding friction. |
| **Schedule & Maintainability Feasibility** | **High** | Strict separation of concerns across 11 modular agent files, auto-migrating DB helpers, typed TypeScript contracts, and automated test suites (`test_demo.py`, `test_api.py`) support rapid iteration. |

## 3.2 Functional Requirements Specification

| Req ID | Module | Functional Requirement Description |
|---|---|---|
| **FR-01** | Capture | System shall ingest pasted plain-text transcripts and `.vtt`, `.srt`, `.txt`, `.md` files via drag-and-drop upload. |
| **FR-02** | Capture | System shall support live browser microphone transcription via Web Speech API with active speaker switching, custom speaker addition, and bulk speaker renaming. |
| **FR-03** | Capture | Chrome MV3 extension shall scrape live Google Meet captions and stream deduplicated lines to `/api/live-captions`. |
| **FR-04** | Capture | System shall provide 3 curated 1-click realistic meeting scenarios and real-time transcript signal counters (lines, decisions, actions, risks, questions). |
| **FR-05** | Speech | `SpeechAgent` shall strip VTT/SRT markup, unnest nested speaker prefixes, remove stutters, extract open questions, and compute per-speaker talk-time share percentages. |
| **FR-06** | NLP | `IntentClassifier` shall classify each clause into one of 8 intents while filtering greetings and meta-chatter from task extraction. |
| **FR-07** | Summary | `SummaryAgent` shall preserve decimal metrics during segmentation and synthesize an abstractive executive summary plus Decisions, Risks, Completed Work, and Questions lists. |
| **FR-08** | Tasks | `ActionAgent`, `OwnerAgent`, `DeadlineAgent`, `PriorityAgent`, and `ValidationAgent` shall extract `Verb + Object` tasks, resolve owners vs. assigners, convert relative dates to ISO strings, estimate effort hours, synthesize subtasks, infer dependencies, and merge near-duplicates. |
| **FR-09** | Intelligence | `MeetingIntelligenceAgent` shall compute a dynamic explainable Meeting Health Score (35–98%) with itemized factors, Sentiment/Tone classification, Follow-Up Agenda, and Slack/Email Digest. |
| **FR-10** | Approval | Human Approval Portal shall provide split-screen click-to-trace highlighting between tasks and verbatim transcript lines, inline editing (title, owner, deadline, priority, hours), reject/add controls, and commit to SQLite. |
| **FR-11** | Execution | Execution Board shall support 4-column HTML5 drag-and-drop Kanban (`Pending`, `In Progress`, `Blocked`, `Completed`), multi-filtering, and a real date-bucketed Timeline view (`Overdue`, `Due Today`, `Tomorrow`, `This Week`, `Later`). |
| **FR-12** | Execution | Users shall be able to create new tasks, edit fields inline, toggle/add persisted subtasks, delete tasks, schedule reminders, and inspect immutable audit history logs. |
| **FR-13** | Memory | Cross-Meeting Memory Hub shall compute Project DNA, token-similarity memory matches across prior meetings, 1-click Decision Reuse counters, Delta Briefings, recurring blockers, and auto-generated Next Sync Agendas. |
| **FR-14** | Memory | Users shall interactively transition tracked decisions through `Proposed`, `Approved`, `Implemented`, `Verified`, and `Changed` states, dynamically recalculating Decision Stability %. |
| **FR-15** | Memory | Users shall click any archived meeting card to inspect its complete summary, decisions, risks, verbatim transcript, and download its Markdown report. |
| **FR-16** | Analytics | Analytics Dashboard shall render live SVG visualizations (Task Status Donut, Meeting Health Trend Bar Chart, Owner Workload vs. Capacity Bars), KPI summaries, and an AI Executive Brief modal. |
| **FR-17** | Rebalance | AI Workload Balancer (`POST /api/tasks/rebalance`) shall detect capacity overload (>16h sprint threshold) and execute 1-click task reassignment to the least-loaded teammate in SQLite. |
| **FR-18** | Reminders | Automated Reminder Scheduler shall persist task reminders in SQLite, allow queuing custom reminders, and support live `Send Now` delivery with timestamp logging. |
| **FR-19** | Copilot | AI Execution Copilot (`⌘J`, `POST /api/copilot/chat`) shall answer natural-language questions grounded in live SQLite records and execute 1-click interventions (rebalance, extend deadline, unblock, remind). |
| **FR-20** | Search | Universal Semantic Search (`⌘K`, `POST /api/search/query`) shall query meetings, transcripts, decisions, and tasks simultaneously and return grounded RAG summaries with tab navigation. |
| **FR-21** | Exports | System shall export meeting briefs as Markdown (`.md`), open task deadlines as iCalendar (`.ics`), and tabular/full analytics data as CSV and JSON. |
| **FR-22** | UX | Dashboard shall provide Warm Parchment Light and Obsidian Dark themes, live backend DB connectivity status, and non-blocking toast notifications. |

## 3.3 Non-Functional Requirements (NFR)

| Req ID | Category | Measurable Target | Verification Method |
|---|---|---|---|
| **NFR-01** | Performance | 11-agent pipeline completes in **< 500 ms** for a 40-line transcript | `test_demo.py` & API timing |
| **NFR-02** | Performance | SQLite CRUD queries complete in **< 10 ms** locally | `test_api.py` integration timing |
| **NFR-03** | Bundle Size | Frontend production bundle stays **< 100 KB gzipped** (`78.03 KB` actual) | `npm run build` Vite stats |
| **NFR-04** | Reliability | Auto-migrating SQLite schema upgrades older DB files without data loss | `_ensure_columns()` inspection |
| **NFR-05** | Privacy | 100% of transcript & task processing runs locally with zero external API transmission | Network inspection & architecture |
| **NFR-06** | Explainability | 100% of extracted tasks & health scores expose human-readable rule traces | UI inspection & API schema |
| **NFR-07** | Security | Parameterized SQL queries throughout `database.py` + Pydantic v2 input validation | Code review & schema validation |
| **NFR-08** | Usability | Full workflow (Capture → Approve → Execute → Memory → Analytics) navigable in ≤ 2 clicks | UI/UX walkthrough |

## 3.4 Hardware & Software Environment Requirements

| Layer | Minimum Requirement | Recommended Development Environment |
|---|---|---|
| **Processor** | Dual-Core 2.0 GHz CPU | Quad-Core Intel i5 / Ryzen 5 or Apple Silicon |
| **RAM** | 4 GB RAM | 8–16 GB RAM |
| **Storage** | 500 MB free disk space | 2 GB SSD |
| **Operating System** | Windows 10/11, macOS 12+, Ubuntu 20.04+ | Windows 11 / macOS / Linux |
| **Backend Runtime** | Python 3.10+ | Python 3.11 + virtual environment (`venv`) |
| **Frontend Runtime** | Node.js 18+ & npm 9+ | Node.js 20+ / 24+ & npm 10+ |
| **Browser** | Modern Chromium / Firefox / Safari | Google Chrome 120+ (required for MV3 extension & Web Speech API) |

## 3.5 Target User Personas

1. **Engineering Manager / Tech Lead (*Alex*)**: Runs sprint planning & pre-release syncs; uses Human Approval Portal, Workload Rebalancer, and Recurring Blocker intelligence to prevent burnout and schedule slips.
2. **Product Manager (*Maya*)**: Runs launch war rooms; relies on Decision Lifecycle tracking, Delta Briefings, `.md` briefs, and Slack/Email digests to keep leadership aligned.
3. **Software Engineer (*Priya / Kevin / Rahul*)**: Uses the Drag-and-Drop Kanban board, persisted subtasks, `.ics` calendar exports, and verbatim transcript quotes to confirm exact acceptance requirements without re-watching recordings.

---

# Chapter 4: System Architecture & High-Level Design (HLD)

## 4.1 Four-Tier System Architecture

```mermaid
flowchart TB
    subgraph Client["Tier 1: Multi-Modal Capture & Presentation Layer"]
        EXT["Chrome Extension (MV3)<br/>Google Meet DOM Scraper"]
        UI["React 18 + TypeScript SPA<br/>(5 Tabs + Copilot + ⌘K Search + Dark Mode)"]
        MIC["Browser Web Speech API<br/>& .vtt/.srt/.txt Drag-Drop"]
    end

    subgraph API["Tier 2: FastAPI REST Gateway (33 Routes)"]
        ROUTES["main.py<br/>CORS + Pydantic v2 Validation<br/>Exports (.md, .ics) + Live Captions"]
    end

    subgraph Agents["Tier 3: 11-Agent Intelligence Engine (backend/agents/)"]
        ORCH["MultiAgentOrchestrator"]
        A1["1. SpeechAgent<br/>(Diarize + Talk-Time)"]
        A2["2. IntentClassifier<br/>(8-Class Filter)"]
        A3["3. SummaryAgent"]
        A4["4. ActionAgent"]
        A5["5. OwnerAgent → 6. DeadlineAgent → 7. PriorityAgent"]
        A8["8. ValidationAgent"]
        A9["9. CrossMeetingAgent"]
        A10["10. MeetingIntelligenceAgent<br/>(Health + Sentiment + Agenda)"]
        A11["11. CopilotAgent<br/>(RAG Chat + Search + Rebalancer)"]
    end

    subgraph Storage["Tier 4: Auto-Migrating Relational Storage (SQLite 3)"]
        DB[("smartmeet.db<br/>• meetings<br/>• tasks<br/>• decisions<br/>• reminders")]
    end

    EXT -->|POST /api/live-captions| ROUTES
    MIC --> UI
    UI <-->|JSON REST API| ROUTES
    ROUTES --> ORCH
    ROUTES --> A11
    ORCH --> A1 --> A2
    A2 --> A3
    A2 --> A4 --> A5 --> A8 --> A9 --> A10
    A9 <--> DB
    A11 <--> DB
    ROUTES <--> DB
```

## 4.2 End-to-End Sequence Diagram (Capture to Execution & Memory)

```mermaid
sequenceDiagram
    actor User
    participant UI as React Frontend (Port 3000)
    participant API as FastAPI Server (Port 8000)
    participant Orch as MultiAgentOrchestrator (10 Stages)
    participant DB as SQLite (smartmeet.db)
    participant Cop as CopilotAgent

    User->>UI: Run Scenario / Drop .vtt File / Record Mic
    UI->>API: POST /api/orchestrate {title, transcript, mode}
    API->>Orch: run_pipeline(MeetingInput)
    Orch->>Orch: Speech → Intent → Summary + Action → Owner → Deadline → Priority → Validation
    Orch->>DB: Query historical tasks & meetings (CrossMeetingAgent)
    DB-->>Orch: Prior records for reconciliation & semantic match %
    Orch->>Orch: Compute Health Score, Sentiment, Talk-Time & Digest
    Orch-->>API: Full PipelineResult JSON
    API->>DB: save_meeting() + auto-register decisions
    API-->>UI: 200 OK {meeting_id, pipeline_result}

    UI-->>User: Render Human Approval Portal (Split-Screen Traceability)
    User->>UI: Edit/Reject items & Click "Verify & Commit"
    UI->>API: POST /api/tasks/approve {meeting_id, tasks}
    API->>DB: Non-destructive add_tasks() + auto-queue reminders
    DB-->>API: Committed
    API-->>UI: 200 OK → Navigate to Drag-and-Drop Kanban Board

    User->>UI: Open Copilot (⌘J): "Who is overloaded?"
    UI->>API: POST /api/copilot/chat {query}
    API->>Cop: chat(query)
    Cop->>DB: Read tasks, meetings, decisions & capacity
    Cop-->>API: Grounded answer + 1-click Rebalance action
    User->>UI: Click "Reassign task (Kevin → Rahul)"
    UI->>API: POST /api/tasks/rebalance
    API->>DB: update_task_fields() + append immutable audit history
    DB-->>UI: Board, Analytics & Memory refresh live
```

## 4.3 Data Flow Diagrams (DFD Level 0 & Level 1)

### DFD Level 0 (Context Diagram)
```
 ┌─────────────────┐   Live Captions / Audio / .vtt    ┌───────────────────────┐    Verified Action Plans,
 │ Meeting Host &  │ ────────────────────────────────► │                       │    Kanban Updates, .md/.ics,
 │  Participants   │ ◄──────────────────────────────── │   SmartMeet AI v3.0   │ ◄─► Copilot Interventions,
 └─────────────────┘   Approval Portal, Alerts, Briefs │      Platform         │    Decision Memory Recaps
                                                       └───────────┬───────────┘
                                                                   │ ACID Read/Write
                                                                   ▼
                                                       ┌───────────────────────┐
                                                       │  SQLite Relational DB │
                                                       │    (smartmeet.db)     │
                                                       └───────────────────────┘
```

### DFD Level 1 (Internal Data Flow)
1. **Process 1.0 (Ingestion & Normalization)**: Converts raw captions, mic text, or VTT/SRT files into structured speaker-attributed utterances and `SpeakerStat` vectors.
2. **Process 2.0 (Cognitive Extraction & Enrichment)**: Classifies every clause via `IntentClassifier`, extracts summaries/decisions/risks/questions, extracts `Verb + Object` actions, resolves owners/deadlines/priorities/hours/subtasks, and deduplicates candidates.
3. **Process 3.0 (Human Verification Gate)**: Holds extracted items in `Pending Approval`, exposing source quotes and AI reasons so humans modify or reject before committing to `D2: tasks` and `D4: reminders`.
4. **Process 4.0 (Execution & Audit Tracking)**: Persists drag-and-drop status changes, checklist toggles, task creation/deletion, and workload rebalancing with immutable `history` arrays.
5. **Process 5.0 (Organizational Memory & RAG Intelligence)**: Reads `D1: meetings`, `D2: tasks`, `D3: decisions`, and `D4: reminders` to serve Semantic Recall, Delta Briefings, Recurring Blocker clustering, SVG Analytics, Copilot Chat, and Universal `⌘K` Search.

---

# Chapter 5: 11-Agent Intelligence Engine & Mathematical Formulations (LLD)

SmartMeet AI v3.0 adopts a **deterministic, zero-latency, explainable multi-agent architecture**. Rather than treating NLP as a single opaque black box, each cognitive task is isolated into a dedicated Python class under `backend/agents/`.

## 5.1 Complete 11-Agent Registry

| # | Agent Class & File | Core Responsibility | Primary Algorithm | Complexity |
|---|---|---|---|---|
| **1** | `SpeechAgent` (`speech_agent.py`) | VTT/SRT cue stripping, speaker unnesting, stutter cleanup, open questions & talk-time share | Iterative regex unnesting + word-count aggregation | $O(L \cdot W)$ |
| **2** | `IntentClassifier` (`intent_classifier.py`) | 8-class sentence intent classification & greeting/noise filtering | Priority-ordered compiled regex cascade | $O(P \cdot W)$ |
| **3** | `SummaryAgent` (`summary_agent.py`) | Categorized Decisions/Risks/Completed extraction & abstractive executive prose | Decimal-safe segmentation + template synthesis | $O(S \cdot P)$ |
| **4** | `ActionAgent` (`action_agent.py`) | `Verb + Object` extraction, conditional trigger separation & timestamp interpolation | Dual conditional regex + 39-verb matcher | $O(S \cdot V)$ |
| **5** | `OwnerAgent` (`owner_agent.py`) | Assigner vs. Owner disambiguation across direct, group & self commitments | 5-rule priority cascade + participant map | $O(T \cdot K)$ |
| **6** | `DeadlineAgent` (`deadline_agent.py`) | Explicit ISO, named-month, `in N days`, weekday & EOD/EOW date resolution | Dynamic offset arithmetic from `date.today()` | $O(T)$ |
| **7** | `PriorityAgent` (`priority_agent.py`) | Urgency scoring, effort-hour estimation, starter subtasks & dependency inference | Deadline proximity + keyword banks + domain templates | $O(T)$ |
| **8** | `ValidationAgent` (`validation_agent.py`) | Near-duplicate merging, confidence calibration & human review flagging | Set-intersection word overlap ($\ge 0.65$) | $O(T^2 \cdot w)$ |
| **9** | `CrossMeetingAgent` (`cross_meeting_agent.py`) | Task reconciliation, semantic meeting recall, blocker clustering, Delta Briefing & Next Agenda | Dice token similarity + greedy risk clustering | $O(M \cdot \bar{w} + T \cdot T_{\text{hist}})$ |
| **10** | `MeetingIntelligenceAgent` (`meeting_intelligence_agent.py`) | Explainable Health Score breakdown, Sentiment/Tone, Follow-up Agenda & Digest | Weighted additive rubric + lexicon polarity | $O(W + T)$ |
| **11** | `CopilotAgent` (`copilot_agent.py`) | Live SQLite-grounded RAG Chat, `⌘K` Semantic Search & Workload Auto-Rebalancer | Intent routing + token-scored search + greedy load balancing | $O(M + T + D)$ |

*(Where $L$ = transcript lines, $W$ = total words, $S$ = clauses, $P$ = regex patterns, $V$ = action verbs, $T$ = extracted tasks, $K$ = speakers, $M$ = stored meetings, $D$ = decisions.)*

---

## 5.2 Deep-Dive Agent Algorithms & Mathematical Formulations

### Agent 1: `SpeechAgent` (Diarization, Subtitle Parsing & Talk-Time Equity)
- **Subtitle Normalization**: Detects and strips `WEBVTT`, `NOTE`, numeric SRT cue indices, `HH:MM:SS,mmm --> HH:MM:SS,mmm` timecodes, and converts `<v Speaker>text</v>` voice tags into `Speaker: text`.
- **Nested Prefix Unnesting**: Iteratively resolves double-tagged lines (e.g., `Rahul: BHUVAN: hello` → `BHUVAN: hello`) up to 3 levels while guarding against non-speaker prefixes (`http:`, `note:`, `warning:`).
- **Speech Stutter Deduplication**: Removes consecutive duplicate words > 2 characters (`"hello hello hello"` → `"hello"`).
- **Speaker Participation Share Formula**: For each unique speaker $i$ with word count $W_i$:

$$\text{Share}_i = \frac{W_i}{\max\left(\sum_{j=1}^{K} W_j,\; 1\right)} \times 100\%$$

- **Duration Heuristic**: Estimates meeting duration cleanly from utterance density and word volume:

$$\hat{D}_{\min} = \text{clamp}\left(\text{round}\left(\max\left(\frac{W_{\text{total}}}{25},\; 1.8 \cdot L\right)\right),\; 5,\; 90\right)$$

### Agent 2: `IntentClassifier` (Priority-Ordered 8-Class Cascade)
Every clause is evaluated strictly in priority order so higher-specificity intents suppress false positives:
1. **Question vs. Polite Action Disambiguation**: Clauses ending in `?` are classified as `Question` (0.95) *unless* they match a direct delegation request (`^(can|could|would) you (please)? (finish|prepare|update|fix|deploy|build|verify|...)`), which is routed to `Action` (0.93).
2. **Greetings & Meta-Discussion Filter**: Filters `"good morning"`, `"welcome team"`, `"let's review"`, `"let's lock in"`, `"agenda for today"`, `"sounds good"`, etc. → `Discussion` (0.95), unless an explicit future deadline or `please <verb>` directive is embedded.
3. **Exploratory Status Updates**: Filters `"currently working on"`, `"looking into"`, `"experimenting with"` → `Information` (0.90).
4. **Decision Intent**: Matches `"we decided"`, `"decided to"`, `"agreed on/to"`, `"freeze new features"`, `"prioritize"`, `"unanimously agreed"`, `"standardize on"` → `Decision` (0.94).
5. **Completed Milestone Intent**: Matches past-tense milestones (`completed`, `implemented`, `improved from`, `reached N%`, `dropped by`, `shipped`) **only when** no future auxiliary (`will`, `need to`, `by friday`, `please`) is present → `Completed` (0.93).
6. **Risk / Blocker Intent**: Matches pluralized technical risk signals (`bottlenecks?`, `blockers?`, `memory spikes?`, `high memory`, `timeouts?`, `failover`, `outages?`, `exhaustion`, `vulnerabilities`, `delays?`) when not a future task → `Risk` (0.92).
7. **Action Intent**: Matches 39 imperative/future action verbs or explicit temporal deadlines (`by monday..sunday|tomorrow|eod|eow`) → `Action` (0.91).
8. **Fallback**: Defaults to `Information` (0.60).

### Agent 3 & Agent 4: `SummaryAgent` & `ActionAgent`
- **Decimal-Preserving Sentence Splitting**: Uses negative lookbehind/lookahead regex `(?<!\d)[\.\!\?\;\n]+(?!\d)` so metrics such as `96.5%` or `v3.0` are never split mid-number.
- **Conditional Clause Separation**: Parses both leading conditionals (`"If embedding evaluation is positive, prepare the report"`) and trailing conditionals (`"I'll prepare the comparison report if embedding evaluation is positive"`) into separate `task` and `condition` fields.
- **Approximate Timestamp Interpolation**: For line index $i \in \{0, \dots, L-1\}$ in a meeting of duration $\hat{D}_{\min}$:

$$t_i = \left\lfloor \frac{i + 1}{\max(L, 1)} \cdot \hat{D}_{\min} \cdot 60 \right\rfloor \text{ seconds} \;\longrightarrow\; \texttt{MM:SS}$$

### Agent 5: `OwnerAgent` (5-Rule Ownership Resolution Cascade)

| Priority | Rule Name | Trigger Pattern | Example Utterance | Resolved Owner | `assigned_by` |
|---|---|---|---|---|---|
| **Rule 1** | Direct Address | `^<Name>, (please\|can you\|<verb>)` | `"Alex: Kevin, please improve prompts"` | **Kevin** | Alex |
| **Rule 2** | Group Directive | `everyone`, `all of us`, `let's`, `we need to` | `"Alex: Let's all audit failover"` | **Team** | Alex |
| **Rule 3** | Self-Commitment | `I will`, `I'll`, `I am going to`, `myself` | `"Priya: I'll prepare the test plan"` | **Priya** | Priya |
| **Rule 4** | Named Mention / Known Speaker | `assigned to <Name>`, `<Name> will <verb>`, or known speaker match | `"Alex: Priya will verify load times"` | **Priya** | Alex |
| **Rule 5** | Speaker Fallback | Remaining single-speaker action | `"Rahul: Update the Swagger docs"` | **Rahul** | Rahul |

An `INVALID_NAMES` guard set (`Today`, `Tomorrow`, `Please`, `Sprint`, `Monday`..`Sunday`, `Sure`, `Great`, etc.) prevents non-person capitalized words from ever being misassigned as owners.

### Agent 6 & Agent 7: `DeadlineAgent` & `PriorityAgent`
- **Dynamic Temporal Resolution**: Evaluates dates relative to `datetime.date.today()` in 5 stages: (1) Explicit ISO `YYYY-MM-DD`, (2) Named month + day (`July 28`, `Dec 24`), (3) `in N days`, (4) Relative weekday / `EOD` / `EOW` / `tomorrow` / `next <weekday>` (adds +7 days if `next <weekday>` falls within ≤ 3 days), and (5) 4-day sprint default.
- **Priority & Effort Estimation**:
  - `High`: Deadline within ≤ 2 days OR urgency keywords (`critical`, `urgent`, `blocker`, `failover`, `security`, `production`, `disaster recovery`, `today`, `tomorrow`).
  - `Medium`: Action delivery verbs (`improve`, `prepare`, `finish`, `build`, `configure`, `deploy`, `verify`, `optimize`).
  - `Low`: General follow-ups.
  - Effort hours mapped by technical complexity: `8h` (migrations, Redis/cluster infra, security audits, failover, load tests), `6h` (implement/build/integrate/configure/pipeline), `4h` (verify/prepare/report/benchmark), `3h` (lightweight follow-ups).
- **Contextual Subtask Synthesis**: Generates 3 domain-matched checklist items per task (Verification/QA template, Infra/Deploy template, Documentation/Report template, AI/ML/Prompt template, or Generic Implementation template) — persisted directly in SQLite.

### Agent 8: `ValidationAgent` (Deduplication & Confidence Calibration)
For every pair of candidate tasks $(A, B)$ with sets of content words ($\ge 4$ chars) $W_A$ and $W_B$, near-duplicate overlap is computed via the **Szymkiewicz–Simpson Overlap Coefficient**:

$$\text{Overlap}(A, B) = \frac{|W_A \cap W_B|}{\max(\min(|W_A|, |W_B|),\; 1)}$$

If $\text{Overlap}(A, B) \ge 0.65$ or one title is a substring of the other, tasks are merged, retaining the version with an explicit deadline or greater specificity. Confidence is calibrated per task:

$$c_{\text{cal}} = \text{clamp}\Big(c_{\text{raw}} - 0.12 \cdot \mathbb{I}[\text{unassigned}] - 0.08 \cdot \mathbb{I}[\text{no deadline}] + 0.03 \cdot \mathbb{I}[\text{owned} \land \text{dated}],\; 0.55,\; 0.99\Big)$$

Tasks with $c_{\text{cal}} \ge 0.88$ and a valid owner receive `High Confidence` (`Pending Approval`); others are flagged `Review Recommended` (`REVIEW`).

### Agent 9: `CrossMeetingAgent` (Organizational Memory & Semantic Recall)
1. **Historical Task Reconciliation**: Computes keyword overlap between new task $t_{\text{new}}$ and every persisted task $t_{\text{old}}$ with a $+0.15$ same-owner bonus; matches scoring $\ge 0.50$ attach a live `cross_meeting_note` referencing prior status and owner.
2. **Cross-Meeting Semantic Recall (Dice Similarity)**: Given stopword-filtered keyword sets $T_c$ (current meeting) and $T_m$ (archived meeting $m$):

$$\text{Match\%}(c, m) = \text{clamp}\left(\text{round}\left(\frac{2 \cdot |T_c \cap T_m|}{|T_c| + |T_m|} \times 210\right),\; 42,\; 97\right)$$

3. **Recurring Blocker Mining**: Greedily clusters risk clauses across chronological meetings and currently `Blocked` tasks whenever $\ge 2$ domain keywords intersect, tracking occurrence count, severity (`High` / `Medium`), and date timeline (`2026-12-08 ➔ 2026-12-15 ➔ 2026-12-20`).
4. **Decision Stability Metric**:

$$\text{Decision Stability} = \frac{|D_{\text{total}}| - |D_{\text{changed}}|}{|D_{\text{total}}|} \times 100\%$$

### Agent 10: `MeetingIntelligenceAgent` (Explainable Health Score & Sentiment)
1. **Sentiment Polarity & Tone**: Counts positive lexicon hits $P$ and risk/blocker lexicon hits $N$:

$$s = \text{clamp}\left(0.62 + 0.32 \cdot \frac{P - N}{\max(P + N,\; 3)},\; 0.15,\; 0.96\right)$$

Mapped to 4 executive tones: `At Risk` ($|R| \ge 3 \lor s < 0.42$), `Urgent` ($|R| \ge 2 \land s < 0.60$), `Aligned` ($|D| \ge 2 \land s \ge 0.70$), or `Constructive`.

2. **Explainable Meeting Health Score Rubric** (Base = $68$, clamped to $[35, 98]$):

| Scoring Factor | Condition | Point Impact |
|---|---|---|
| Owner Coverage | $\ge 90\%$ assigned / $70\text{–}89\%$ / $< 70\%$ | $+12$ / $+4$ / $-10$ |
| Deadline Clarity | $100\%$ dated vs. missing dates | $+8$ / $-5$ |
| Concrete Decisions | $\min(10,\; 5 \times |D|)$ | $+5$ to $+10$ |
| Risk Exposure | Zero blockers vs. active risks $-\min(14,\; 4 \times |R|)$ | $+4$ or $-4$ to $-14$ |
| Speaker Balance | Top speaker $\le 55\%$ vs. monologue $> 72\%$ | $+6$ / $-5$ |
| Open Questions | $-\min(6,\; 2 \times |Q|)$ | $-2$ to $-6$ |

### Agent 11: `CopilotAgent` (SQLite RAG, Search & Auto-Rebalancer)
- **Workload Capacity Model**: Assumes a configurable `16 hr` active sprint capacity per individual owner. Capacity percentage is $\text{Cap}_o = \frac{\sum_{t \in \text{Open}(o)} h_t}{16} \times 100\%$.
- **Greedy Auto-Rebalance Heuristic**: Identifies the heaviest loaded owner $o_{\max}$ and lightest available teammate $o_{\min}$. When $H(o_{\max}) > H(o_{\min}) + 3\text{h}$, selects the lowest-disruption movable task (preferring `Pending` over `In Progress`), reassigns it in SQLite, and appends an immutable audit log entry authored by `AI Workload Balancer`.

---

# Chapter 6: Database Design, ER Model & Data Dictionary

SmartMeet AI v3.0 uses an embedded, ACID-compliant **SQLite 3** relational database (`backend/smartmeet.db`) with automatic forward-compatible schema migration via `_ensure_columns()` on startup.

## 6.1 Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    MEETINGS ||--o{ TASKS : "generates"
    MEETINGS ||--o{ DECISIONS : "records"
    TASKS ||--o{ REMINDERS : "schedules"

    MEETINGS {
        TEXT id PK
        TEXT title
        TEXT date
        TEXT transcript
        TEXT summary
        TEXT decisions "JSON Array"
        TEXT risks "JSON Array"
        TEXT completed_work "JSON Array"
        TEXT speakers "JSON Array"
        TEXT speaker_stats "JSON SpeakerStat[]"
        TEXT questions "JSON Array"
        INTEGER health_score
        TEXT health_breakdown "JSON Breakdown[]"
        TEXT sentiment_label
        REAL sentiment_score
        INTEGER duration_minutes
        REAL overall_confidence
        TEXT followup_agenda "JSON Array"
        TEXT followup_digest
        TEXT created_at
    }

    TASKS {
        TEXT id PK
        TEXT meeting_id FK
        TEXT task
        TEXT context
        TEXT owner
        TEXT assigned_by
        TEXT deadline
        TEXT priority
        REAL confidence
        TEXT confidence_level
        TEXT status
        TEXT item_type
        TEXT condition
        TEXT depends_on
        INTEGER estimated_hours
        INTEGER progress_percent
        TEXT subtasks "JSON SubTask[]"
        TEXT ai_reason
        TEXT origin_meeting
        TEXT origin_timestamp
        TEXT origin_transcript_quote
        TEXT history "JSON HistoryItem[]"
        TEXT cross_meeting_note
        TEXT created_at
        TEXT updated_at
    }

    DECISIONS {
        TEXT id PK
        TEXT meeting_id FK
        TEXT meeting_title
        TEXT title
        TEXT status
        TEXT owner
        TEXT impact
        INTEGER reused_count
        TEXT created_at
        TEXT updated_at
    }

    REMINDERS {
        TEXT id PK
        TEXT task_id FK
        TEXT recipient
        TEXT channel
        TEXT priority
        TEXT message
        TEXT status
        TEXT scheduled_for
        TEXT sent_at
    }
```

## 6.2 Complete Data Dictionary

### Table 1: `meetings` (20 Columns)
Stores full meeting records, NLP summaries, speaker participation telemetry, dynamic health scoring, and generated digests.

| Column | Type | Default / Constraint | Description |
|---|---|---|---|
| `id` | `TEXT` | `PRIMARY KEY` | Unique meeting identifier (e.g., `m-prev-001`, `m-4f8a12`) |
| `title` | `TEXT` | `NOT NULL` | Meeting title |
| `date` | `TEXT` | `NOT NULL` | ISO date `YYYY-MM-DD` |
| `transcript` | `TEXT` | `NOT NULL` | Normalized speaker-prefixed transcript |
| `summary` | `TEXT` | `NOT NULL` | Abstractive executive summary |
| `decisions` | `TEXT` | `NOT NULL` (JSON) | Array of extracted decision strings |
| `risks` | `TEXT` | `'[]'` (JSON) | Array of extracted risk/blocker strings |
| `completed_work` | `TEXT` | `'[]'` (JSON) | Array of completed milestone strings |
| `speakers` | `TEXT` | `'[]'` (JSON) | Unique detected participants |
| `speaker_stats` | `TEXT` | `'[]'` (JSON) | Array of `{speaker, utterances, word_count, share_percent, questions_asked, commitments}` |
| `questions` | `TEXT` | `'[]'` (JSON) | Extracted unanswered/open questions |
| `health_score` | `INTEGER` | `82` | Dynamic explainable Meeting Health Score (35–98) |
| `health_breakdown` | `TEXT` | `'[]'` (JSON) | Itemized score factors `{label, impact, status, detail}` |
| `sentiment_label` | `TEXT` | `'Constructive'` | Tone classification (`Aligned`, `Constructive`, `Urgent`, `At Risk`) |
| `sentiment_score` | `REAL` | `0.65` | Normalized polarity score ($0.15\text{–}0.96$) |
| `duration_minutes` | `INTEGER` | `30` | Estimated meeting duration in minutes |
| `overall_confidence` | `REAL` | `0.92` | Mean calibrated extraction confidence |
| `followup_agenda` | `TEXT` | `'[]'` (JSON) | Auto-generated next sync agenda items |
| `followup_digest` | `TEXT` | `''` | Slack/Email formatted executive digest |
| `created_at` | `TEXT` | ISO timestamp | Record creation timestamp |

### Table 2: `tasks` (25 Columns)
Stores non-destructively persisted action items, checklist subtasks, traceability metadata, and immutable change history.

| Column | Type | Default / Constraint | Description |
|---|---|---|---|
| `id` | `TEXT` | `PRIMARY KEY` | Unique task ID (e.g., `t-104`, `t-9c3a11`) |
| `meeting_id` | `TEXT` | `FOREIGN KEY → meetings(id)` | Source meeting reference |
| `task` | `TEXT` | `NOT NULL` | Concise `Verb + Object` task title |
| `context` | `TEXT` | `NULL` | Source speaker utterance context |
| `owner` | `TEXT` | `NOT NULL` | Resolved task owner |
| `assigned_by` | `TEXT` | `'Meeting'` | Speaker who delegated the task |
| `deadline` | `TEXT` | `NOT NULL` | Resolved ISO target date `YYYY-MM-DD` |
| `priority` | `TEXT` | `NOT NULL` | `High`, `Medium`, or `Low` |
| `confidence` | `REAL` | `NOT NULL` | Calibrated confidence ($0.55\text{–}1.00$) |
| `confidence_level` | `TEXT` | `'High Confidence'` | Human-readable confidence tier |
| `status` | `TEXT` | `NOT NULL` | `Pending`, `In Progress`, `Blocked`, `Completed`, or `Pending Approval` |
| `item_type` | `TEXT` | `'Action Item'` | Item category |
| `condition` | `TEXT` | `NULL` | Extracted conditional trigger (`If ...`) |
| `depends_on` | `TEXT` | `NULL` | Upstream blocking task or prerequisite |
| `estimated_hours` | `INTEGER` | `4` | Estimated sprint effort in hours |
| `progress_percent` | `INTEGER` | `0` | Auto-computed from completed subtasks (0–100%) |
| `subtasks` | `TEXT` | `'[]'` (JSON) | Array of `{id, title, completed}` |
| `ai_reason` | `TEXT` | `NULL` | Explainable AI rule trace |
| `origin_meeting` | `TEXT` | `NULL` | Source meeting title |
| `origin_timestamp` | `TEXT` | `NULL` | Approximate meeting timestamp `MM:SS` |
| `origin_transcript_quote` | `TEXT` | `NULL` | Verbatim quote from meeting transcript |
| `history` | `TEXT` | `'[]'` (JSON) | Immutable append-only array of `{timestamp, action, author}` |
| `cross_meeting_note` | `TEXT` | `NULL` | Reconciliation note linking historical tasks |
| `created_at` / `updated_at` | `TEXT` | ISO timestamps | Audit timestamps |

### Table 3: `decisions` (10 Columns) & Table 4: `reminders` (9 Columns)
- **`decisions`**: Tracks `id`, `meeting_id`, `meeting_title`, `title`, `status` (`Proposed` / `Approved` / `Implemented` / `Verified` / `Changed`), `owner`, `impact`, `reused_count`, `created_at`, and `updated_at`. New decisions from `/api/orchestrate` and `/api/upload-meeting` are automatically deduplicated and registered.
- **`reminders`**: Tracks `id`, `task_id`, `recipient`, `channel` (`Slack + Email`, `Email Engine`, `Calendar + Slack`), `priority`, `message`, `status` (`Queued`, `Sent`), `scheduled_for`, and `sent_at`. Approving non-completed tasks automatically queues follow-up reminders.

## 6.3 Seed Dataset Architecture
On first initialization, `seed_db()` populates **3 chronological meetings** (`Sprint 10 Architecture & Kickoff`, `Sprint 11 OCR & Pipeline Scaling Review`, `Sprint 12 Pre-Release Execution Sync`), **7 linked tasks** spanning all 4 Kanban columns, **4 tracked decisions**, and **4 reminders**, ensuring immediate out-of-the-box demonstration of cross-meeting semantic recall, recurring blocker mining, workload overload detection, and velocity trend charts.

---

# Chapter 7: Complete REST API Specification (33 FastAPI Routes)

The backend (`backend/main.py`) runs on **FastAPI + Uvicorn** with automatic OpenAPI/Swagger documentation at `http://127.0.0.1:8000/docs`, Pydantic v2 schema validation, and CORS enabled for local React/Vite dev servers and Chrome Extension origins.

## 7.1 Complete Endpoint Registry

| Category | Method | Endpoint | Purpose |
|---|---|---|---|
| **Health** | `GET` | `/` | Root service metadata (`v3.0.0`, 11 agents) |
| **Health** | `GET` | `/api/health` | Live DB & engine health probe used by Frontend `Live DB` indicator |
| **Live Captions** | `POST` | `/api/live-captions` | Receive deduplicated Google Meet captions from Chrome Extension |
| **Live Captions** | `GET` | `/api/live-captions` | Consume & flush buffered live caption lines |
| **Live Captions** | `DELETE` | `/api/live-captions` | Clear active live caption buffer |
| **Meetings** | `GET` | `/api/meetings` | List all archived meetings ordered newest-first |
| **Meetings** | `GET` | `/api/meetings/{meeting_id}` | Fetch full meeting detail with linked tasks & decisions |
| **Meetings** | `DELETE` | `/api/meetings/{meeting_id}` | Delete a meeting and its linked decision records |
| **Meetings** | `POST` | `/api/upload-meeting` | Multipart file (`.vtt`/`.srt`/`.txt`/`.md`) or form transcript ingestion + 10-stage pipeline |
| **Meetings** | `POST` | `/api/orchestrate` | Run full 10-stage multi-agent pipeline on JSON `MeetingInput` & persist meeting |
| **Exports** | `GET` | `/api/meetings/{meeting_id}/export/markdown` | Download complete Markdown (`.md`) executive report with tables & transcript |
| **Tasks** | `GET` | `/api/tasks` | Fetch all tasks hydrated with `subtasks` and `history` |
| **Tasks** | `POST` | `/api/tasks` | Create a manual task directly on the Execution Board |
| **Tasks** | `POST` | `/api/tasks/approve` | Commit human-verified tasks non-destructively to SQLite + auto-queue reminders |
| **Tasks** | `PATCH` | `/api/tasks/{task_id}` | Partial update of task fields/subtasks with automatic immutable audit logging |
| **Tasks** | `POST` | `/api/tasks/{task_id}/status` | Update Kanban column status (`Pending`, `In Progress`, `Blocked`, `Completed`) |
| **Tasks** | `DELETE` | `/api/tasks/{task_id}` | Delete a task and cascade-remove its reminders |
| **Tasks** | `POST` | `/api/tasks/rebalance` | Execute AI Workload Auto-Rebalancer (explicit or automatic greedy reassignment) |
| **Exports** | `GET` | `/api/tasks/export/ics` | Download RFC 5545 iCalendar (`.ics`) file containing all open task deadlines |
| **Decisions** | `GET` | `/api/decisions` | List all tracked decisions across meetings |
| **Decisions** | `POST` | `/api/decisions/{decision_id}/status` | Transition lifecycle status (`Proposed`/`Approved`/`Implemented`/`Verified`/`Changed`) |
| **Decisions** | `POST` | `/api/decisions/{decision_id}/reuse` | Increment `reused_count` when a historical decision is reused |
| **Reminders** | `GET` | `/api/reminders` | List all automated & manual reminders |
| **Reminders** | `POST` | `/api/reminders` | Queue a new Slack / Email / Calendar reminder |
| **Reminders** | `POST` | `/api/reminders/{reminder_id}/send` | Mark reminder `Sent` and record ISO delivery timestamp |
| **Copilot & RAG** | `POST` | `/api/copilot/chat` | SQLite-grounded conversational Copilot returning text + executable intervention actions |
| **Copilot & RAG** | `POST` | `/api/search/query` | Universal semantic search across meetings, tasks & decisions with RAG summary |
| **Intelligence** | `GET` | `/api/cross-meeting/recap` | Return full `CrossMeetingRecap` (DNA, Recall, Blockers, Delta, Agenda, Trends) |
| **Dashboard** | `GET` | `/api/dashboard/stats` | Aggregated KPI counts, avg health score, rebalance suggestion & recap |

*(Plus 5 built-in FastAPI OpenAPI / Swagger / ReDoc documentation routes = **33 total registered routes**.)*

## 7.2 Key Request & Response JSON Contracts

### 1. Run Multi-Agent Pipeline — `POST /api/orchestrate`
```json
// Request
{
  "title": "Sprint 12 Intelligence & Release Sync",
  "transcript": "Alex: Kevin, please improve the prompt templates by Friday.\nAlex: We decided to freeze new features until failover tests pass.",
  "mode": "demo"
}

// Response (200 OK — Abbreviated)
{
  "meeting_id": "m-a93f12",
  "title": "Sprint 12 Intelligence & Release Sync",
  "date": "2026-12-22",
  "pipeline_result": {
    "speakers": ["Alex", "Rahul", "Priya", "Kevin"],
    "speaker_stats": [
      { "speaker": "Alex", "utterances": 4, "word_count": 51, "share_percent": 45.5, "questions_asked": 0, "commitments": 0 }
    ],
    "summary": "Alex, Rahul, Priya, Kevin reviewed active deliverables and execution priorities...",
    "decisions": ["We decided to freeze new features until security audit and disaster recovery failover pass"],
    "risks": ["The OCR worker queue has a CPU bottleneck under concurrent upload spikes"],
    "completed_work": ["The OCR pipeline for receipt processing improved from 88% to 96.5% accuracy"],
    "questions": ["Priya: Can we confirm Redis cluster staging credentials with DevOps before Tuesday?"],
    "health_score": 93,
    "health_breakdown": [
      { "label": "Owner Coverage (100%)", "impact": 12, "status": "positive", "detail": "3/3 action items have explicit owners." }
    ],
    "sentiment_label": "Constructive",
    "sentiment_score": 0.74,
    "memory_matches": [
      { "meeting_id": "m-prev-003", "meeting_title": "Sprint 12 Pre-Release Execution Sync", "similarity_percent": 91 }
    ],
    "validation_status": "VALID",
    "overall_confidence": 0.94,
    "tasks": [
      {
        "id": "t-48c21e",
        "task": "Improve the prompt templates and Redis retry logic by Friday",
        "owner": "Kevin",
        "assigned_by": "Alex",
        "deadline": "2026-12-25",
        "priority": "Medium",
        "estimated_hours": 8,
        "confidence": 0.94,
        "ai_reason": "Verb 'improve' detected | Owner 'Kevin' (Direct address by Alex) | Deadline: Relative 'friday' → 2026-12-25",
        "subtasks": [
          { "id": "st-1", "title": "Prepare environment config & access credentials", "completed": false }
        ]
      }
    ]
  }
}
```

### 2. SQLite-Grounded AI Copilot — `POST /api/copilot/chat`
```json
// Request
{ "query": "Who is overloaded right now?" }

// Response (200 OK)
{
  "answer": "📊 **Real-Time Team Capacity Breakdown** (16 hr sprint threshold):\n• Kevin: 175% (28h across 4 open tasks) — 🔴 OVERLOADED\n• Priya: 88% (14h across 2 open tasks) — 🟡 AT CAPACITY\n• Rahul: 50% (8h across 2 open tasks) — 🟢 AVAILABLE\n\n💡 **AI Recommendation:** Reassign 'Optimize Prompt Templates & Fallback Heuristics' from Kevin to Rahul to reduce Kevin's load by 6 hrs.",
  "actions": [
    {
      "label": "⚡ Reassign 'Optimize Prompt Templates & Fa' (Kevin → Rahul)",
      "action_type": "rebalance",
      "payload": { "task_id": "t-105", "new_owner": "Rahul" }
    }
  ],
  "sources": 10
}
```

---

# Chapter 8: Frontend Architecture, Design System & UI Walkthrough

## 8.1 Component Hierarchy & State Orchestration

```mermaid
flowchart LR
    APP["App.tsx<br/>• Theme (Light/Dark)<br/>• Global Shortcuts (⌘K, ⌘J, Esc)<br/>• Live DB Health & State Sync"]
    API["services/api.ts<br/>24 Typed REST Wrappers"]

    APP --> HDR["Header.tsx<br/>Floating Pill Nav + Live DB Badge + Theme Toggle"]
    APP --> CAP["MeetingUpload.tsx<br/>3 Scenarios + VTT/SRT Dropzone + Speaker Studio"]
    APP --> APR["HumanApprovalModal.tsx<br/>Health Score + Talk-Time Bars + Split Traceability"]
    APP --> BRD["TaskBoard.tsx<br/>Drag-and-Drop Kanban + Timeline + Audit Drawer"]
    APP --> MEM["CrossMeetingIntelligence.tsx<br/>DNA + Recall + Decision Lifecycle + Agenda"]
    APP --> ANA["AnalyticsPanel.tsx<br/>SVG Donut/Bar Charts + Rebalancer + Reminders"]
    APP --> COP["AiExecutionCopilot.tsx<br/>Live SQLite RAG Drawer + 1-Click Interventions"]
    APP --> SRC["MeetingSearchModal.tsx<br/>⌘K Universal Search Modal"]
    APP --> TST["Toast.tsx<br/>Non-Blocking Notification Stack"]

    APP <--> API
    CAP <--> API
    APR <--> API
    BRD <--> API
    MEM <--> API
    ANA <--> API
    COP <--> API
    SRC <--> API
```

## 8.2 Dual-Theme Design System Tokens (`frontend/src/index.css`)

SmartMeet AI v3.0 implements a zero-framework custom CSS variable design system inspired by **Memorisely Warm Parchment** for Light Mode and **Obsidian Studio** for Dark Mode (persisted in `localStorage`):

| Semantic Token | Light Mode (Warm Parchment) | Dark Mode (Obsidian Studio) | Usage |
|---|---|---|---|
| `--color-warm-parchment` | `#faf9f6` | `#0b1120` | Page canvas background |
| `--color-paper-white` | `#ffffff` | `#111827` | Primary elevated cards & floating pill navbar |
| `--color-surface-subtle` | `#f8fafc` | `#1e293b` | Kanban columns, input surfaces & KPI tiles |
| `--color-soft-linen` | `#e4e2d9` | `#273449` | Hairline card borders & dividers |
| `--color-ink-black` | `#171717` | `#f8fafc` | Primary display & body typography |
| `--color-stone` | `#555555` | `#94a3b8` | Secondary metadata & labels |
| `--color-accent` | `#2563eb` | `#38bdf8` | Active tabs, progress bars & focus highlights |

## 8.3 Live Application Screenshots (Captured from SmartMeet AI v3.0)

### Screen 1: Capture Studio & 10-Stage Multi-Agent Pipeline
Shows the `Live DB` indicator, floating 5-stage navigation pill, 7-node visual pipeline progress tracker, multi-modal input switcher (`1-Click Scenarios`, `Upload / Paste Transcript`, `Live Microphone`, `Google Meet Live`), real-time signal counters, and 3 curated simulation scenarios.

![Capture Studio](./report_screenshots/01_capture_studio.png)

### Screen 2: Human-in-the-Loop Verification Portal
Displays the dynamic **Explainable Meeting Health Score** (`93%`, Tone: `Constructive`), 4-quadrant **AI Chief of Staff Executive Brief**, **Speaker Talk-Time & Participation Equity** progress bars, and interactive **Split-Screen Transcript Traceability** where clicking any action item highlights and scrolls directly to its verbatim utterance on the left.

![Human Approval Portal](./report_screenshots/02_human_approval_portal.png)

### Screen 3: Drag-and-Drop 4-Column Kanban Execution Board
Features the dark **Execution Score** banner (with explainable `"Why 55%?"` modal), **Team Capacity & Workload Balancer** highlighting overloaded owners (`Kevin: 28h / 16h`) with a 1-click **Auto-Rebalance** button, `.ics` calendar export, `+ New Task` modal, and 4 HTML5 drag-and-drop columns (`Pending / To-Do`, `In Progress`, `Blocked`, `Completed`) with persisted subtask checklists and task dependency pills.

![Execution Board](./report_screenshots/03_execution_board_kanban.png)

### Screen 4: Cross-Meeting Organizational Memory & Decision Lifecycle
Displays the compact **Project DNA** bar (`4 Meetings Indexed / 41 Linked Entities`), **Live Semantic Recall & Decision Reuse** cards (`91%` and `71%` match scores), **Delta Briefing** (`Health Score: 84% ➔ 93% (+9%)`), interactive **Decision Lifecycle Registry**, auto-generated **AI Next Sync Agenda**, mined **Recurring Blockers**, **Owner Risk Intelligence**, and clickable **Indexed Meeting Archive** cards.

![Cross-Meeting Memory](./report_screenshots/04_cross_meeting_memory.png)

### Screen 5: Productivity Analytics (SVG Charts) & Live AI Execution Copilot
Combines live executive KPIs, the **AI Workload Balancer Engine**, custom zero-dependency SVG charts (**Task Status Donut**, **Meeting Health Trend Bar Chart**, **Owner Workload vs. Capacity**), the persisted **Automated Reminder Scheduler** (with `Send Now`), and the slide-over **AI Execution Copilot (`⌘J`)** answering `"Who is overloaded right now?"` from live SQLite records with an executable 1-click reassignment intervention.

![Analytics & Live Copilot](./report_screenshots/05_analytics_and_copilot.png)

---

# Chapter 9: Chrome Extension Architecture (Manifest V3)

The `extension/` directory provides a lightweight **Chrome Manifest V3** extension (`SmartMeet AI v3 — Live Google Meet Capture`) that streams real-time meeting captions directly into the local FastAPI backend without joining the call as an intrusive visible bot.

## 9.1 Manifest V3 Permissions & Security Scope
- **Permissions**: `activeTab`, `tabCapture`, `storage`, `scripting`.
- **Host Permissions**: `https://meet.google.com/*`, `https://*.zoom.us/*`, plus local backend/frontend origins (`127.0.0.1` & `localhost` on ports `8000`, `3000`, `5173`).
- **Isolation**: `content.js` executes in Chrome's isolated content-script world, while `background.js` runs as an event-driven MV3 service worker.

## 9.2 Dual-Selector Google Meet Caption Scraping & Streaming
Because Google Meet frequently rotates obfuscated CSS classes across web deployments, `extension/content.js` monitors both modern and legacy caption DOM containers every 1,000 ms:
- **Container Selectors**: `.a4cQT .nMcdL`, `.T4LgNc`, `.aGsWq`, `[jsname="YSZttd"]`, `[jscontroller="yQffFe"]`.
- **Speaker Selectors**: `.NWpY1d`, `.zsT3Me`, `[data-sender-name]`, `.sub-title`.
- **Caption Text Selectors**: `.ygicle`, `.VbkSUe`, `.iT2bBf`, `[jsname="tgaKEf"]`.
- **Deduplication**: Maintains an in-memory `Set` of `"speaker: text"` keys before issuing asynchronous `POST /api/live-captions` requests (to a configurable `backendUrl` stored in `chrome.storage.local`) and notifies `background.js` (`CAPTION_LINE`) to update the live counter in `popup/popup.html`.

---

# Chapter 10: Implementation, Project Structure & Deployment Guide

## 10.1 Complete Annotated Project Structure

```
smartmeet-ai/
├── 📂 backend/                            # FastAPI Python Backend (v3.0)
│   ├── main.py                            # 33 REST routes, CORS, .md & .ics export endpoints
│   ├── models.py                          # Pydantic v2 schemas for pipeline, CRUD, Copilot & Recap
│   ├── database.py                        # Auto-migrating SQLite engine (4 tables + seed data)
│   ├── requirements.txt                   # FastAPI, Uvicorn, Pydantic, python-multipart, requests
│   ├── test_demo.py                       # 11-agent pipeline & Copilot verification suite
│   ├── test_api.py                        # 8-stage full-stack API integration test suite
│   ├── smartmeet.db                       # Auto-generated SQLite 3 database file
│   └── 📂 agents/                         # 11-Agent Intelligence Engine
│       ├── orchestrator.py                # Coordinates 10-stage processing pipeline
│       ├── speech_agent.py                # VTT/SRT parser, diarization & talk-time analytics
│       ├── intent_classifier.py           # 8-class priority-ordered regex classifier
│       ├── summary_agent.py               # Categorized analyst & abstractive executive prose
│       ├── action_agent.py                # Verb+Object task extractor & conditional parser
│       ├── owner_agent.py                 # 5-rule owner vs. assigner resolution engine
│       ├── deadline_agent.py              # Dynamic ISO, weekday, EOD/EOW & named-month resolver
│       ├── priority_agent.py              # Urgency, effort hours, contextual subtasks & deps
│       ├── validation_agent.py            # 65% overlap deduplication & confidence calibration
│       ├── cross_meeting_agent.py         # Reconciliation, Dice recall, blockers, Delta & Agenda
│       ├── meeting_intelligence_agent.py  # Dynamic Health Score, Sentiment & Digest synthesizer
│       └── copilot_agent.py               # SQLite RAG Copilot, ⌘K Search & Auto-Rebalancer
│
├── 📂 frontend/                           # React 18 + TypeScript + Vite 5 SPA
│   ├── index.html                         # HTML shell & Google Fonts Inter
│   ├── vite.config.ts                     # Vite config (dev server on 127.0.0.1:3000)
│   ├── package.json                       # React 18.3, TypeScript 5.2, Vite 5.3, lucide-react
│   └── 📂 src/
│       ├── App.tsx                        # Global state, routing, Dark/Light theme, ⌘K & ⌘J
│       ├── main.tsx                       # React root mount
│       ├── index.css                      # Warm Parchment & Obsidian Dark design tokens
│       ├── types.ts                       # Shared TypeScript interfaces
│       ├── 📂 services/api.ts             # Typed REST API client with timeout guards
│       └── 📂 components/                 # 9 Interactive UI Modules
│           ├── Header.tsx                 # Floating pill nav, Live DB pill & theme toggle
│           ├── MeetingUpload.tsx          # Capture Studio, VTT/SRT upload & Speaker Studio
│           ├── HumanApprovalModal.tsx     # Split-screen click-to-trace approval portal
│           ├── TaskBoard.tsx              # Drag-and-drop Kanban, Timeline & Audit Drawer
│           ├── CrossMeetingIntelligence.tsx # Decision Lifecycle, Semantic Recall & Archive
│           ├── AnalyticsPanel.tsx         # Custom SVG charts, Rebalancer & Reminders
│           ├── AiExecutionCopilot.tsx     # Grounded SQLite Copilot drawer
│           ├── MeetingSearchModal.tsx     # ⌘K Universal Semantic Search modal
│           └── Toast.tsx                  # Animated non-blocking notification stack
│
├── 📂 extension/                          # Chrome Extension (Manifest V3)
│   ├── manifest.json                      # MV3 manifest (Meet, Zoom, ports 8000/3000/5173)
│   ├── content.js                         # Modern & legacy Google Meet caption scraper
│   ├── background.js                      # Service worker & meeting orchestration bridge
│   └── 📂 popup/                          # Extension popup HTML, CSS & JS
│
├── 📂 report_screenshots/                 # 5 captured 2x Retina screenshots for project report
├── brain.md                               # Architectural Single Source of Truth (v3.0)
├── render.yaml                            # Render cloud deployment blueprint (Backend)
├── vercel.json                            # Vercel edge deployment config (Frontend)
├── start_servers.bat                      # Windows 1-click full-stack launcher
└── README.md                              # Comprehensive v3.0 Technical Documentation
```

## 10.2 Installation & Quick Start

### 1. Clone Repository
```bash
git clone https://github.com/dhanusharer/smartmeet-ai.git
cd smartmeet-ai
```

### 2. Backend Setup (Python 3.11)
```bash
cd backend
py -3.11 -m venv venv
.\venv\Scripts\activate          # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
python main.py                   # Live at http://127.0.0.1:8000 (Docs: /docs)
```

### 3. Frontend Setup (Node.js 18+)
```bash
cd frontend
npm install
npm run dev                      # Live at http://127.0.0.1:3000
```

### 4. Windows 1-Click Launch & Chrome Extension Setup
- Double-click `start_servers.bat` from the project root to launch both servers simultaneously.
- To load the Chrome extension: open `chrome://extensions/` → enable **Developer Mode** → click **Load unpacked** → select the `extension/` folder.

### 5. Cloud Deployment
- **Frontend (Vercel)**: Configured via `vercel.json` (`cd frontend && npm install && npm run build`, output `frontend/dist`, SPA rewrite to `/index.html`).
- **Backend (Render)**: Configured via `render.yaml` (`uvicorn main:app --host 0.0.0.0 --port $PORT`, Python 3.11).

---

# Chapter 11: Testing Strategy, Test Case Matrix & Performance Evaluation

SmartMeet AI v3.0 is verified across four testing layers:
1. **Multi-Agent Pipeline Unit & Assertion Suite** (`backend/test_demo.py`): Verifies speech diarization, greeting suppression, decision/risk/question extraction, owner/deadline resolution, health scoring, talk-time stats, semantic recall, Copilot chat, and RAG search.
2. **End-to-End API & SQLite Integration Suite** (`backend/test_api.py`): Executes 8 isolated integration suites against a temporary SQLite DB covering health checks, orchestration, non-destructive approval, task CRUD + subtask progress + audit trail, decision lifecycle + reuse, Copilot + Search + Rebalance, Reminder send, and `.md`/`.ics` exports.
3. **Static Type Safety & Production Bundling**: Verified via `npx tsc --noEmit` (zero TypeScript errors) and `npm run build` (Vite production bundle built cleanly in **741 ms**).
4. **Live End-to-End Browser Verification**: Tested interactively in Chrome at `1440×900` against live Uvicorn (`:8000`) and Vite (`:3000`) servers across all 5 workflow tabs and the Copilot drawer.

## 11.1 Detailed Test Case Matrix

| Test ID | Module | Test Scenario / Input | Expected Result | Observed Output | Status |
|---|---|---|---|---|---|
| **TC-01** | `IntentClassifier` | `"Alex: Good morning everyone. Let's review our Sprint 13 deliverables."` | Filtered as `Discussion`; 0 tasks extracted | Greeting & opener excluded cleanly | ✅ Pass |
| **TC-02** | `OwnerAgent` | `"Alex: Kevin, please improve the prompt templates by Friday."` | `owner="Kevin"`, `assigned_by="Alex"` | `Kevin` resolved via Rule 1 (Direct Address) | ✅ Pass |
| **TC-03** | `ActionAgent` | `"Rahul: I will prepare the report if embedding evaluation is positive."` | Task separated from conditional clause | `condition="If embedding evaluation is positive"` | ✅ Pass |
| **TC-04** | `DeadlineAgent` | Relative `"by tomorrow"`, `"by Friday"`, `"by next Wednesday"` | Dynamic ISO dates computed from `date.today()` | Exact ISO dates (`2026-12-23`, `2026-12-25`, `2026-12-30`) | ✅ Pass |
| **TC-05** | `SummaryAgent` | `"OCR improved from 88% to 96.5% accuracy."` | Decimal `96.5%` not split across sentences | Intact milestone logged in `completed_work` | ✅ Pass |
| **TC-06** | `IntentClassifier` | `"High memory usage is causing occasional API timeouts."` | Classified as `Risk` (pluralized pattern) | Captured in `risks[]` | ✅ Pass |
| **TC-07** | `SpeechAgent` | WebVTT / SRT file with cue indices & `<v Speaker>` tags | Cue headers stripped; speaker turns & talk-time computed | Clean diarized transcript + `speaker_stats[]` | ✅ Pass |
| **TC-08** | `ValidationAgent` | Two near-duplicate tasks with $\ge 65\%$ word overlap | Merged into 1 canonical task preferring explicit deadline | Single deduplicated task retained | ✅ Pass |
| **TC-09** | `MeetingIntel` | 4-speaker sync with 100% owner/deadline coverage & 1 risk | Health score calculated with itemized breakdown + Tone | `93%` (`Constructive`), 5 breakdown items | ✅ Pass |
| **TC-10** | `database.py` | Approve 3 new tasks when 7 prior tasks exist | Non-destructive insert preserving all 7 existing tasks | 10 total tasks in SQLite + auto-queued reminders | ✅ Pass |
| **TC-11** | `PATCH /tasks/{id}` | Toggle 1 of 2 subtasks & set status `In Progress` | `progress_percent=50` + audit entry appended to `history` | Persisted accurately with timestamp & actor | ✅ Pass |
| **TC-12** | `TaskBoard` | Drag task card from `Pending` → `In Progress` | Status mutated via API & persisted across page reload | Column count & DB updated live | ✅ Pass |
| **TC-13** | `Decisions API` | Change decision status to `Changed` & click `Reuse` | Decision Stability % drops dynamically; `reused_count += 1` | Stability `80%`, reuse count incremented | ✅ Pass |
| **TC-14** | `CrossMeetingAgent` | Run `Sprint 12` scenario against seeded history | Semantic recall detects `Sprint 12 Pre-Release` & `Sprint 11` | `91% Match` & `71% Match` surfaced with reusable decisions | ✅ Pass |
| **TC-15** | `CopilotAgent` | Ask `"Who is overloaded right now?"` | Detects `Kevin` (>100% capacity) & returns rebalance action | `Kevin: 175% (28h)` + 1-click `Kevin → Rahul` button | ✅ Pass |
| **TC-16** | `Rebalance API` | Execute `POST /api/tasks/rebalance` | Moves pending task from heaviest to lightest teammate + audit log | Reassigned in SQLite & reflected across Board/Analytics | ✅ Pass |
| **TC-17** | `Search API (⌘K)` | Query `"Redis"` | Returns matching tasks, decisions, meetings & RAG summary | 4+ grounded hits returned across all 3 entity types | ✅ Pass |
| **TC-18** | `Exports` | `GET /meetings/{id}/export/markdown` & `GET /tasks/export/ics` | Valid Markdown report & RFC 5545 `VCALENDAR`/`VEVENT` stream | Valid `.md` headers & `.ics` calendar events downloaded | ✅ Pass |

## 11.2 Measured Performance Benchmarks

| Performance Indicator | Measured Result | Engineering Driver |
|---|---|---|
| **Full 11-Agent Pipeline Latency** | **< 120 ms** (avg on 10–40 line transcript) | Compiled local Python regex & set operations; zero network hops |
| **REST API Response Time** | **< 40 ms** (local FastAPI + SQLite) | Embedded ACID SQLite + Pydantic v2 Rust core (`pydantic-core`) |
| **Database Query Time** | **< 8 ms** | Lightweight local SQLite connection with row hydration |
| **Frontend Production Build Time** | **741 ms** | Vite 5 + Rollup ESM bundling (41 transformed modules) |
| **Frontend JS Bundle Size** | **282.14 KB raw / 78.03 KB gzipped** | Zero external chart/UI-kit bloat (custom inline SVG charts) |
| **Frontend CSS Bundle Size** | **4.92 KB raw / 1.64 KB gzipped** | Clean CSS custom properties for Light & Dark themes |
| **Chrome Extension Scan Cadence** | **1,000 ms interval** | Non-blocking DOM query with O(1) `Set` deduplication |

---

# Chapter 12: Security, Data Privacy & Ethical AI Analysis

## 12.1 Local-First Privacy Architecture
Unlike cloud SaaS meeting bots that stream confidential boardroom audio and proprietary source code discussions to third-party servers, **SmartMeet AI v3.0 processes 100% of transcripts locally** inside the user's Python runtime and persists exclusively to a local `smartmeet.db` SQLite file. Zero third-party API keys or external telemetry endpoints are invoked.

## 12.2 Threat Model & Engineering Mitigations

| Threat Vector | Risk | Mitigation Implemented in SmartMeet AI v3.0 |
|---|---|---|
| **SQL Injection** | Malicious transcript text injected into DB writes | 100% parameterized `?` SQL bindings across all queries in `backend/database.py` |
| **Cross-Site Scripting (XSS)** | Unsanitized speaker names or quotes rendered in UI | React 18 automatic JSX text escaping; zero `dangerouslySetInnerHTML` usage |
| **Schema / Payload Tampering** | Malformed JSON payloads crashing endpoints | Strict Pydantic v2 typed request schemas on all POST/PATCH endpoints |
| **AI Hallucination & Silent Errors** | Erroneous tasks silently polluting sprint backlogs | Mandatory **Human-in-the-Loop Verification Gate** + Verbatim Transcript Quote + Explainable AI Reason |
| **Accountability Disputes** | Unattributed edits to task deadlines or owners | Append-only **Immutable Audit History (`history[]`)** recording timestamp, diff, and actor (`User`, `AI Copilot`, `AI Workload Balancer`) |
| **Over-Broad Extension Access** | Extension scraping non-meeting tabs | MV3 `content_scripts` restricted exclusively to `https://meet.google.com/*` |

---

# Chapter 13: Challenges Faced, Limitations, Lessons Learned & Roadmap

## 13.1 Key Engineering Challenges & Resolutions
1. **Separating Greetings & Polite Questions from Action Items**: Early rule engines failed on polite imperatives (*"Can you finish the Login UI by Friday?"*) while over-extracting meeting openers (*"Let's review our Sprint 13 deliverables"*). Resolving this required a priority-ordered cascade with explicit polite-request disambiguation before the `?` question catch-all.
2. **Assigner vs. Owner Disambiguation**: Distinguishing `"Alex: Kevin, please..."` (Owner = Kevin) from `"Priya: I'll prepare..."` (Owner = Priya) required a 5-rule cascade paired with an `INVALID_NAMES` noun filter and known-speaker normalization map.
3. **Decimal Preservation in Technical Transcripts**: Naïve period splitting broke metrics like `96.5%` and `v3.0`. Switching to negative lookbehind/lookahead regex `(?<!\d)[\.\!\?\;\n]+(?!\d)` resolved this cleanly.
4. **Non-Destructive Schema Evolution**: Adding 15+ rich v3.0 columns (`subtasks`, `history`, `speaker_stats`, `health_breakdown`, `decisions` table) without breaking legacy v2.0 `smartmeet.db` files required building an idempotent `_ensure_columns()` auto-migration layer using SQLite `PRAGMA table_info`.
5. **Google Meet DOM Volatility**: Supporting both modern (`.a4cQT .nMcdL`, `.NWpY1d`, `.ygicle`) and legacy (`.T4LgNc`, `.zsT3Me`, `.iT2bBf`) DOM structures ensures resilient live caption extraction.

## 13.2 Current System Limitations
- **Idiomatic / Implicit Sarcasm & Nuance**: Deterministic regex patterns excel on structured engineering/business speech but may miss highly implicit or metaphorical commitments without an optional LLM fallback.
- **Single-Node SQLite Storage**: Optimized for individual teams and local deployments; multi-organization enterprise concurrency requires migrating `database.py` to PostgreSQL + Row-Level Security.
- **English-Primary Lexicons**: Current intent, sentiment, and temporal lexicons target English transcripts.

## 13.3 Phased Product Roadmap

| Release | Milestone | Status |
|---|---|---|
| **v3.0** | 11-Agent Engine, Explainable Health Score & Sentiment, Speaker Talk-Time, Drag-and-Drop Kanban, Decision Lifecycle, Live SQLite Copilot (`⌘J`) & RAG Search (`⌘K`), VTT/SRT Upload, Dark Mode, SVG Analytics, `.md`/`.ics` Exports | ✅ **Shipped** |
| **v4.0** | **Interactive SVG Knowledge Graph (Graph-RAG)**, **Pre-Meeting Intelligence Dossier**, **Granola-Style Private Steering Notes**, **WebSocket Live Meeting Coach & Burn-Rate Cost/ROI (CHBAE) Calculator**, **Optional Hybrid LLM Mode (Gemini / OpenAI / Local Ollama) + Enterprise PII Redaction Guard**, **Outbound Webhook Studio (Slack/Discord/Teams/Custom)**, **Team Accountability Scorecards**, **Side-by-Side Meeting Diff** & **Print-to-PDF Executive Reports** (47 FastAPI Routes) | ✅ **Shipped** |
| **v4.1** | Live two-way OAuth sync for Jira / Linear / Google Calendar & voice-triggered in-meeting commands | 🔜 Planned |
| **v4.2** | Zoom & Microsoft Teams caption adapters + Multilingual NLP lexicons (Spanish, Hindi, German, French) | 🔬 Research |
| **v5.0** | Multi-tenant PostgreSQL + pgvector semantic embeddings, Enterprise SSO (SAML/OIDC) & RBAC | 📋 Backlog |

---

# Chapter 14: Conclusion, 60-Page Report Page-Budget Blueprint & References

## 14.1 Conclusion

**SmartMeet AI v3.0** proves that closing the enterprise Meeting-to-Execution Gap does not require opaque, expensive, privacy-invasive cloud LLM wrappers. By decomposing conversational intelligence into **11 transparent, testable specialized agents**, enforcing a **Human-in-the-Loop Verification Gate** with click-to-trace verbatim quotes, persisting structured decisions and subtasks in an **auto-migrating relational SQLite store**, and equipping teams with a **drag-and-drop Kanban board, Cross-Meeting Memory Hub, SVG Analytics, and an actionable SQLite-grounded AI Copilot**, SmartMeet AI converts every meeting into verifiable, accountable execution.

## 14.2 Suggested 60-Page Project Report Chapter Allocation Blueprint

Use the table below to structure this documentation and the 5 screenshots in `./report_screenshots/` into a complete, well-balanced **60-page academic / capstone project report**:

| Report Section | Suggested Pages | Source Material in This README & Repo |
|---|---|---|
| **Front Matter** (Cover, Certificate, Declaration, Acknowledgement, Abstract, TOC, List of Figures & Tables) | **Pages 1–6 (6 pp.)** | Title block, Formal Abstract, Master TOC, Figure 1–5 captions |
| **Chapter 1: Introduction** (Background, Execution Gap, Problem Statement, Objectives, Scope) | **Pages 7–11 (5 pp.)** | Chapter 1 (§1.1–§1.5) + Meeting-to-Execution Gap diagram |
| **Chapter 2: Literature Survey & Market Analysis** (Academic history, 6-tool comparison matrix, Research Gaps) | **Pages 12–18 (7 pp.)** | Chapter 2 (§2.1–§2.3) + 14-dimension Competitive Table |
| **Chapter 3: Feasibility Study & SRS** (Feasibility, FR-01–FR-22, NFR-01–NFR-08, Hardware/Software, Personas) | **Pages 19–24 (6 pp.)** | Chapter 3 (§3.1–§3.5) |
| **Chapter 4: System Architecture & HLD** (4-Tier Architecture, Sequence Diagram, DFD Level 0 & 1) | **Pages 25–30 (6 pp.)** | Chapter 4 (§4.1–§4.3) + Mermaid Architecture/Sequence diagrams |
| **Chapter 5: Multi-Agent Engine & Algorithms (LLD)** (All 11 Agents, Formulas, Pseudocode, Complexity Table) | **Pages 31–40 (10 pp.)** | Chapter 5 (§5.1–§5.2) + `backend/agents/*.py` snippets |
| **Chapter 6: Database & REST API Engineering** (ER Diagram, 4-Table Data Dictionary, 33 Routes, JSON Payloads) | **Pages 41–46 (6 pp.)** | Chapter 6 & Chapter 7 + `backend/database.py`, `backend/main.py` |
| **Chapter 7: Frontend UI/UX & Chrome Extension** (Component Graph, Design Tokens, MV3 Architecture, Figures 1–5) | **Pages 47–52 (6 pp.)** | Chapter 8 & Chapter 9 + all 5 Retina screenshots (`./report_screenshots/`) |
| **Chapter 8: Testing, Performance & Security** (Test Strategy, TC-01–TC-18 Matrix, Benchmarks, Threat Model) | **Pages 53–57 (5 pp.)** | Chapter 11 & Chapter 12 + `test_demo.py`, `test_api.py` outputs |
| **Chapter 9: Conclusion, Future Scope & References** (Challenges, Limitations, Roadmap, Conclusion, Bibliography) | **Pages 58–60 (3 pp.)** | Chapter 13 & Chapter 14 (§14.1, §14.3) |
| **TOTAL** | **60 Pages** | Complete end-to-end coverage with diagrams, formulas, schemas & figures |

## 14.3 Academic & Technical References

1. Murray, G., Renals, S., & Carletta, J. (2005). *Extractive Summarization of Meeting Recordings*. Proceedings of Interspeech, pp. 593–596.
2. Purver, M., Ehlen, P., & Niekrasz, J. (2006). *Detecting Action Items in Multi-Party Meetings: Annotation and Initial Experiments*. Machine Learning for Multimodal Interaction (MLMI), Lecture Notes in Computer Science, Vol. 4299, Springer.
3. Garg, N., Favre, B., Riedhammer, K., & Hakkani-Tür, D. (2009). *ClusterRank: A Graph Based Method for Meeting Summarization*. Proceedings of Interspeech, pp. 1499–1502.
4. Zhong, M., Yin, D., Yu, T., Zaidi, A., Mutuma, M., Jha, R., Awadallah, A. H., Celikyilmaz, A., Liu, Y., Qiu, X., & Radev, D. (2021). *QMSum: A New Benchmark for Query-based Multi-domain Meeting Summarization*. Proceedings of NAACL-HLT, pp. 5905–5921.
5. Rogelberg, S. G., Scott, C., & Kello, J. (2007). *The Science and Fiction of Meetings*. MIT Sloan Management Review, 48(2), 18–21.
6. Harvard Business Review Analytic Services (2023). *Closing the Strategy-to-Execution Gap in Hybrid Workplaces*.
7. Atlassian Corporation (2024). *State of Teams & Meeting Productivity Report*.
8. Ramírez, S. (2024). *FastAPI — Modern, High-Performance Python Web Framework*. https://fastapi.tiangolo.com/
9. Pydantic Documentation (2024). *Data Validation Using Python Type Annotations (v2)*. https://docs.pydantic.dev/
10. Hipp, D. R. (2024). *SQLite Relational Database Engine Architecture*. https://sqlite.org/docs.html
11. Meta Open Source (2024). *React 18 Documentation*. https://react.dev/
12. Google Chrome Developers (2024). *Chrome Extensions Manifest V3 Architecture & Security Model*. https://developer.chrome.com/docs/extensions/mv3/

---

## 👥 Contributors & License

<div align="center">

### Team Trust Builders

| Role | Contribution |
|---|---|
| **Full-Stack Architecture** | End-to-end FastAPI, SQLite auto-migration & React/TypeScript platform |
| **Multi-Agent NLP Engineering** | 11-agent intelligence pipeline, intent classification, owner/deadline resolution & Copilot RAG |
| **UI/UX & Visualization** | Memorisely Warm Parchment / Obsidian Dark design system, Drag-and-Drop Kanban & SVG analytics |
| **Browser Engineering** | Manifest V3 Google Meet live caption capture extension |

**License:** Built for academic, hackathon, and demonstration evaluation. All rights reserved © 2026 Trust Builders.

---

### 🧠 SmartMeet AI v3.0
*Because meetings should produce executed outcomes, not just minutes.*

</div>
