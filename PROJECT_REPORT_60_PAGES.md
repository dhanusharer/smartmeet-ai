# SMARTMEET AI: AN AI CHIEF-OF-STAFF FOR MEETING INTELLIGENCE AND EXECUTION TRACKING

**VISVESVARAYA TECHNOLOGICAL UNIVERSITY** — JNANA SANGAMA, BELAGAVI – 590018, KARNATAKA  
**Department of Information Science and Engineering**, **AMC ENGINEERING COLLEGE**, 18th KM, Bannerghatta Main Road, Bengaluru – 560083  
**Submitted by:** PREETAM JADHAV (`1AM23IS121`), MARULASIDDAYYA (`1AM23IS106`)  
**Under the Guidance of:** Dr. Rashmi R. Deshpande (Associate Professor & HoD)  
**Academic Year:** 2026–2027  
**Formatted 63-Page Print Deliverables:** `SmartMeet_AI_Project_Report_63_Pages.pdf` and `SmartMeet_AI_Project_Report_63_Pages.docx`

---

## ACKNOWLEDGEMENT

At the very outset, we would like to express our sincere gratitude to all those who helped us in making this Project Phase II work a success. Completing this project required sustained effort, and the guidance and support of our experienced teachers played a vital role in steering us in the right direction.

First of all, we would like to thank the Management of **AMC Engineering College** for providing a supportive academic environment and well-equipped laboratories for the successful completion of our project work. In this regard, we express our sincere gratitude to our Founder Chairman, **Dr. K. R. Paramahamsa**, and our Principal, **Dr. Yuvaraju B. N.**, for providing us with all the necessary facilities in this college.

We are deeply grateful to our Project Guide and Head of the Department of Information Science and Engineering, **Dr. Rashmi R. Deshpande**, Associate Professor & HoD, for guiding us throughout the project with her insight, constant encouragement, and timely technical feedback.

We thank our Project Coordinators, **Dr. Rashmi R. Deshpande**, **Ms. Tejashree K**, and **Ms. Mariya Sneha T**, Department of Information Science and Engineering, for their continuous coordination and support during every review stage. We also thank all the faculty members and technical staff of our department, our classmates, and our parents for standing by us and encouraging us throughout this work.

## ABSTRACT

Meetings remain the main way software teams and organizations coordinate their daily work, align on technical decisions, and assign responsibilities. Despite the large amount of time spent in online calls, a major share of verbally agreed action items is never completed on time. Workplace surveys indicate that roughly 73 percent of meeting commitments slip or remain untracked once a call ends, and unproductive meetings cost organizations billions of dollars each year. Most existing meeting assistants focus almost entirely on automatic speech transcription and generic text summaries. They often turn casual greetings into false tasks, confuse the person who assigns a task with the person responsible for completing it, leave phrases such as 'by Friday' as unresolved text, and treat every meeting as an isolated document without remembering earlier decisions or repeated blockers.

This project presents SmartMeet AI, a full-stack, local-first meeting intelligence and execution tracking web application built to close the gap between meeting discussions and completed work. The system is organized around a modular multi-agent Python pipeline managed by a central orchestrator over FastAPI and backed by an auto-migrating SQLite relational database. Meetings can be captured live from Google Meet using a Manifest V3 Chrome extension, recorded through a browser microphone speaker studio, or imported as VTT, SRT, Markdown, or plain-text transcripts along with private host shorthand notes. Before analysis, an optional local privacy guard redacts sensitive personal identifiers such as emails, phone numbers, card numbers, and API tokens.

Inside the backend pipeline, specialized modules normalize transcripts, compute speaker talk-time distribution, filter conversational noise through an eight-class intent classifier, extract clear verb-object action items, resolve assigner-versus-owner ambiguity using a five-rule cascade, normalize relative dates into ISO calendar deadlines, estimate effort hours, merge duplicates, and calculate explainable meeting health and return-on-investment indicators. Rather than auto-creating tasks without review, the platform enforces a Human-in-the-Loop verification portal with side-by-side transcript traceability. Approved items flow directly into a four-column drag-and-drop Kanban board, a cross-meeting memory hub with a relational knowledge graph, productivity analytics, SSRF-guarded Slack and Discord webhooks, and a database-grounded AI Execution Copilot capable of one-click workload rebalancing. Automated testing confirms low-latency local execution, full explainability, and reliable end-to-end tracking without depending on paid cloud language model APIs.

**Keywords:** *Meeting Intelligence, Multi-Agent Pipeline, Rule-Based Natural Language Processing, Human-in-the-Loop Verification, Execution Tracking, FastAPI, SQLite, React, TypeScript, Chrome Extension Manifest V3.*

---

# CHAPTER 1: INTRODUCTION

In modern software engineering teams and business organizations, regular meetings are essential for planning sprints, reviewing architecture changes, resolving blockers, and tracking project milestones. With the shift toward hybrid and remote work, most of these discussions now take place on video conferencing tools such as Google Meet, Zoom, and Microsoft Teams. Although teams spend a significant portion of their weekly schedule inside synchronous calls, the actual outcomes of those discussions are frequently lost once participants close the browser tab.

Traditional note-taking relies heavily on one participant manually typing points into a document, chat channel, or personal notebook while trying to follow the conversation. When discussions move quickly, important technical decisions are recorded without context, deadlines are written informally, and action items lack a clear owner. After the meeting ends, someone must manually copy those notes into a project tracker such as Jira, Trello, or a spreadsheet. Because this manual follow-up is repetitive and time-consuming, many commitments are forgotten or delayed until the next weekly review.

SmartMeet AI is designed and developed as a complete web-based platform that turns raw meeting conversations into verified, owned, and trackable work items. Instead of acting as a passive transcription tool that simply archives walls of text, the system connects live meeting capture, structured natural language extraction, mandatory human review, task execution tracking, and cross-meeting memory within one local-first environment.

A core design choice of this project is transparency and data control. Many commercial meeting assistants transmit private corporate audio and transcripts to third-party cloud language models, raising privacy concerns, recurring subscription costs, and unpredictable hallucinations. SmartMeet AI uses a deterministic multi-agent processing pipeline written in Python with an optional local privacy shield and an optional hybrid language model adapter. Every extracted task, deadline, and health metric retains the exact source sentence and rule trace so team members can inspect and trust the output in seconds.

## 1.1 Background

Meetings serve as the primary coordination layer in nearly every knowledge-driven workplace. Engineering teams run daily standups, sprint planning sessions, architecture reviews, and incident retrospectives, while academic and administrative teams hold project reviews and faculty coordination meetings. Empirical workplace research published by management institutes and productivity studies indicates that knowledge workers spend between 15 and 25 percent of their working hours in scheduled calls, and senior leads spend even more.

Despite this investment of time and salary cost, follow-through after meetings remains weak. Studies cited across software engineering and management literature report that a majority of verbally agreed action items are either forgotten, left unassigned, or delayed past their intended dates. Workers also spend an estimated 20 to 30 minutes manually summarizing notes and updating task boards after a single one-hour meeting.

Recent advances in automatic speech recognition and browser captioning have made raw transcripts easy to generate. However, a raw transcript by itself does not solve execution tracking. A 45-minute meeting easily produces several thousand words of informal dialogue filled with greetings, interruptions, side remarks, and half-finished sentences. Bridging the gap between spoken dialogue and dependable project execution requires structured intent filtering, accurate owner and date resolution, human verification, and persistent cross-meeting recall.

## 1.2 Existing Systems and Their Drawbacks

Organizations today rely either on manual meeting minutes or on commercial cloud meeting assistants such as Otter.ai, Fireflies.ai, tl;dv, Fathom, and Fellow.app. Manual documentation is flexible, but it places a heavy burden on the note-taker, leads to inconsistent formatting across teams, and leaves historical records scattered across emails, chat threads, and disconnected files.

Commercial AI notetakers improve transcription speed by joining video calls with automated bots and sending the resulting transcript to large cloud language models for summarization. While convenient for reading high-level recaps, these tools exhibit several recurring drawbacks in practical engineering workflows:

First, most commercial tools focus on passive summarization rather than closed-loop execution. They generate bullet lists that still must be reviewed, cleaned, and manually transferred into a task board, leaving no built-in way to track whether commitments actually move from pending to completed.

Second, generic language model prompts often produce noisy tasks from casual banter and greetings, and they frequently confuse the person who delegates a task with the person who is supposed to perform it. For example, when a manager says, 'Rahul, please verify the staging build by Thursday,' naive systems often credit the manager as the task owner simply because the manager spoke the line.

Third, relative deadlines such as 'tomorrow', 'by end of week', or 'next Tuesday' are typically left as plain text strings rather than resolved to exact calendar dates anchored to the meeting date. Once a few days pass, 'by Thursday' becomes ambiguous.

Fourth, existing assistants treat every meeting in isolation. They rarely maintain a structured decision lifecycle across weeks or detect when the same technical blocker reappears across three or four consecutive sprint reviews. Finally, sending internal engineering discussions to external cloud servers introduces recurring token costs, latency, and confidentiality risks for teams handling sensitive code or client data.

## 1.3 Proposed System

The proposed system, SmartMeet AI, is a full-stack web application and Chrome extension engineered to manage the complete lifecycle of a meeting from live capture through verified execution. The platform is built using React 18 and TypeScript on the frontend, Python 3.11 and FastAPI on the backend, SQLite 3 for auto-migrating local relational persistence, and a Manifest V3 Chrome extension for live Google Meet caption capture.

Users can bring meeting content into the platform in four ways: streaming live captions directly from a Google Meet tab, recording spoken dialogue through the browser microphone with a Speaker Studio interface, uploading standard transcript files (.vtt, .srt, .txt, or .md), or running built-in realistic sprint scenarios for demonstration and testing. Attendees can also jot down private shorthand notes during a meeting, which the backend automatically fuses with the full transcript during synthesis.

Every submitted meeting is processed by a central Multi-Agent Orchestrator that coordinates specialized modules for PII redaction, speech normalization and talk-time analysis, eight-class sentence intent classification, structured summarization, verb-object action extraction, five-rule owner disambiguation, ISO deadline normalization, effort and priority scoring, deduplication, cross-meeting recall, and explainable health and cost evaluation.

Before any extracted task enters the project database, SmartMeet AI displays the draft results in a Human-in-the-Loop verification portal. Reviewers click any candidate task to highlight its exact verbatim source sentence in the transcript, inspect the rule trace, edit any field inline, or discard unwanted drafts. Once approved, tasks and decisions are saved in SQLite and immediately populate a four-column drag-and-drop Kanban board, a date-bucketed timeline, a cross-meeting memory hub with an interactive knowledge graph, productivity analytics charts, and a database-grounded AI Execution Copilot.

![Fig 1.1 The Meeting-to-Execution Decay Gap vs. SmartMeet AI Closed Loop](report_diagrams/fig1_1_execution_gap.png)

*Fig 1.1 The Meeting-to-Execution Decay Gap vs. SmartMeet AI Closed Loop*

From Fig 1.1, conventional passive note-taking workflows lose the majority of verbal commitments between discussion and follow-through, whereas SmartMeet AI connects capture, multi-agent extraction, human approval, and Kanban execution in one closed loop.

## 1.4 Advantages of Proposed System

1. **End-to-End Execution Tracking:** Unlike passive transcription apps, SmartMeet AI carries every verified action item directly into an interactive Kanban board with subtasks, deadlines, status transitions, and an audit log.

2. **Accurate Owner and Deadline Resolution:** A five-rule ownership cascade cleanly separates the person assigning work from the person owning it, while the deadline module converts relative phrases like 'tomorrow' or 'by Friday' into exact ISO calendar dates.

3. **Noise-Free Intent Filtering:** An explicit eight-class intent classifier filters out greetings, filler speech, and general chatter before action extraction runs, keeping task lists clean and practical.

4. **Mandatory Human Verification with Traceability:** Nothing is pushed blindly into the tracker. Every candidate task is linked to its verbatim transcript line and extraction reason so users retain full oversight.

5. **Cross-Meeting Organizational Memory:** The platform stores meetings, tasks, and decisions in a unified relational database, automatically surfacing recurring blockers, decision history, side-by-side meeting diffs, and next-meeting agendas.

6. **Real-Time Meeting Cost and Workload Visibility:** Live WebSocket coaching tracks speaking equity and estimated salary burn-rate during calls, while the workload balancer flags engineers exceeding their sprint capacity and supports one-click task reassignment.

7. **Local-First Privacy and Zero Mandatory API Cost:** All core NLP processing and SQLite storage run locally on the user's machine with an optional PII redaction shield, eliminating mandatory cloud token fees and external data leakage.

8. **Simple Exports and Team Alerts:** Verified briefs export cleanly to Markdown, open deadlines export to iCalendar (.ics) files, analytics export to CSV and JSON, and SSRF-guarded webhooks deliver updates to Slack, Discord, or Microsoft Teams.

# CHAPTER 2: LITERATURE REVIEW

Research in automated meeting understanding has progressed steadily over the past two decades, moving from early multimodal corpus construction and statistical extractive summarization to neural dialogue models, temporal normalization libraries, interactive meeting analytics dashboards, and human-in-the-loop multi-agent systems. The following review summarizes eighteen foundational research papers spanning speech corpora, dialogue summarization, action item and decision extraction, temporal grounding, conversational coaching, and multi-agent architectures.

### 1. The AMI Meeting Corpus: A Pre-Announcement

This work introduces a multimodal dataset containing roughly 100 hours of synchronized multi-channel audio, video recordings, slide projections, and detailed linguistic annotations gathered from realistic four-person product design meetings. The corpus labels dialogue acts, speaker turns, topic boundaries, attendee roles, and both extractive and abstractive summaries under a common scenario framework. A central finding of the study is that spoken meeting dialogue differs sharply from structured written documents because it contains frequent interruptions, disfluencies, overlapping speech, and key agreements spread across multiple conversational turns.

### 2. Extractive Summarization of Meeting Recordings

This paper evaluates statistical and feature-based extractive summarization techniques, including Maximal Marginal Relevance, Latent Semantic Analysis, and supervised lexical-prosodic classifiers, over multi-party meeting transcripts from standard corpora. Both manual reference transcripts and noisy automatic speech recognition outputs are benchmarked using ROUGE and human readability assessments. Experimental results demonstrate that simple term-frequency weighting performs poorly on spoken conversations because repetitive greetings and filler scaffolding skew word importance, whereas incorporating structural turn features and redundancy reduction improves summary coherence.

### 3. Detecting Action Items in Multi-Party Meetings: Annotation and Initial Experiments

This study establishes a structured framework for identifying actionable commitments in multi-party group meetings rather than treating follow-up tasks as flat sentence labels. Each action item is decomposed into four distinct sub-components: task description, responsible owner, expected timeframe, and explicit group agreement. Hierarchical classification experiments and inter-annotator agreement studies confirm that modeling these four sub-roles separately yields higher extraction reliability and clearer error diagnosis than monolithic binary utterance classification.

### 4. Automatic Decision Detection in Meeting Speech

This research investigates automatic identification of decision-making segments within multi-party spoken meeting transcripts using lexical, prosodic, and structural dialogue features. Corpus analysis reveals that actual organizational decisions represent fewer than two percent of all spoken utterances yet carry the highest long-term importance for project continuity. Experimental results show that combining lexical cues, speaker role patterns, and surrounding conversational context improves precision while exposing extreme class imbalance and subtle implicit consensus as persistent challenges.

### 5. The Science and Fiction of Meetings

This empirical organizational study examines how meeting design, agenda preparation, participation balance, and post-meeting accountability influence team effectiveness and workplace morale across diverse enterprises. Survey findings and longitudinal field observations show that poorly structured meetings lacking clear agendas, recorded decisions, or structured follow-up consume substantial payroll hours and drive employee fatigue. Conversely, disciplined preparation, active facilitation, and concise post-meeting accountability tracking significantly raise perceived meeting productivity.

### 6. ClusterRank: A Graph Based Method for Meeting Summarization

This paper proposes an unsupervised graph-based summarization method tailored specifically for noisy spoken meeting transcripts where individual sentences are fragmented. The algorithm groups semantically related adjacent utterances into topical clusters, constructs a weighted similarity graph using cosine overlap, and ranks node centrality to select representative utterances. Evaluations on both manual and automatic speech recognition outputs demonstrate that lexical similarity clustering outperforms standard TextRank while staying resilient to transcription noise and avoiding heavy supervised training.

### 7. HeidelTime: High Quality Rule-Based Extraction and Normalization of Temporal Expressions

This study presents a multilingual, rule-based temporal tagging architecture designed to detect and normalize calendar dates, times, intervals, and durations across news, narrative, and colloquial text. By combining carefully authored regular expression grammars with document-creation-time anchoring, the framework converts informal relative expressions into standardized ISO-compliant calendar representations. Benchmark evaluations confirm high precision, fast deterministic runtime, and straightforward domain extensibility compared with opaque black-box sequence models.

### 8. SUTime: A Library for Recognizing and Normalizing Time Expressions

This work introduces a deterministic, rule-based temporal recognition and normalization library capable of extracting explicit dates, relative offsets, weekday references, and recurring durations before grounding them against an explicit reference timestamp. Implemented as a modular cascade of token-level patterns, the system maps colloquial phrases into canonical calendar dates with predictable behavior. Evaluations on TempEval benchmarks demonstrate competitive F1 scores, millisecond-level latency, and complete rule-level transparency.

### 9. A Hierarchical Network for Abstractive Meeting Summarization with Cross-Domain Pretraining

This paper addresses long-transcript truncation and speaker-context loss in neural meeting summarization by designing a hierarchical encoder architecture that jointly models word-level sequences and turn-level speaker interactions. To overcome the limited size of annotated meeting datasets, the authors incorporate cross-domain pretraining on large news summarization corpora before fine-tuning on multi-party transcripts. Experiments on standard benchmarks yield notable ROUGE gains over flat sequence-to-sequence models while illustrating the substantial GPU memory and inference latency overhead of hierarchical transformers.

### 10. pyannote.audio: Neural Building Blocks for Speaker Diarization

This study introduces an open-source modular neural toolkit for speaker diarization built around trainable voice activity detection, speaker change detection, overlapped speech identification, and deep speaker embedding extraction. Rather than relying on rigid hand-tuned acoustic thresholds, each pipeline stage can be optimized end to end for multi-speaker conversational audio. Evaluations across diverse meeting and broadcast benchmarks report substantial diarization error rate reductions, emphasizing that accurate speaker attribution is essential before downstream task or summary extraction.

### 11. QMSum: A New Benchmark for Query-based Multi-domain Meeting Summarization

This work presents a large multi-domain benchmark covering product design, academic research, and public committee meetings where models must answer targeted natural-language queries rather than generating a single generic recap. The dataset pairs lengthy multi-speaker transcripts with human-written queries and relevant span annotations through a two-stage locate-then-summarize protocol. Empirical benchmarks show that long-input neural models struggle to pinpoint specific operational spans accurately and confirm that real participants frequently ask focused questions about blockers, owners, and past decisions.

### 12. MeetingCoach: An Intelligent Dashboard for Supporting Effective and Inclusive Meetings

This human-computer interaction study designs and evaluates an interactive post-meeting analytics dashboard visualizing speaker turn distribution, participation equity, sentiment patterns, and conversational engagement signals. Controlled remote-team evaluations measure how visual feedback influences participant reflection and facilitator awareness over recurring sessions. User trials show that surfacing concise talk-time equity indicators increases recognition of speaking dominance and quieter contributors without creating disruptive notifications during live discussions.

### 13. Putting Humans in the Natural Language Processing Loop: A Survey

This survey reviews techniques for integrating human feedback, verification, and interactive editing directly into natural language processing workflows across data annotation, model training, and end-user deployment. Synthesizing interdisciplinary findings across model interpretability and interface design, the paper identifies transparency, low cognitive effort, and reversible edits as decisive adoption factors. The review concludes that exposing prediction rationale alongside lightweight inline controls substantially raises user trust and stops extraction errors from propagating into downstream records.

### 14. A Survey of Human-in-the-Loop for Machine Learning

This comprehensive survey categorizes human-in-the-loop methodologies across data preparation, active learning, iterative model refinement, and interactive deployment governance in applied machine learning systems. Comparing purely automated pipelines against collaborative human-machine workflows across high-stakes domains, the study examines trade-offs in accuracy, latency, and human review overhead. The review highlights that pairing rapid automated candidate extraction with structured human sign-off delivers higher operational dependability than unsupervised black-box automation.

### 15. Abstractive Meeting Summarization: A Survey

This survey provides an extensive overview of neural and transformer-based meeting summarization architectures, benchmark datasets, domain adaptation strategies, and automatic versus human evaluation metrics. It categorizes recent methods including hierarchical encoders, dialogue-graph fusion, sliding-window chunking, and large language model prompting. The analysis identifies four persistent open problems in purely neural pipelines: factual hallucinations, speaker misattribution across long multi-party conversations, high computational inference cost, and lack of continuity across recurring meeting series.

### 16. Meeting Action Item Detection with Regularized Context Modeling

This paper studies automatic action-item detection in realistic multi-party conversations using regularized contextual representation modeling evaluated on both Chinese and English meeting benchmarks. By combining turn-level contextual encodings with regularization constraints that stabilize sparse training signals, the model distinguishes genuine task commitments from casual commentary. Empirical evaluations show clear precision and F1 improvements over isolated utterance classifiers while confirming that separating hypothetical brainstorming from firm commitments remains difficult.

### 17. MeetingBank: A Benchmark Dataset for Meeting Summarization

This study introduces a large-scale real-world benchmark constructed from thousands of lengthy city-council meeting transcripts paired with official structured minutes and video metadata. Unlike short scripted corpora, these sessions span extended multi-hour deliberations with formal motions, agenda sections, and dense procedural detail. Evaluation across modern neural models confirms that realistic meetings routinely exceed standard context windows and shows that aligning summaries with explicit agenda structure lowers factual omissions compared with unstructured prose recaps.

### 18. AutoGen: Enabling Next-Gen LLM Applications via Multi-Agent Conversation

This work presents a modular multi-agent orchestration framework in which complex workflows are decomposed across specialized, conversable agents with clear role boundaries, tool execution hooks, and optional human-proxy oversight. Rather than routing every reasoning step through a single monolithic prompt, tasks flow across coordinated agents that validate and refine intermediate results. Case studies across software engineering, decision support, and analytical benchmarks demonstrate that multi-agent decomposition improves modularity, debugging transparency, and overall reliability.


**Table 2.1: Comparative Summary of Existing Meeting Assistants and SmartMeet AI**

| Evaluation Criteria | Otter.ai / Fireflies | Fathom / tl;dv | Fellow.app | SmartMeet AI (Proposed) |
| --- | --- | --- | --- | --- |
| Core Architecture | Cloud ASR + Cloud LLM | Cloud Video + Cloud LLM | Manual Templates + LLM | Local Multi-Agent Engine + Optional Hybrid LLM |
| Noise & Intent Filtering | Basic post-summary cleanup | Prompt-dependent filtering | Manual user entry | Priority-ordered 8-class intent classifier |
| Owner & ISO Deadline | Weak assigner separation; static dates | Partial speaker tagging; static dates | Manual owner & date entry | 5-rule owner cascade + anchored ISO-8601 dates |
| Human Review & Traceability | Auto-published summaries | Clip links, opaque AI rationale | Manual review | Mandatory split-screen HITL portal + rule trace |
| Execution & Memory | Export-only; isolated calls | CRM sync; isolated calls | Action lists; limited recall | 4-col Kanban, Knowledge Graph, Diffs & Copilot |
| Privacy & Operating Cost | Cloud storage; paid per seat | Cloud storage; paid tiers | Cloud SaaS; paid per seat | Local SQLite, PII Shield & zero mandatory API fee |

## Summary

Overall, the reviewed literature confirms that while speech transcription, speaker diarization, and generic summarization have advanced considerably over the last two decades, a clear operational divide persists between generating static post-meeting notes and achieving dependable execution follow-through. Earlier studies establish that spoken workplace dialogue is noisy, imbalanced toward casual discussion, and heavily dependent on explicit separation of task descriptions, assignees, deadlines, and formal decisions. At the same time, recent neural and transformer surveys report recurring limitations in purely cloud-based pipelines, including factual hallucinations, speaker misattribution, high inference cost, and poor cross-meeting memory. Meanwhile, empirical studies on meeting science, visual equity coaching, deterministic temporal grounding, human-in-the-loop oversight, and multi-agent decomposition point toward transparent, modular, and verifiable systems as the most practical path forward, as compared across representative tools in Table 2.1.

# CHAPTER 3: SYSTEM REQUIREMENTS SPECIFICATION

The System Requirements Specification (SRS) defines the complete functional behavior, operational constraints, hardware environment, and data structures required for SmartMeet AI. It serves as a clear engineering blueprint connecting user pain points identified during requirements gathering to the concrete software components built across the frontend, backend, database, and Chrome extension layers.

## 3.1 Software Requirement Specification

A Software Requirement Specification establishes an unambiguous agreement on what the system must accomplish and how it should behave under normal and edge-case workloads. For SmartMeet AI, the software stack is intentionally built on open-source, cross-platform technologies that run cleanly on standard developer laptops without requiring paid cloud subscriptions or dedicated GPU hardware.

The backend service requires Python 3.10 or higher (developed and verified on Python 3.11) running FastAPI, Uvicorn, Pydantic v2, and Python's built-in SQLite 3 driver. Optional outbound webhook notifications and optional hybrid LLM adapters use standard HTTP client libraries (httpx). The frontend single-page application requires Node.js 18 or higher with npm, React 18, TypeScript 5, and Vite 5 for development and production bundling. Live Google Meet caption capture requires Google Chrome (or any Chromium-based browser supporting Extension Manifest V3) and Web Speech API support for browser microphone dictation.

## 3.2 Hardware Requirement Specifications

For smooth local development, live caption streaming, and multi-agent pipeline execution, the following hardware configuration is recommended:

1. **Processor:** Dual-Core 2.0 GHz minimum; Quad-Core Intel Core i5/i7, AMD Ryzen 5/7, or Apple Silicon recommended for concurrent browser video calls and local server execution.

2. **Random Access Memory (RAM):** Minimum 4 GB RAM; 8 GB to 16 GB RAM recommended when running Google Meet alongside the local React and FastAPI development servers.

3. **Storage:** Minimum 500 MB free disk space for source code, Python virtual environment, Node modules, and SQLite database; 2 GB SSD recommended.

4. **Input Devices:** Standard keyboard, mouse, and a working built-in or external microphone for browser Web Speech live dictation.

5. **Output Device:** Standard HD display (1280 x 720 minimum; 1920 x 1080 recommended) to comfortably view split-screen transcript traceability and four-column Kanban boards.

6. **Network Interface:** Local loopback connectivity for fully offline operation, plus broadband internet access only when joining live Google Meet calls or sending optional webhooks.

## 3.3 Functional Requirements

The functional requirements of SmartMeet AI cover every stage from capturing a live discussion to verifying commitments, tracking completion, and querying organizational memory.

**Multi-Modal Meeting Capture:** The system must accept meeting conversations through four channels: live caption ingestion from Google Meet via the Manifest V3 Chrome extension, live microphone transcription with speaker switching in the browser Speaker Studio, drag-and-drop upload of .vtt, .srt, .txt, and .md transcript files, and built-in realistic sprint scenarios. Users must also be able to attach private shorthand host notes that merge into the meeting summary.

**Local Privacy Redaction Shield:** The system must offer an optional local PII redaction guard that scans raw transcripts and shorthand notes before pipeline execution, masking email addresses, phone numbers, credit card numbers, social security identifiers, and API keys while reporting a redaction count breakdown.

**Speech Normalization and Talk-Time Analytics:** The backend must strip WebVTT and SRT timestamp markup, remove filler stutters, deduplicate incremental live-caption fragments, extract open questions, estimate session duration, and calculate per-speaker speaking share percentages.

**Eight-Class Intent Classification and Extraction:** The NLP engine must classify every cleaned utterance into one of eight prioritized intents (Decision, Completed Work, Risk or Blocker, Question, Action Item, Follow-Up, Status Update, or General) while discarding greetings and meta-chatter from task extraction.

**Owner Disambiguation, Deadline Normalization and Enrichment:** For every actionable utterance, the system must extract a concise verb-object task title, separate the assigner from the actual task owner through a five-rule cascade, resolve relative temporal phrases into ISO-8601 calendar dates anchored to the meeting date, estimate effort hours, generate checklists of subtasks, infer task dependencies, and merge near-duplicate items.

**Human-in-the-Loop Verification Portal:** Before any extracted task or decision is written to the active execution board, the system must display draft results in a split-screen verification interface. Reviewers must be able to click any task to highlight its exact source sentence in the transcript, read the extraction reasoning, edit titles, owners, deadlines, priorities, or hours inline, reject false positives, add missing tasks, and explicitly commit verified records to SQLite.

**Interactive Execution Board and Timeline:** Approved tasks must populate a four-column drag-and-drop Kanban board (Pending, In Progress, Blocked, Completed) with live status updates, persisted checklist subtasks, search and filter controls, a date-bucketed Timeline view (Overdue, Due Today, Tomorrow, This Week, Later), and an immutable audit trail recording every field change.

**Cross-Meeting Memory, Knowledge Graph and Diffs:** The system must compare new meetings against archived sessions using token similarity, highlight reusable decisions with one-click reuse tracking, detect blockers recurring across multiple sprints, render an interactive SVG Knowledge Graph linking meetings, people, tasks, decisions, and risks, support side-by-side comparison of any two meetings, and synthesize Pre-Meeting Briefs and Next Sync Agendas.

**Analytics, Workload Rebalancing, Reminders and AI Copilot:** The platform must render SVG productivity charts, per-member accountability scorecards, meeting cost and ROI indicators, an automated reminder scheduler, SSRF-guarded Slack/Discord/Teams webhook dispatch, universal semantic search (Cmd+K), and a database-grounded AI Execution Copilot (Cmd+J) that can execute one-click workload rebalancing when a team member exceeds the 16-hour sprint limit.

## 3.4 Non-Functional Requirements

Beyond core features, SmartMeet AI must meet clear operational and quality benchmarks to be practical in day-to-day engineering teams.

**Performance and Low Latency:** The complete multi-agent NLP pipeline must process a standard 30-to-60-line meeting transcript in under 500 milliseconds on a standard laptop CPU, and local SQLite CRUD operations must complete in under 10 milliseconds. The production frontend bundle should stay lightweight (under 100 KB gzipped) for fast initial page loads.

**Data Locality and Privacy:** All core transcription parsing, intent routing, task extraction, and database storage must operate locally by default with zero mandatory transmission of meeting text to external servers. External LLM enhancement and webhook notifications must remain strictly opt-in.

**Explainability and Auditability:** Every extracted action item must carry its verbatim quote, extraction reasoning trace, and confidence score, and every Meeting Health Score must show its itemized point factors so users never face black-box outputs.

**Reliability and Schema Safety:** The SQLite database initialization layer must automatically create tables and safely append missing columns during upgrades without overwriting or corrupting existing meeting records.

**Security:** All database queries must use parameterized SQL statements to prevent SQL injection. Request payloads must be strictly validated with Pydantic v2 schemas, and outbound webhook URLs must pass SSRF validation blocking loopback, link-local, and private network ranges.

**Usability and Visual Ergonomics:** The user interface must guide users smoothly across all five workflow stages within one or two clicks, support both Warm Parchment Light and Obsidian Dark themes, display live backend connectivity, and provide non-blocking toast confirmations for all mutations.

## 3.5 Data Requirements

Data requirements define the structured records stored, updated, and queried across SmartMeet AI to maintain continuity from one meeting to the next.

**Meeting Records:** Each archived meeting stores a unique identifier, title, creation timestamp, cleaned transcript, private host shorthand notes, speaker list, per-speaker talk-time statistics JSON, executive summary, extracted decisions, risks, completed work, open questions, health score and itemized breakdown, sentiment label and score, estimated salary cost, ROI score, CHBAE verdict, PII redaction count, and engine label.

**Task and Execution Records:** Each verified task stores its parent meeting identifier, title, owner, assigner, normalized ISO deadline, priority level, workflow status, estimated effort hours, dependency reference, confidence score, verbatim source quote, extraction reasoning trace, persisted JSON subtasks list, cross-meeting warning note, and an immutable JSON audit log of status and owner edits.

**Decision Lifecycle Records:** Each tracked decision stores its text, originating meeting identifier and title, lifecycle status (Proposed, Approved, Implemented, Verified, or Changed), reuse counter, and timestamps so decision stability can be computed longitudinally.

**Reminder Records:** Queued follow-up reminders store the linked task identifier, recipient name, delivery channel (Slack, Email, or Combined), message body, scheduled timestamp, delivery status, and actual dispatch timestamp.

**Webhook Configuration and Delivery Logs:** External alert integrations store the target provider (Slack, Discord, or Microsoft Teams), validated HTTPS webhook URL, subscribed event list, active toggle, and a delivery log recording HTTP status codes and payloads for troubleshooting.

**Knowledge Graph and Accountability Analytics Data:** Derived cross-meeting views dynamically aggregate nodes (meetings, participants, tasks, decisions, and risks) and directed edges (owned by, blocked by, decided in) alongside per-engineer open effort hours, completion ratios, and cumulative meeting cost metrics.

**Data Privacy, Validation and Backup Handling:** All user inputs pass through Pydantic v2 schema validation before reaching SQLite, and optional PII redaction masks personal emails, phone digits, and credentials prior to storage. Because the workspace resides in a single self-contained SQLite file (smartmeet.db), routine filesystem backups preserve complete meeting history without external database administration.

**Portable Export Data Formats:** To prevent vendor lock-in, meeting briefs export as clean UTF-8 Markdown (.md), open task deadlines export as RFC 5545 iCalendar (.ics) events, and full workspace analytics export as comma-separated values (CSV) and structured JSON documents.

## 3.6 Feasibility Study and Target User Personas

Before committing to full-stack implementation, the engineering viability and target end-user workflows of SmartMeet AI were evaluated across three feasibility dimensions and three primary team personas.

**Technical Feasibility:** All core subsystems rely on stable, open-source technologies: Python 3.11, FastAPI, Pydantic v2, SQLite 3, React 18, TypeScript 5, Vite 5, and Chrome Extension Manifest V3. Because deterministic rule-based NLP and token-similarity scoring execute efficiently on standard laptop CPUs, the system avoids GPU provisioning and third-party API instability.

**Economic Feasibility:** Operating cost in the default local-first configuration is zero dollars per seat. Teams incur no recurring LLM token charges, no hosted vector database fees, and no mandatory cloud SaaS licenses, while retaining optional compatibility with free-tier Vercel/Render hosting or local Ollama models.

**Operational Feasibility:** Zero-configuration SQLite auto-migration, seeded four-meeting sprint data, three one-click simulation scenarios, and a guided five-stage workflow bar allow engineering teams and evaluators to run end-to-end meetings within minutes.

**Target User Personas:** SmartMeet AI serves three primary workplace roles: Engineering Managers and Tech Leads (who audit sprint commitments, balance team effort against the 16-hour workload threshold, and inspect recurring blockers), Product Managers (who monitor decision lifecycle stability, Delta Briefings, and Markdown/Slack executive recaps), and Software Engineers (who track Kanban cards, check off persisted subtasks, export .ics calendar reminders, and inspect verbatim source quotes without re-watching recordings).

## 3.7 System Constraints, Assumptions and External Dependencies

Clear operational boundaries ensure predictable behavior across local developer laptops, academic evaluation labs, and small-team server deployments.

**Browser and Extension Environment:** Live Google Meet caption scraping requires a Chromium-based browser (Chrome or Edge) with Extension Manifest V3 enabled and native Google Meet Live Captions (CC) turned on by the host. Browser microphone dictation inside Speaker Studio depends on Chromium's Web Speech API and an active system microphone permission.

**Local Persistence and Concurrency Scope:** SQLite 3 operates in single-file embedded mode inside backend/smartmeet.db, offering sub-5 ms local latency and zero administration for individual leads and small-to-medium software teams. For high-concurrency multi-department enterprise deployments with hundreds of simultaneous writers, the schema is written in standard SQL so it can migrate cleanly to PostgreSQL.

**Optional External Services Boundary:** Core multi-agent extraction, human approval, Kanban tracking, Knowledge Graph rendering, and Copilot rebalancing function 100 percent offline. Outbound HTTPS access is required solely when users explicitly opt into external webhook delivery (Slack, Discord, Microsoft Teams) or optional cloud LLM narrative polishing (Gemini or OpenAI).

**Open Export and Interoperability Standards:** Generated Markdown briefs conform to clean UTF-8 GitHub-flavored Markdown, calendar exports strictly follow RFC 5545 iCalendar formatting for universal import into Google Calendar and Outlook, and CSV/JSON analytics dumps adhere to RFC 4180 and standard UTF-8 JSON encoding.

**CORS, Localhost Binding and WebSocket Lifecycle:** In standard local operation, FastAPI binds to 127.0.0.1:8000 with explicit Cross-Origin Resource Sharing (CORS) rules permitting the Vite frontend (localhost:3000) and unpacked Chrome extension origins. Active live-coaching sessions maintain a stateful WebSocket connection on /ws/live-meeting that cleans up memory buffers automatically when a session ends or the browser tab closes.

**Zero-Dependency Visualization and Maintainability Constraint:** To guarantee fast page loads and avoid heavy third-party charting regressions, all productivity visualizations (Task Status Donut, Health Trend bars, Owner Capacity meters, and interactive Knowledge Graph) are rendered natively in lightweight SVG within the React TypeScript bundle.

# CHAPTER 4: SYSTEM ANALYSIS

## 4.1 Problem Identification

In most software engineering teams, startups, and academic project groups, synchronous meetings generate far more verbal commitments than the team actually tracks to completion. A typical 45-minute sprint review may contain a dozen action items, four architectural decisions, and three urgent infrastructure risks. Yet once the call ends, those insights are usually scattered across hasty handwritten notes, partial chat messages, or an unedited transcript that nobody has time to re-read.

This breakdown creates what can be described as the Meeting-to-Execution Gap. While 100 percent of issues and commitments are discussed live, only a fraction are captured clearly with an explicit owner and calendar date, and an even smaller fraction are verified as completed before the next review cycle. Formally, if a meeting yields a set of verbally agreed commitments, execution conversion efficiency drops sharply whenever manual transcription, manual task entry, and manual cross-checking are required between calls.

Even teams that adopt commercial AI notetakers encounter friction. Automated summaries frequently mix casual remarks with real work items, misattribute delegated tasks to the speaker who issued the request, leave relative dates ungrounded, and fail to link today's blockers with unresolved blockers from two weeks ago. Moreover, organizations working on proprietary source code or confidential client deliverables hesitate to upload raw internal calls to external cloud APIs.

Therefore, the core engineering problem addressed by this project is the lack of an explainable, privacy-preserving, end-to-end system that captures live or recorded meeting dialogue, accurately separates decisions, blockers, and owned tasks, enforces human verification before commitment, and tracks execution across multiple meetings in a unified workspace.

## 4.1.1 Challenges

1. **Filtering Conversational Noise and Greetings:** Real spoken transcripts begin and end with greetings, audio checks, and casual filler phrases. Naive task extractors frequently misclassify phrases such as 'Let's get started' or 'Can everyone hear me' as actionable tasks, quickly eroding user trust.

2. **Separating the Assigner from the Actual Owner:** In natural dialogue, a lead often delegates work to a teammate ('Priya, can you verify the failover script?'). Identifying who owns the task rather than simply tagging the current speaker requires careful syntactic disambiguation against the participant roster.

3. **Grounding Relative Temporal Expressions:** Participants almost never speak in ISO date formats; they say 'by tomorrow', 'before Friday', or 'end of week'. Converting these phrases reliably into concrete calendar dates anchored to the meeting date while avoiding false date matches is non-trivial.

4. **Preserving Numeric Metrics During Sentence Splitting:** Technical discussions include numbers such as '99.5% accuracy' or 'v3.2 release'. Naive period-based sentence splitters break decimal numbers in half and corrupt extracted summaries and tasks.

5. **Preventing Cross-Meeting Decision Amnesia:** Without persistent relational memory across calls, teams repeatedly debate already settled decisions or miss the fact that the same database or deployment risk has stalled work for three consecutive sprints.

6. **Handling Brittle Browser Caption DOM Changes:** Google Meet updates its frontend CSS classes periodically, making single-selector DOM scraping fragile. A dependable Chrome extension must combine resilient attribute selectors, MutationObservers, and prefix deduplication.

7. **Preventing Over-Automation and Hallucinations:** Directly injecting AI-generated tasks into a team's Kanban board without review frustrates engineers whenever an extraction is slightly inaccurate. Balancing automated extraction with fast human approval is essential.

8. **Detecting Hidden Team Overload:** When task lists grow across multiple meetings, managers often fail to notice that one senior engineer has accumulated 24 hours of open work while another teammate has spare capacity.

9. **Protecting Sensitive Data and Outbound Security:** Meeting transcripts can accidentally include personal emails, phone numbers, or API secrets. Similarly, supporting external Slack or Discord webhooks introduces Server-Side Request Forgery (SSRF) risks if target URLs are not strictly validated.

10. **Maintaining Zero-Cost Local Speed:** Achieving sub-second end-to-end analysis without paid cloud LLM tokens or GPU acceleration requires careful algorithmic efficiency across all NLP, similarity, and graph modules.

## 4.2 Objectives

SmartMeet AI is engineered to bridge the gap between meeting conversations and dependable project execution. The core objectives of this project are outlined below:

1. **Multi-Modal Capture and On-Device Privacy Protection:** Ingest meetings through live Google Meet captions (Chrome Manifest V3 extension), browser microphone dictation, subtitle/text file uploads (.vtt, .srt, .txt, .md), and private host shorthand notes while optionally redacting sensitive emails, phone numbers, card numbers, and API credentials locally before processing.

2. **Noise-Free Intent Filtering, Owner Disambiguation and ISO Deadlines:** Build a deterministic multi-agent NLP pipeline featuring an eight-class intent classifier to discard casual chatter, a five-rule owner cascade separating assigners from assignees, and an anchored calendar normalizer converting relative phrases into exact ISO-8601 deadlines.

3. **Mandatory Human-in-the-Loop Governance and Kanban Execution:** Enforce a split-screen verification portal linking every candidate task to its verbatim source sentence and extraction rule trace prior to SQLite persistence, then track approved deliverables through a four-column drag-and-drop Kanban board, timeline view, persisted subtasks, and immutable audit trail.

4. **Cross-Meeting Organizational Memory, Analytics and Automated Alerts:** Maintain longitudinal decision lifecycles, semantic recall matches, recurring blocker timelines, an interactive SVG Knowledge Graph, explainable Meeting Health and ROI metrics, a SQLite-grounded AI Execution Copilot (Cmd+J) with one-click workload rebalancing, portable exports (.md, .ics, CSV/JSON), and SSRF-safe team webhooks.

## 4.3 Methodology

SmartMeet AI follows a structured operational methodology that transforms raw, unstructured meeting speech into verified execution records and longitudinal organizational memory. Rather than relying on one opaque prompt to handle every task at once, the workflow breaks meeting intelligence into clear, testable stages with explicit human review in the middle. Each stage is described below and illustrated in Fig 4.1.

![Fig 4.1 Methodology of SmartMeet AI](report_diagrams/fig4_1_methodology.png)

*Fig 4.1 Methodology of SmartMeet AI*

From Fig 4.1, it can be seen that SmartMeet AI enforces a clean separation between raw capture, deterministic multi-agent processing, mandatory human verification, and ongoing execution tracking. This structured pipeline prevents noisy tasks from polluting project boards while ensuring that every meeting strengthens long-term organizational memory.

### 1. Multi-Modal Capture and Privacy Guard

The workflow begins when meeting dialogue enters the platform through one of four supported inputs: live Google Meet captions streamed via the Chrome Manifest V3 extension, live microphone dictation recorded through the React Speaker Studio, uploaded .vtt/.srt/.txt/.md files, or curated demonstration transcripts. Attendees may optionally enter brief private shorthand bullets highlighting key takeaways. Before any NLP processing starts, the PrivacyGuard module scans both the transcript and host notes when PII protection is enabled, replacing emails, phone numbers, credit cards, and API secrets with safe placeholders and recording the redaction counts.

### 2. Speech Normalization and Eight-Class Intent Routing

Next, SpeechAgent cleans the raw text by stripping subtitle timestamps, collapsing duplicate streaming caption lines, removing filler words ('um', 'uh'), separating nested speaker labels, and calculating each participant's talk-time percentage. Sentences are then split carefully so decimal metrics remain intact. Every clause passes through IntentClassifier, which immediately discards greetings and meta-chatter and routes substantive statements into one of eight prioritized classes: Decision, Completed Work, Risk or Blocker, Question, Action Item, Follow-Up, Status Update, or General.

### 3. Multi-Agent Extraction, Enrichment and Evaluation

Classified utterances fan out across specialized agents orchestrated by MultiAgentOrchestrator. SummaryAgent synthesizes an executive summary fused with host notes alongside clean lists of decisions, risks, completed work, and open questions. Simultaneously, ActionAgent parses actionable clauses into concise verb-object tasks. Each candidate task then passes sequentially through OwnerAgent (five-rule assigner-versus-owner cascade), DeadlineAgent (anchored ISO calendar date resolution), PriorityAgent (urgency scoring, effort hour estimation, subtasks, and dependency inference), and ValidationAgent (completeness checks and token-overlap deduplication). CrossMeetingAgent reconciles drafts against archived SQLite meetings, and MeetingIntelligenceAgent computes the explainable Health Score, sentiment polarity, financial burn-rate, and CHBAE ROI verdict.

### 4. Human-in-the-Loop Verification and SQLite Commit

All extracted results are returned as unapproved drafts to the Human Approval Portal. Nothing is saved to the active task board automatically. Reviewers inspect the meeting summary, speaker equity bars, and candidate tasks in a split-screen layout where clicking any task highlights its exact verbatim sentence in the transcript and reveals the rule trace. Reviewers can modify owners, dates, priorities, or effort hours inline, delete noisy suggestions, or add missed items. Clicking Approve sends verified records to POST /api/tasks/approve, committing the meeting, tasks, decisions, and initial audit logs into the auto-migrating SQLite database.

### 5. Closed-Loop Execution, Memory Graph and Copilot Analytics

Once persisted, verified tasks appear immediately on the drag-and-drop Kanban board and date-bucketed Timeline where team members check off subtasks and transition statuses while every edit is appended to the audit log. Simultaneously, the Cross-Meeting Memory Hub updates its relational Knowledge Graph, Decision Lifecycle registry, recurring blocker tracker, and auto-drafted Next Sync Agenda. In the Analytics panel and AI Execution Copilot (Cmd+J), leads inspect health trends, accountability scorecards, and capacity alerts, triggering one-click workload rebalancing, reminders, calendar exports, or SSRF-guarded Slack and Discord alerts whenever intervention is needed.

### 6. Closed-Loop Sprint Continuity Across Recurring Calls

Rather than terminating once a single meeting recap is archived, the workflow operates as a continuous sprint feedback loop. Open blockers, unverified decisions, and overloaded effort totals recorded during execution automatically seed the Pre-Meeting Brief and semantic recall context when the team reconvenes for the next sprint sync. Keeping every stage inside one local SQLite workspace ensures that verbal commitments never stall between disconnected notes, spreadsheets, and chat channels.

![Fig 4.1 Methodology of SmartMeet AI](report_diagrams/fig4_1_methodology.png)

*Fig 4.1 Methodology of SmartMeet AI*

From Fig 4.1, it can be seen that SmartMeet AI enforces a clean separation between raw capture, deterministic multi-agent processing, mandatory human verification, and ongoing execution tracking. This structured pipeline prevents noisy tasks from polluting project boards while ensuring that every meeting strengthens long-term organizational memory.

### 4.3.1 End-to-End Operational Walkthrough of the Processing Pipeline

To understand how these stages cooperate during an actual engineering call, consider a 30-minute sprint synchronization meeting attended by four engineers over Google Meet. Once the facilitator turns on live captions and starts the Chrome extension, deduplicated speaker turns stream continuously into POST /api/live-captions while the WebSocket Live Coach computes elapsed payroll burn-rate and flags if any single speaker dominates more than 55 percent of total words.

When the call concludes, the user attaches two short private host notes and clicks Analyze Meeting. If the Privacy Shield toggle is enabled, PrivacyGuard immediately scans the transcript and replaces accidental emails, phone numbers, or API secrets with safe tokens before downstream agents see the text. SpeechAgent strips markup and stutters, splits clauses without breaking decimal percentages (such as 96.5%), and builds the participant talk-time profile.

IntentClassifier then removes greetings and casual filler remarks while routing true decisions, completed milestones, risks, and action directives cleanly to SummaryAgent and ActionAgent. OwnerAgent resolves delegated responsibilities against the active speaker list, DeadlineAgent converts phrases like 'by tomorrow' or 'by Friday' into canonical ISO calendar dates anchored to the meeting timestamp, PriorityAgent assigns effort hours and subtasks, and ValidationAgent merges duplicate commitments.

Finally, CrossMeetingAgent compares the session against archived SQLite records to flag recurring infrastructure blockers and link related decisions, while MeetingIntelligenceAgent computes the itemized Health Score and CHBAE efficiency verdict. All drafts open inside the split-screen Human Approval Portal where the lead audits highlighted verbatim quotes and clicks Approve, immediately updating the Kanban board, Knowledge Graph, Accountability Scorecards, and optional Slack or Discord webhooks.

### 4.3.2 Operational Risk Analysis and Edge-Case Mitigation Strategy

Designing a dependable meeting intelligence platform requires anticipating real-world edge cases that regularly break fragile prototypes. Five operational risks were analyzed early in Phase II and addressed directly inside the pipeline architecture.

First, live browser captions arrive incrementally word by word as participants speak, and Google Meet occasionally revises its DOM class names. To prevent duplicated or truncated turns, content.js queries a multi-selector fallback list and deduplicates lines locally through a Set-backed buffer before forwarding clean speaker utterances to FastAPI.

Second, engineering transcripts contain dense technical figures such as '96.5% accuracy', 'v4.0 release', or 'HTTP 400' alongside pluralized blocker phrasing ('timeouts', 'memory spikes'). Naive period splitting corrupts decimal percentages and misses plural risk keywords. SpeechAgent protects numeric decimals during clause segmentation, while IntentClassifier incorporates pluralized regex patterns verified through automated regression tests.

Third, participants frequently restate the same action commitment twice in different words during a single call. ValidationAgent computes normalized token overlap across all extracted candidate tasks and merges near-duplicates automatically while retaining the highest-confidence deadline and owner attributes.

Fourth, automated workload rebalancing must avoid reassigning tasks that are already actively In Progress or blocked on specialized dependencies. CopilotAgent restricts automated moves to Pending tasks held by engineers above the 16-hour threshold and appends a timestamped audit entry to audit_log_json so every reassignment remains reversible and transparent.

Fifth, optional external integrations (such as hybrid LLM adapters or team webhooks) can fail due to expired keys, network outages, or malicious URLs. LLMEnhancerAgent falls back immediately to the deterministic summary on any external timeout without losing data, and WebhookDispatcher blocks cloud-metadata SSRF targets and records every HTTP status inside webhook_logs.

Sixth, long-running engineering workspaces evolve across releases as new metadata fields (such as PII redaction counts, CHBAE verdicts, or host shorthand notes) are introduced. Rather than requiring manual database wipes or fragile migration tools, backend/database.py inspects live SQLite table schemas during startup and runs idempotent ALTER TABLE statements safely so historical sprint records remain intact.

Finally, deterministic explainability eliminates silent prompt drift over time. Because every intent match, owner assignment rule, and temporal conversion operates on explicit inspectable logic, engineering leads can audit exactly why any action item appeared in the approval queue and adjust or approve it with predictable consistency across every sprint.

# CHAPTER 5: SYSTEM DESIGN

System design bridges the gap between software requirement specifications and a concrete, maintainable engineering implementation. It defines how components interact, how data flows across layers, how inputs are validated, and how outputs are presented clearly to end users.

The design of SmartMeet AI adheres to six foundational software engineering properties: Verifiability (every requirement maps to testable routes and agent outputs), Completeness (full coverage from capture through execution), Consistency (uniform Pydantic v2 and TypeScript schemas across backend and frontend), Efficiency (sub-second local execution without external LLM round-trips), Traceability (verbatim source quotes linked to every extracted task), and Understandability (clean modular separation across 14 backend modules and 12 React components).

## 5.1 Architectural Design

SmartMeet AI uses a decoupled four-tier architecture consisting of a Multi-Modal Capture and Presentation Layer, a FastAPI REST and WebSocket Gateway, a Multi-Agent Intelligence Engine, and an Auto-Migrating SQLite 3 Persistence Layer with an optional Hybrid LLM Adapter. Keeping these four tiers cleanly separated allows the Chrome extension, React web interface, and automated test scripts to interact with the exact same typed backend APIs while keeping NLP logic isolated from storage details.

![Fig 5.1 Architectural Design of SmartMeet AI](report_diagrams/fig5_1_architecture.png)

*Fig 5.1 Architectural Design of SmartMeet AI*

From Fig 5.1, the architecture clearly separates user-facing capture tools (Chrome MV3 extension, React 18 SPA, and audio/file ingestion) from the FastAPI gateway (42 REST endpoints, the /ws/live-meeting WebSocket coach, and SSRF-safe webhook dispatchers). Beneath the gateway, MultiAgentOrchestrator coordinates specialized backend modules over six relational SQLite tables, with LLMEnhancerAgent acting as an optional zero-lock-in polish layer. Table 5.1 summarizes the core backend processing modules and their exact responsibilities.


**Table 5.1: Multi-Agent Processing Modules and Core Responsibilities**

| Module Name | Pipeline Stage | Primary Responsibility |
| --- | --- | --- |
| PrivacyGuard | Stage 0 (Pre-NLP) | Redacts emails, phone numbers, cards, SSNs, and API keys locally before analysis. |
| SpeechAgent | Stage 1 (Normalize) | Cleans VTT/SRT markup and fillers; extracts questions and computes speaker talk-time %. |
| IntentClassifier | Stage 2 (Routing) | Classifies clauses into 8 prioritized intents and discards greetings/chatter. |
| SummaryAgent | Stage 3A (Synthesis) | Generates executive summary fused with host notes plus Decisions, Risks, and Completed work. |
| ActionAgent | Stage 3B (Extract) | Extracts concise Verb + Object tasks and parses conditional triggers. |
| OwnerAgent | Stage 4 (Ownership) | Resolves assigner vs. task owner through a 5-rule cascade against speaker rosters. |
| DeadlineAgent | Stage 5 (Temporal) | Normalizes relative phrases ('tomorrow', 'EOW', weekdays) into anchored ISO-8601 dates. |
| PriorityAgent | Stage 6 (Enrich) | Assigns priority, estimates effort hours, synthesizes subtasks, and infers dependencies. |
| ValidationAgent | Stage 7 (Audit) | Flags missing owners/dates, calibrates confidence, and merges near-duplicate tasks. |
| CrossMeetingAgent | Stage 8 (Memory) | Computes semantic recall, Knowledge Graph, meeting diffs, recurring blockers, and scorecards. |
| MeetingIntelAgent | Stage 9 (Metrics) | Calculates explainable Health Score, Sentiment, Salary Burn-Rate, ROI, CHBAE, and Live Coach. |
| Copilot & PreBrief | Interactive Layer | Powers Cmd+J Copilot Q&A, 1-click workload rebalancing, Cmd+K search, and Pre-Meeting Briefs. |

## 5.2 Output Design

Output design determines how processed meeting intelligence is structured and presented so engineering leads, project managers, and developers can act immediately without wading through clutter. Because different stakeholders rely on different views of the same meeting data, SmartMeet AI formats its outputs across interactive on-screen dashboards, downloadable reports, calendar files, and external chat alerts.

During live capture, the WebSocket Live Coach presents real-time output cards showing elapsed salary burn-rate, per-speaker dominance alerts, and live counts of detected decisions, actions, and risks. Immediately after orchestration, the Human-in-the-Loop Verification Portal renders a split-screen workspace pairing structured task cards on the left with color-highlighted source lines on the right, accompanied by an itemized Meeting Health Score breakdown, CHBAE efficiency badge, and speaker talk-time equity bars.

For ongoing project execution, outputs are organized into a four-column drag-and-drop Kanban board and a chronological Timeline grouped by urgency buckets (Overdue, Due Today, Tomorrow, This Week, Later). Each task card clearly displays its priority pill, owner, ISO deadline, effort estimate, subtask completion counter, and expandable audit trail.

For longitudinal visibility, the Cross-Meeting Memory Hub displays an interactive SVG Knowledge Graph, side-by-side Meeting Diff summaries, decision lifecycle badges, and auto-generated Next Sync Agendas. The Analytics panel renders crisp zero-dependency SVG visualizations, including a Task Status Donut chart, Meeting Health Trend bar chart, and Owner Capacity bars, alongside per-engineer Accountability Scorecards.

Beyond browser displays, SmartMeet AI produces portable file outputs: formatted Markdown (.md) executive briefs with decisions and action tables, standard RFC 5545 iCalendar (.ics) files containing open task deadlines for Google Calendar or Outlook import, raw CSV and JSON data exports, copy-ready Slack/Email digests, and structured Block Kit or Adaptive Card payloads for configured Slack, Discord, and Microsoft Teams webhooks.

## 5.3 Input Design

Input design governs how raw conversations, annotations, user edits, and integration configurations enter the system accurately and safely. Since meetings occur across varied settings, SmartMeet AI minimizes manual typing friction by supporting four distinct ingestion paths while enforcing strict validation at the API boundary.

First, the Manifest V3 Chrome extension captures live captions directly from Google Meet using a resilient MutationObserver across multiple DOM caption selectors, deduplicating partial incremental updates before streaming clean speaker-and-text pairs to POST /api/live-captions. Second, the browser Speaker Studio captures spoken audio through the Web Speech API, allowing facilitators to click speaker pills in real time, add custom participants, or bulk-rename speaker labels.

Third, users can drag and drop or browse existing transcript files in WebVTT (.vtt), SubRip (.srt), Markdown (.md), or plain text (.txt) format, or paste raw dialogue directly into the Capture Studio editor. Alongside the main transcript, a dedicated private host notes panel accepts brief shorthand bullets that guide the executive summary without altering the verbatim record. Optional controls let the user configure team hourly rate, attendee count, PII Shield toggle, and optional hybrid LLM polish before clicking analyze.

Every incoming JSON payload, whether a meeting orchestration request, a task approval batch, a Kanban status transition, a Copilot question, or a webhook URL, is validated by strict Pydantic v2 models in FastAPI. Invalid types, empty titles, malformed dates, or unsafe private-network webhook URLs are rejected immediately with clear HTTP error messages and non-blocking UI feedback, protecting relational integrity across all six SQLite tables.

## 5.4 Class Diagram

The UML class diagram of SmartMeet AI illustrates the structural relationships between the orchestration engine, relational domain entities, interactive Copilot service, and notification subsystem. At the center of pipeline execution sits MultiAgentOrchestrator, which holds references to the specialized NLP and intelligence agent classes and transforms a validated MeetingInput payload into structured Meeting, Task, and Decision objects.

The Meeting entity maintains transcript content, health scores, financial ROI metrics, and methods for Markdown export and cross-meeting diff comparison. Each Meeting links to zero or more Task records and zero or more Decision records via foreign keys. Tasks expose methods for human approval, Kanban status transitions, subtask updates, and immutable audit logging, while also triggering Reminder records and outbound Webhook notifications. CopilotAgent reads directly from the SQLite connection to answer natural-language queries and execute one-click workload rebalancing across open tasks.

![Fig 5.2 Class Diagram of SmartMeet AI](report_diagrams/fig5_2_class_diagram.png)

*Fig 5.2 Class Diagram of SmartMeet AI*

From Fig 5.2, the clean separation between pipeline orchestration, persistent domain entities (Meeting, Task, Decision, Reminder, Webhook), and the interactive CopilotAgent ensures that individual processing stages or storage adapters can be extended independently without breaking existing interfaces.

## 5.5 Sequence Diagram

The sequence diagram traces the chronological flow of messages exchanged across the User or Chrome Extension, the React SPA frontend, the FastAPI gateway, the MultiAgentOrchestrator, and the SQLite database and Copilot subsystem during a complete meeting-to-execution cycle.

The interaction starts when the user captures or submits a transcript with optional shorthand notes and PII redaction settings. The React frontend dispatches POST /api/orchestrate to FastAPI, which invokes run_pipeline on the orchestrator. During cross-meeting reconciliation, the pipeline queries SQLite for archived meetings and open tasks to compute semantic recall matches and recurring blockers, then returns draft results to the browser. Crucially, the database is not mutated until the user inspects verbatim quotes in the Human-in-the-Loop Portal and clicks Approve, triggering POST /api/tasks/approve. Later, when a manager queries the Copilot about team overload, the backend evaluates live SQLite effort hours and executes a one-click task reassignment that updates the Kanban board immediately.

In parallel with HTTP request-response interactions, active meetings maintain a persistent full-duplex WebSocket session on /ws/live-meeting. Every second, the backend ticker drains buffered live captions from the Chrome extension, updates speaking word totals and signal counters, and pushes a compact JSON telemetry frame to the Capture Studio HUD. If a client disconnects unexpectedly or an HTTP payload fails Pydantic validation, FastAPI isolates the error cleanly and returns structured status codes without interrupting active database connections.

![Fig 5.3 Sequence Diagram of SmartMeet AI](report_diagrams/fig5_3_sequence_diagram.png)

*Fig 5.3 Sequence Diagram of SmartMeet AI*

From Fig 5.3, the mandatory verification boundary between steps 6 and 9 clearly guarantees that automated NLP extraction never writes unreviewed tasks directly to the persistent execution store.

## 5.6 Activity Diagram

The activity diagram models the operational control flow and decision branches inside SmartMeet AI from initial meeting ingestion to closed-loop follow-up. After meeting dialogue is ingested via the Chrome extension, microphone studio, or file upload, the workflow evaluates whether the local PII Shield is enabled. If active, PrivacyGuard redacts sensitive identifiers before handing cleaned text to the multi-agent NLP pipeline.

Once draft tasks, decisions, health scores, and ROI figures are generated, control enters the Human-in-the-Loop Verification Portal. At the approval decision diamond, reviewers may loop back to revise owners, dates, or titles or discard false positives until satisfied. Upon approval, three parallel operational tracks update simultaneously: verified tasks enter the Kanban board and Timeline, decisions and blockers enrich the Cross-Meeting Memory Hub and Knowledge Graph, and the Analytics, Copilot, and SSRF-safe Webhook subsystems check capacity thresholds and dispatch team alerts.

From a reliability perspective, separating draft generation from atomic persistence ensures that closing the browser mid-review or rejecting an entire test transcript never leaves orphaned tasks or partial decision rows in smartmeet.db. Only verified payloads passing through the approval commit branch modify persistent sprint state.

![Fig 5.4 Activity Diagram of SmartMeet AI](report_diagrams/fig5_4_activity_diagram.png)

*Fig 5.4 Activity Diagram of SmartMeet AI*

From Fig 5.4, the feedback loop at the Human-in-the-Loop gate ensures complete editorial control before downstream Kanban boards, organizational memory graphs, and external Slack or Discord channels are updated.

## 5.7 Data Flow

A Data Flow Diagram (DFD) visualizes how information enters SmartMeet AI from external participants, moves through core transformation processes, rests inside relational data stores, and exits as actionable outputs. At Level 0 (Context Diagram), the entire SmartMeet AI platform appears as a single process interacting with two external actor groups: Team Members and Google Meet (supplying live captions, audio, shorthand notes, and approvals while receiving verified tasks and live coaching cues) and Engineering Managers and External Tools such as Slack and Calendar apps (receiving briefs, .ics files, KPIs, and webhook alerts while issuing Copilot queries and rebalance commands).

At Level 1, the platform decomposes into five core processes connected to two logical SQLite data store groups: D1 (meetings and decisions) and D2 (tasks, reminders, and webhooks). Process 1.0 handles multi-modal capture and PII redaction; Process 2.0 runs the multi-agent NLP pipeline while reading historical context from D1; Process 3.0 executes the human verification gate and commits verified records into both D1 and D2; Process 4.0 drives the Execution Board, reminders, and webhook engine; and Process 5.0 powers the Knowledge Graph, cross-meeting recall, and SQLite-grounded AI Copilot.

![Fig 5.5 Data Flow Diagram of SmartMeet AI](report_diagrams/fig5_5_dfd.png)

*Fig 5.5 Data Flow Diagram of SmartMeet AI*

From Fig 5.5, all persistent writes flow strictly through the verified commit gate (Process 3.0) or explicit user board and Copilot actions (Processes 4.0 and 5.0), ensuring consistent and auditable state transitions across the entire SQLite datastore.

### 5.7.1 Database Schema Design and Relational Integrity

Beneath the Data Flow Diagram sits an auto-migrating SQLite 3 relational schema defined in backend/database.py across six normalized tables: meetings, tasks, decisions, reminders, webhooks, and webhook_logs. The meetings table acts as the root parent record storing cleaned transcripts, private host notes, speaker talk-time statistics, health breakdowns, financial ROI figures, and PII redaction summaries. Both tasks and decisions reference their originating session via a meeting_id foreign key, while reminders link directly to tasks via task_id.

To preserve schema stability across incremental upgrades without manual database scripts, an internal _ensure_columns() helper inspects live SQLite table metadata on startup and safely appends any missing columns with backward-compatible defaults. Every read and write operation uses parameterized SQL placeholders to eliminate SQL injection vulnerabilities, while structured lists such as task subtasks and immutable audit history entries are serialized as validated JSON columns for fast local retrieval.

Referential links across meeting_id, task_id, and webhook_id keep archived sessions tightly synchronized with downstream Kanban cards, reminders, and delivery logs. Startup initialization is fully idempotent: restarting FastAPI detects existing tables immediately and leaves user data untouched, while launching in a fresh directory automatically seeds four realistic sprint meetings for instant demonstration.

![Fig 5.6 Entity-Relationship (ER) Diagram of the SQLite Relational Database](report_diagrams/fig5_6_er_diagram.png)

*Fig 5.6 Entity-Relationship (ER) Diagram of the SQLite Relational Database*

From Fig 5.6, primary and foreign key links connect meetings, tasks, decisions, reminders, webhooks, and webhook delivery logs inside a single portable SQLite file (smartmeet.db).

## 5.8 REST API, WebSocket and Relational Schema Specification

This section summarizes the backend REST endpoints, WebSocket streaming interface, validation contracts, and relational SQLite tables implemented in backend/main.py and backend/database.py.

### System Health, Settings and Privacy Routes

The core operational routes verify FastAPI runtime health, SQLite availability, and engine versioning through GET / and GET /api/health. Configuration endpoints (GET and POST /api/settings/engine) manage default team hourly rates, currency preferences, automatic PII redaction toggles, and optional hybrid LLM provider settings (deterministic local engine, Ollama, Gemini, or OpenAI). Before storing sensitive transcripts, POST /api/privacy/preview invokes PrivacyGuard on-device to return redacted text and itemized PII counts without writing to SQLite.

### Live Capture, WebSocket Coach and Orchestration Routes

Real-time Google Meet captions streamed from the Manifest V3 Chrome extension are ingested, polled, and cleared through POST, GET, and DELETE /api/live-captions. During active meetings, the full-duplex WebSocket endpoint /ws/live-meeting ingests live spoken turns and emits one-second telemetry frames carrying elapsed salary burn-rate, per-speaker dominance alerts, and live decision, action, and risk counters. Completed transcripts and uploaded .vtt, .srt, .txt, or .md files pass through POST /api/upload-meeting and POST /api/orchestrate, fusing optional host shorthand notes and returning unapproved pipeline drafts.

### Meetings, Diffs, Briefings and Exports

Archived meeting history is queried and managed through GET /api/meetings, GET /api/meetings/{meeting_id}, and DELETE /api/meetings/{meeting_id}. Longitudinal intelligence routes include GET /api/meetings/compare for side-by-side health, risk, and task diffs across any two archived sessions, and POST /api/briefing/pre-meeting for generating concise pre-call agenda briefings. To ensure full data portability, GET /api/meetings/{meeting_id}/export/markdown downloads formatted executive briefs while GET /api/tasks/export/ics emits RFC 5545 iCalendar event files for open deadlines.

### Execution Board, Decision Lifecycle and Reminders

Task governance is supported across GET, POST, PATCH, and DELETE /api/tasks routes alongside POST /api/tasks/approve for atomic Human-in-the-Loop persistence, POST /api/tasks/{task_id}/status for Kanban status transitions with immutable audit logging, and POST /api/tasks/rebalance for shifting movable pending tasks away from engineers exceeding the 16-hour sprint threshold. Tracked decisions advance across Proposed, Approved, Implemented, Verified, and Changed states through /api/decisions endpoints with reuse counting, while /api/reminders routes queue and dispatch follow-up notifications with live delivery timestamps.

### Cross-Meeting Memory, Analytics, Copilot and Webhooks

Relational organizational memory is exposed through GET /api/memory/graph (returning typed nodes and semantic edges) and GET /api/cross-meeting/recap (surfacing recurring blockers and sprint deltas). Executive analytics and per-engineer delivery scorecards are computed by GET /api/analytics/accountability and GET /api/dashboard/stats, while POST /api/copilot/chat and POST /api/search/query drive the SQLite-grounded AI Execution Copilot (Cmd+J) and Universal Semantic Search (Cmd+K). Outbound team alerts are managed across /api/webhooks endpoints supporting SSRF-validated Slack, Discord, and Microsoft Teams integrations.

### Relational SQLite Schema and Auto-Migration

All persistent workspace state resides inside a single portable SQLite file (smartmeet.db) organized across six normalized tables: meetings (storing transcripts, host notes, talk-time statistics, summaries, health breakdowns, ROI figures, and PII counts), tasks (linked by meeting_id with owners, assigners, ISO deadlines, subtasks, source quotes, rule traces, and audit logs), decisions (tracking lifecycle status and reuse counts), reminders (linked by task_id), and webhooks paired with webhook_logs for delivery auditing. Startup auto-migration inspects PRAGMA table_info() and safely appends newly introduced columns with backward-compatible defaults while enforcing parameterized SQL queries throughout.

### Validation Contracts, Error Handling and Frontend Client Integration

All 42 REST routes and internal pipeline handoffs validate payloads strictly using Pydantic v2 models in backend/models.py, returning structured HTTP 422 responses for schema mismatches, HTTP 400 for SSRF or business-rule violations, and HTTP 404 for missing identifiers. On the client side, frontend/src/services/api.ts centralizes typed TypeScript interfaces, configurable base URL detection, and AbortController timeout wrappers so backend restarts or optional external timeouts degrade cleanly with live status indicators and non-blocking toasts.

### WebSocket Real-Time Frame Contract and Session Lifecycle

During live meetings, /ws/live-meeting operates over a lightweight JSON protocol where client frames transmit active captions, speaker labels, team hourly rates, and participant counts while the server emits one-second telemetry frames reporting elapsed duration, cumulative payroll burn-rate, per-speaker word share percentages, dominance alerts above 55 percent share, and live extracted signal counts. Upon disconnect or browser navigation, FastAPI cleans up session buffers immediately without affecting persisted SQLite tables.

### Portable Export Contracts and Local Concurrency Safety

Download endpoints adhere to open industry formats so organizations retain complete ownership of meeting records: Markdown briefs return UTF-8 text/markdown with sanitized attachment filenames, iCalendar exports emit standard RFC 5545 text/calendar VEVENT blocks, and analytics views export RFC 4180 CSV and structured JSON files. Each FastAPI request uses short-lived context-managed SQLite connections to commit transactions cleanly in under 5 milliseconds while preventing lock contention across local desktop sessions.

# CHAPTER 6: METHODOLOGY AND ALGORITHM

## 6.1 Hardware Implementation

SmartMeet AI is engineered to operate smoothly on everyday laptop and workstation hardware without requiring cloud GPU instances or specialized server appliances. The practical hardware components supporting deployment and daily use are outlined below:

**Local Host / Application Server Machine:** A standard desktop PC or laptop running Windows 10/11, macOS, or Linux hosts the FastAPI Python server, multi-agent NLP pipeline, and local SQLite database file (smartmeet.db). For team-wide deployment, the same container or virtual environment can run on a lightweight cloud virtual machine.

**Client Computing Devices:** Team members access the React web dashboard and Google Meet calls using standard laptops or desktops equipped with a modern Chromium-based web browser. Multi-column Kanban boards and split-screen verification views are optimized for widescreen displays.

**Microphone and Audio Headsets:** Built-in laptop microphones or noise-canceling USB/Bluetooth headsets provide clean spoken audio input for both live Google Meet auto-captioning and browser Web Speech API dictation inside the Capture Studio.

**Local Storage and Backup:** Because SQLite stores the entire relational workspace in a single compact database file, routine SSD storage and simple periodic file copies or Git/cloud backups provide reliable data persistence and quick disaster recovery.

**Network Connectivity:** Fully offline transcript ingestion, orchestration, Kanban tracking, and analytics work over local loopback (127.0.0.1). Standard broadband LAN or Wi-Fi connectivity is only required when joining live Google Meet sessions, invoking optional external LLM polish, or delivering outbound Slack and Discord webhooks.

## 6.2 Software Implementation

The platform is structured as a modular full-stack monorepo separating the React frontend, Python FastAPI backend, SQLite database layer, and Chrome Manifest V3 extension.

**React 18 and TypeScript 5 (Frontend):** The user interface is built with React 18 and strict TypeScript 5 across 12 modular components. TypeScript catches contract mismatches between frontend views and backend JSON schemas at compile time, while React hooks manage drag-and-drop Kanban state, split-screen quote highlighting, theme switching (Warm Parchment Light and Obsidian Dark), and WebSocket live-coach telemetry.

**Vite 5 Build Tooling:** Vite 5 serves the frontend during local development with fast hot module replacement and compiles an optimized production bundle (88.08 KB gzipped JavaScript and 1.72 KB gzipped CSS) with zero heavy charting library overhead, as all productivity charts and the Knowledge Graph are rendered using lightweight native SVG.

**Python 3.11, FastAPI and Pydantic v2 (Backend):** The backend API is implemented in Python 3.11 using FastAPI and served by Uvicorn. FastAPI exposes 42 typed HTTP REST routes and 1 real-time WebSocket endpoint (/ws/live-meeting) along with automatic OpenAPI documentation. Pydantic v2 enforces strict request validation and response serialization across every agent stage.

**SQLite 3 Auto-Migrating Database:** SQLite 3 provides zero-configuration relational persistence across six tables: meetings, tasks, decisions, reminders, webhooks, and webhook_logs. A dedicated initialization routine automatically creates missing tables and appends new columns on startup so schema upgrades never break older database files. Standard SQL design allows straightforward future migration to PostgreSQL for multi-tenant enterprise clusters.

**Chrome Extension (Manifest V3):** Live Google Meet capture is implemented as an unpacked Chrome Manifest V3 extension comprising manifest.json, content.js (resilient DOM MutationObserver scraper with incremental prefix deduplication), background.js (MV3 service worker forwarding buffered caption lines), and a compact popup control panel.

**Development, Version Control and Testing Tools:** Visual Studio Code serves as the primary IDE across Python, TypeScript, and extension scripts. Git and GitHub manage version control and collaborative commits, while automated Python integration scripts (test_demo.py and test_api.py) validate the multi-agent pipeline, REST routes, WebSocket telemetry, PII shield, and SSRF webhook protections.

## 6.3 Algorithms

Instead of treating meeting intelligence as an opaque black-box prompt, SmartMeet AI implements explicit, deterministic algorithms across its pipeline stages. Four core algorithmic workflows are detailed below with accompanying flowcharts.

### 6.3.1 Speech Normalization and Eight-Class Intent Classification

When raw text arrives from live captions, Web Speech dictation, or uploaded .vtt/.srt files, SpeechAgent first strips subtitle timestamps, removes conversational stutters ('um', 'uh'), collapses overlapping live-caption prefixes, and computes each participant's talk-time share. Next, turns are segmented into individual clauses using a decimal-aware splitter that protects technical numbers such as '99.5%'. Each clause is checked against a greeting and meta-chatter filter; casual remarks are immediately discarded as noise. Remaining substantive clauses are evaluated in strict priority order against a curated bank of compiled regular expressions covering eight intent classes: Decision, Completed Work, Risk or Blocker, Question, Action Item, Follow-Up, Status Update, and General. Routing each classified utterance with its verbatim quote and matched rule identifier guarantees clean summaries and full auditability.

![Fig 6.1 Speech Normalization and 8-Class Intent Classification Flowchart](report_diagrams/fig6_1_intent_algo.png)

*Fig 6.1 Speech Normalization and 8-Class Intent Classification Flowchart*

From Fig 6.1, placing greeting filtering and priority-ordered intent classification ahead of task extraction stops conversational filler from ever entering ActionAgent, while preserving exact source provenance for the Human Approval Portal.

### 6.3.2 Five-Rule Owner Disambiguation and Dynamic ISO Deadline Normalization

Once ActionAgent extracts a concise Verb + Object deliverable from an actionable utterance, OwnerAgent resolves who is truly responsible for executing the work rather than blindly defaulting to whoever spoke the sentence. It evaluates a five-rule cascade against the detected participant roster: (1) direct vocative delegation ('Rahul, please verify...'), (2) explicit prepositional assignment ('assign this task to Priya'), (3) first-person commitment ('I will deploy...' mapped to the active speaker), (4) third-person subject reference ('Kevin is going to fix...'), and (5) fallback flagging as Unassigned with a warning for human review. Immediately afterward, DeadlineAgent anchors calendar arithmetic to the meeting date, matching explicit ISO or named-month dates, relative offsets ('today', 'tomorrow', 'in 3 days'), and weekday or end-of-week phrases ('by Friday', 'EOW') to produce standardized ISO-8601 deadlines.

![Fig 6.2 Five-Rule Owner Resolution and Dynamic Deadline Normalization Flowchart](report_diagrams/fig6_2_owner_deadline_algo.png)

*Fig 6.2 Five-Rule Owner Resolution and Dynamic Deadline Normalization Flowchart*

From Fig 6.2, combining deterministic five-rule owner disambiguation with anchored calendar resolution transforms informal spoken promises into unambiguous, calendar-ready work assignments.

### 6.3.3 Cross-Meeting Semantic Recall, Knowledge Graph and Workload Rebalancing

To give the platform long-term organizational memory, CrossMeetingAgent loads archived meetings, active tasks, and historical decisions from SQLite and executes three complementary analytical passes. First, token-set Dice and Jaccard similarity scores compare the current meeting against past sessions, surfacing matches of 25 percent or higher along with reusable prior decisions. Second, entity extraction builds a typed relational Knowledge Graph connecting Meeting, Person, Task, Decision, and Risk nodes through explicit edges (OWNED_BY, BLOCKED_BY, DECIDED_IN). Third, the capacity audit sums open task effort hours per engineer against a 16-hour sprint threshold. When recurring blockers appear across multiple meetings, the system automatically escalates them into the Delta Briefing and Next Sync Agenda; when an engineer exceeds 16 open hours, CopilotAgent identifies a movable pending task and offers one-click reassignment to the least-loaded peer with an immutable audit entry.

![Fig 6.3 Cross-Meeting Semantic Recall and Workload Rebalancing Flowchart](report_diagrams/fig6_3_cross_meeting_algo.png)

*Fig 6.3 Cross-Meeting Semantic Recall and Workload Rebalancing Flowchart*

From Fig 6.3, linking historical recall with live workload auditing turns passive archive tables into proactive sprint governance and burnout prevention.

### 6.3.4 Chrome Extension Manifest V3 Live Caption Streaming

Capturing live spoken discussions from Google Meet without requiring invasive third-party meeting bots is achieved via a lightweight Chrome Manifest V3 extension. When the user turns on live captions in a Google Meet browser tab, content.js attaches a resilient scanner watching multiple modern and legacy caption container selectors (.a4cQT .nMcdL, .T4LgNc, .aGsWq, [jsname='YSZttd'], and [jscontroller='yQffFe']). Because Google Meet updates the active caption line incrementally as a person speaks, content.js constructs a normalized speaker-text key inside a local Set (seenTexts) to filter duplicate fragments before buffering clean speaker turns and notifying the Manifest V3 service worker (background.js). The service worker tracks capture counters and syncs with the extension popup, where users can customize the target backend URL via chrome.storage.local (defaulting to http://127.0.0.1:8000). Simultaneously, each new speaker line posts asynchronously to POST /api/live-captions, feeding both the React Capture Studio transcript box and the WebSocket /ws/live-meeting Live Coach stream. Unlike cloud bot recorders that visibly join calls as an extra guest and upload raw video recordings externally, local DOM caption extraction preserves call ergonomics, consumes minimal CPU and bandwidth, and keeps all spoken text strictly on the host machine.

![Fig 6.4 Chrome Extension Manifest V3 Live Caption Streaming Flowchart](report_diagrams/fig6_4_extension_flow.png)

*Fig 6.4 Chrome Extension Manifest V3 Live Caption Streaming Flowchart*

From Fig 6.4, local DOM observation paired with prefix deduplication allows clean, low-overhead live meeting capture without recording raw video streams or injecting distracting virtual bots into client calls.

### 6.3.5 Decision Lifecycle, Meeting Health Score and CHBAE ROI Formulation

To quantify meeting effectiveness transparently rather than returning an opaque percentage, MeetingIntelligenceAgent computes an explainable Meeting Health Score bounded between 35 and 98 points. Starting from a neutral baseline of 60 points, the scoring engine applies explicit itemized adjustments: positive boosts for recorded decisions (+4 each, capped at +12), explicit action ownership ratio (+10 when all tasks have resolved owners), grounded ISO deadlines (+8), balanced speaker participation equity (+6 when no speaker dominates above 60 percent), and constructive sentiment polarity (+4), offset by clear deductions when tasks lack owners or target dates or when unresolved blockers accumulate.

Financial cost and ROI are calculated alongside health metrics. Using the active attendee count, configured hourly rate (defaulting to $85/hr or custom INR/EUR settings), and estimated duration derived from spoken word volume, the engine calculates estimated meeting cost (attendees x hourly_rate x duration_hours), cost per verified decision, and an overall ROI score (0 to 100). Sessions that spend high payroll cost while producing zero decisions and minimal owned actions receive an explicit 'Could Have Been an Email' (CHBAE) advisory verdict, while CrossMeetingAgent advances approved decisions through five explicit states (Proposed, Approved, Implemented, Verified, and Changed) as illustrated in Fig 6.5.

![Fig 6.5 Decision Lifecycle State Machine and Health / CHBAE ROI Engine](report_diagrams/fig6_5_decision_lifecycle.png)

*Fig 6.5 Decision Lifecycle State Machine and Health / CHBAE ROI Engine*

From Fig 6.5, tracking explicit decision state transitions alongside itemized health and burn-rate formulas provides transparent sprint governance across consecutive meetings.

## 6.4 INSTALLATION, AUTOMATED TESTING AND USER GUIDE

### 1. Backend Setup and Launch (Python 3.11 + FastAPI)

Navigate to the backend folder, activate the Python virtual environment, install dependencies from requirements.txt, and launch the Uvicorn server on port 8000. On first launch, database.py automatically initializes smartmeet.db with all six tables and realistic seed sprint data.

Commands: cd backend  ->  python -m venv venv  ->  .\venv\Scripts\activate  ->  pip install -r requirements.txt  ->  uvicorn main:app --reload --port 8000

### 2. Frontend Setup and Production Build (React 18 + Vite 5)

Navigate to the frontend folder, install Node packages, and launch the Vite development server on port 3000 (or build a minified production bundle into frontend/dist).

Commands: cd frontend  ->  npm install  ->  npm run dev  (Production build: npm run build -> verified 88.08 KB gzipped JS, 0 TypeScript errors).

### 3. Chrome Extension Installation (Manifest V3)

Open chrome://extensions in Google Chrome, enable Developer Mode in the top-right corner, click 'Load unpacked', and select the extension/ directory of the repository. Pin the SmartMeet AI extension icon, join any Google Meet call, turn on Live Captions (CC), and click Start Capture in the popup to stream deduplicated speaker lines directly into the Capture Studio.

### 4. Automated Verification Execution and Sample Output

Two self-contained verification scripts confirm platform correctness without manual clicking. Running python test_demo.py validates speech cleanup, intent routing, owner/deadline extraction, and Copilot responses directly against the Python modules. Running python test_api.py launches FastAPI TestClient across all nine integration suites, verifying orchestration, PII redaction, host notes fusion, HITL approval, Kanban mutations, Knowledge Graph output, Meeting Diffs, WebSocket Live Coach frames, and SSRF webhook rejection.

Verified Execution Output Summary: Suite 1 (Health & Engine Settings) PASS; Suite 2 (PII Shield Redaction Preview) PASS; Suite 3 (Orchestration + Granola Host Notes Fusion) PASS; Suite 4 (HITL Approval & SQLite Commit) PASS; Suite 5 (Kanban Drag-Drop & Audit Trail) PASS; Suite 6 (Knowledge Graph 26 nodes / 60 edges & Side-by-Side Diff) PASS; Suite 7 (Accountability Scorecards & Meeting ROI) PASS; Suite 8 (SSRF Webhook Validation & Preview) PASS; Suite 9 (WebSocket /ws/live-meeting Live Coach) PASS. Overall Result: 9/9 Suites Passed (0 Failures).

### 5. Quick End-User Operational Walkthrough

Step 1 (Capture): Load a scenario, upload a .vtt/.srt transcript, record live via Speaker Studio, or stream from Google Meet; optionally add host shorthand notes and enable the PII Shield.

Step 2 (Approve): Review extracted tasks in the split-screen Verification Portal, click any card to inspect its verbatim transcript quote, adjust owners or ISO dates if needed, and click Approve.

Step 3 (Execute): Drag tasks across Kanban columns, check off subtasks, inspect the Timeline view, export .ics calendar reminders, or trigger one-click Workload Rebalancing.

Step 4 (Memory & Analytics): Explore the Cross-Meeting Knowledge Graph, Decision Lifecycle registry, side-by-side Meeting Diffs, Accountability Scorecards, and ask operational questions via Cmd+J (AI Copilot) or Cmd+K (Universal Search).

### 6. Repository Directory Layout

The SmartMeet AI monorepo is organized into four clean top-level directories: backend/ (FastAPI entrypoint main.py, auto-migrating SQLite helper database.py, Pydantic schemas models.py, automated test suites test_demo.py and test_api.py, and the agents/ folder containing orchestrator.py plus all 14 specialized processing modules), frontend/ (React 18 + TypeScript 5 + Vite 5 SPA with src/components/ housing all 12 modular UI views and src/services/api.ts providing typed HTTP and WebSocket helpers), extension/ (Manifest V3 Chrome extension with manifest.json, content.js, background.js, and popup UI), and report_screenshots/ plus report_diagrams/ storing verified visual documentation assets.

### 7. Troubleshooting and Local Configuration Tips

Port Conflicts: If port 8000 or 3000 is already occupied on the host machine, start Uvicorn with --port 8001 and update VITE_API_BASE_URL in the frontend environment file accordingly.

Resetting Demo Data: Deleting backend/smartmeet.db and restarting Uvicorn triggers database.py to cleanly regenerate all six tables along with the seeded four-meeting sprint history.

Live Caption Permissions: Ensure Google Meet Live Captions (CC) are turned on before clicking Start Capture in the Chrome extension popup, and verify that the backend server is reachable at http://localhost:8000/api/health.

Optional Hybrid LLM Mode: SmartMeet AI works completely offline by default. To enable optional narrative summary polishing, open the Settings modal in the top navigation bar, select Ollama (local) or Gemini/OpenAI, and provide the corresponding endpoint or key.

### 8. Cloud Deployment Guidelines (Vercel Frontend and Render Backend)

While local-first execution is the default, teams wishing to host a shared deployment can publish the React frontend directly to Vercel (build command: npm run build, output directory: dist, environment variable: VITE_API_BASE_URL pointing to the hosted API) and deploy the Python FastAPI backend to Render or any standard Linux container (start command: uvicorn main:app --host 0.0.0.0 --port $PORT). Ensure CORS allowed origins include the production frontend domain.

### 9. Routine Backup, Privacy Audit and Maintenance Checklist

Database Backup: Periodically archive backend/smartmeet.db to an encrypted local drive or private repository snapshot so historical meetings, decision lifecycles, and task audit logs remain protected.

Privacy Verification: Before onboarding a sensitive project, run sample transcripts containing dummy emails or tokens through POST /api/privacy/preview to confirm expected redaction tags and verify default_redact_pii is enabled in Engine Settings.

Regression Check: After modifying regex rules in intent_classifier.py or owner_agent.py, run both python test_demo.py and python test_api.py to verify 100 percent pass rates across all nine integration suites before deploying changes.

### 10. Performance Diagnostics and Local Monitoring

Health Probe: Query GET http://127.0.0.1:8000/api/health to verify FastAPI runtime status, active engine mode, and SQLite database connectivity in under 5 milliseconds.

WebSocket Frame Inspection: Open Chrome DevTools -> Network -> WS on /ws/live-meeting during active sessions to confirm 1-second burn-rate, talk-ratio, and live coaching telemetry frames.

Bundle Verification: Run npm run build inside frontend/ to confirm zero TypeScript compilation errors and keep the gzipped JavaScript bundle comfortably below the 100 KB target.

## 6.5 Worked End-to-End Pipeline Execution Trace

To illustrate concretely how SmartMeet AI converts informal spoken dialogue into verified, owned, and calendar-grounded tasks without cloud LLM hallucinations, this section walks through a representative Sprint Release Sync transcript processed by the local multi-agent pipeline.

### 1. Sample Input Transcript and Private Host Shorthand Notes

Alex: Good morning everyone, can everyone hear me okay? Let's review our Sprint 12 progress before the enterprise demo.

Rahul: The OCR pipeline for receipt processing improved from 88.5% to 96.5% accuracy and the dashboard redesign is complete.

Priya: Page load latency dropped by 34%, and I can send the staging report to qa-lead@company.io if needed.

Kevin: The OCR worker queue still has a CPU bottleneck under concurrent upload spikes, and database failover latency resurfaced under peak load.

Alex: We decided to freeze new features until the security audit and disaster recovery failover pass.

Alex: Kevin, please improve the prompt templates and Redis retry logic by Friday.

Alex: Priya, please verify page load times and disaster recovery failover by tomorrow.

Rahul: I will prepare the executive demo comparison report by Thursday.

Host Shorthand Note: Confirm Redis cluster staging credentials with DevOps before Tuesday.

### 2. Stage 0 and Stage 1 Output (PrivacyGuard and SpeechAgent)

When the PII Shield is active, PrivacyGuard scans the input locally and replaces 'qa-lead@company.io' with '[REDACTED_EMAIL]', logging one email redaction while leaving all technical metrics intact. SpeechAgent then preserves decimal numbers ('88.5%', '96.5%', '34%') during sentence splitting and calculates balanced speaker participation shares across Alex (43.5%), Rahul (24.1%), Priya (18.6%), and Kevin (13.7%).

### 3. Stage 2 Output (Eight-Class Intent Classification)

Line 1 ('Good morning everyone...'): Classified as GREETING / META-CHATTER and excluded from task extraction so zero false-positive tasks are created.

Lines 2–3 ('OCR pipeline improved...', 'Page load latency dropped...'): Classified as COMPLETED_WORK and routed to SummaryAgent's Completed Milestones list.

Line 4 ('CPU bottleneck...', 'database failover latency...'): Classified as RISK_BLOCKER (matching pluralized risk patterns) and routed to the Risks & Blockers tracker.

Line 5 ('We decided to freeze new features...'): Classified as DECISION (highest priority class) and staged for the Decision Lifecycle Registry.

Lines 6–8 ('Kevin, please improve...', 'Priya, please verify...', 'I will prepare...'): Classified as ACTION_ITEM and passed to ActionAgent.

### 4. Stages 3 to 7 Output (Owner, Deadline, Priority, Validation and Memory)

Task 1 ('Improve the prompt templates and Redis retry logic'): OwnerAgent applies Rule 1 (Direct Delegation) to assign Owner=Kevin and Assigner=Alex; DeadlineAgent resolves 'by Friday' to the exact upcoming ISO Friday date; PriorityAgent assigns Medium priority, 6h estimated effort, and three verification subtasks.

Task 2 ('Verify page load times and disaster recovery failover'): OwnerAgent assigns Owner=Priya and Assigner=Alex; DeadlineAgent resolves 'by tomorrow' to anchor_date + 1 day; PriorityAgent assigns High priority and 6h effort.

Task 3 ('Prepare the executive demo comparison report'): OwnerAgent applies Rule 3 (First-Person Commitment) to assign Owner=Rahul; DeadlineAgent resolves 'by Thursday' to the next ISO Thursday; PriorityAgent assigns Medium priority and 4h effort.

Cross-Meeting Reconciliation and Health Scoring: CrossMeetingAgent detects high token similarity with Sprint 11 and Sprint 12 Pre-Release syncs, flags the recurring 'database failover latency' blocker across three meetings, links 26 typed nodes and 60 edges in the Knowledge Graph, fuses the Host Shorthand Note into the executive brief, and computes an itemized Health Score of 93% with a Constructive sentiment label.

### 5. Stage 8 Outcome (Human Verification, Kanban Execution and Copilot Rebalance)

In the Human-in-the-Loop Verification Portal, the team lead clicks each task to verify its highlighted verbatim quote and rule trace, then clicks Approve. All three verified tasks commit atomically to smartmeet.db, appear under Pending on the Kanban board, register in the Timeline view, and trigger a live capacity alert in the Analytics and Copilot panel if Kevin's cumulative open effort exceeds the 16-hour sprint threshold, allowing immediate one-click rebalancing.

### 6. Explainable Health Score Breakdown and CHBAE ROI Calculation

For this Sprint Release Sync, MeetingIntelligenceAgent constructs an itemized score rather than an opaque rating: +20 points for explicit architectural decision clarity ('freeze new features until security audit and DR failover pass'), +20 points for explicit owner assignment across all three tasks, +15 points for grounded ISO calendar deadlines ('tomorrow', 'Thursday', 'Friday'), +15 points for balanced multi-speaker participation (no speaker above 55 percent share), +13 points for documented completed milestones, and +10 points for surfacing concrete technical risks, yielding a transparent 93/100 Health Score.

Simultaneously, the financial ROI module calculates session salary cost from elapsed duration, four attendees, and the configured hourly rate, comparing cost against documented decisions and verified tasks. Because the call produced a binding release freeze decision and three owned deliverables, it receives a 'High-Value Sync' CHBAE verdict rather than flagging unnecessary synchronous overhead.

### 7. Relational SQLite Persistence and Knowledge Graph Expansion

Upon clicking Approve, POST /api/tasks/approve executes inside one atomic SQLite transaction: one parent row enters the meetings table (storing redacted transcript, speaker_stats_json, health_breakdown_json, and fused host shorthand notes), three child rows enter tasks linked by meeting_id with initialized subtask JSON checklists and an initial 'Approved from Human Portal' audit entry, and one row enters decisions initialized to Approved.

Immediately afterward, GET /api/memory/graph incorporates the new meeting node, links Alex, Priya, Kevin, and Rahul through OWNS and PARTICIPATED_IN edges, and connects the recurring 'database failover latency' risk node back to earlier Sprint 11 and Sprint 12 sessions so team leads can trace unresolved infrastructure dependencies visually.

### 8. Post-Meeting Follow-Through, Reminder Dispatch and Copilot Audit

During sprint execution, Priya checks off verification subtasks directly on her Kanban card and drags it to In Progress, while Kevin's total open effort reaches 18 hours across archived meetings. Opening the AI Execution Copilot (Cmd+J) and asking 'Who is overloaded right now?' queries live SQLite sums, identifies Kevin (+2h above the 16-hour sprint limit), and presents a one-click Rebalance button that reassigns a movable Pending task to the least-loaded engineer while recording an immutable audit event and dispatching an optional Slack webhook summary.

# CHAPTER 7: MODULE SPLIT UP

SmartMeet AI is divided into seven cohesive functional modules spanning multi-modal capture, multi-agent analysis, human governance, execution management, cross-meeting memory, executive analytics, and security guardrails. Organizing the application into clean modules simplifies debugging, testing, and future integration. Each module's internal responsibilities are explained below, while the corresponding live visual and structured outputs are consolidated in Chapter 10.

## 7.1 Multi-Modal Capture Studio and Privacy Guard Module

The Capture Studio (MeetingUpload.tsx) serves as the primary entry point of the platform. It brings together all four meeting ingestion methods inside a single clean workspace: live Google Meet caption synchronization via the Chrome extension, real-time browser microphone recording with an interactive Speaker Studio for switching active speakers, drag-and-drop upload of .vtt, .srt, .txt, and .md transcript files, and three realistic one-click sprint scenarios for rapid evaluation.

As text is typed, uploaded, or streamed in, live transcript counters continuously estimate total lines, detected decisions, candidate actions, technical risks, and open questions. A collapsible host notes drawer lets the facilitator capture private shorthand bullet points that are merged cleanly into the final executive summary. Users can also toggle the on-device Privacy Shield (privacy_guard.py) to preview and redact emails, phone numbers, card numbers, and API tokens locally, and open the WebSocket Live Coach HUD to monitor speaking balance and real-time meeting cost during active sessions. The rendered interface output of this module is shown in Chapter 10 (Fig 10.1).

## 7.2 Multi-Agent NLP Pipeline and Hybrid Enhancer Module

Once a transcript is submitted from the Capture Studio, MultiAgentOrchestrator executes the backend intelligence pipeline in under half a second. SpeechAgent cleans formatting and measures talk-time equity; IntentClassifier filters noise and routes clauses across eight intent categories; SummaryAgent builds the executive narrative and categorized lists of decisions, risks, completed work, and open questions; and ActionAgent, OwnerAgent, DeadlineAgent, PriorityAgent, and ValidationAgent collaboratively extract, enrich, and deduplicate every commitment.

Every stage communicates through strongly typed Pydantic v2 data contracts defined in backend/models.py, passing SpeechOutput into SummaryOutput and RawTaskList, refining tasks sequentially into EnrichedTask records, and finalizing them inside ValidatedTaskList. Separating these schemas makes each agent independently unit-testable and prevents malformed fields from propagating across stages.

CrossMeetingAgent then checks archived SQLite sessions for related context, while MeetingIntelligenceAgent computes the explainable Meeting Health Score, sentiment tone, estimated financial cost, ROI score, and 'Could Have Been an Email' (CHBAE) verdict. Through the Engine Settings modal, teams that wish to optionally polish the executive summary prose can enable LLMEnhancerAgent with a local Ollama model, Gemini, or OpenAI API key; if any optional provider is unreachable or times out, the enhancer falls back instantaneously to the deterministic summary so pipeline reliability is never compromised.

Before SpeechAgent touches raw input, PrivacyGuard executes as Stage 0 whenever PII protection is enabled in the Capture Studio or global Engine Settings. Compiled regex scanners detect and replace email addresses, phone digits, credit card sequences, social security patterns, and API secrets (such as OpenAI, Google, or GitHub tokens) on-device, returning both masked text and a structured redaction summary so no confidential string is written to smartmeet.db.

Across every downstream extraction stage, each agent appends concise human-readable reasoning notes into the task's ai_reason attribute while preserving the exact originating transcript sentence inside origin_transcript_quote. Carrying these provenance fields inside the typed response allows the Human Approval Portal to perform instant click-to-highlight verification without recomputing matches on the client.

## 7.3 Human-in-the-Loop Verification Portal Module

The Human Approval Portal (HumanApprovalModal.tsx) acts as the mandatory quality gate between AI extraction and permanent task storage. Rather than silently writing unverified action items to the database, this module presents a split-screen workspace with the meeting summary, speaker talk-time bars, explainable Health Score breakdown, and editable draft tasks on one side, and the full searchable transcript on the other.

Clicking any candidate task automatically scrolls to and highlights the exact verbatim sentence in the transcript where the commitment was spoken, alongside the matched rule trace and confidence score. Reviewers can update titles, assignees, ISO deadlines, priorities, or estimated effort hours inline, remove unnecessary drafts, add missed tasks manually, download the formatted Markdown brief, or copy a Slack/Email digest before clicking Approve to commit verified records into SQLite.

Visual confidence badges and warning pills immediately draw attention to edge cases (such as tasks missing an explicit deadline 'TBD' or matching an unresolved commitment from an earlier sprint) so leads can resolve ambiguity in seconds before committing tasks to the active sprint board. The live split-screen output of this portal is presented in Chapter 10 (Fig 10.2).

## 7.4 Real-Time Execution Board and Workload Balancer Module

Approved tasks flow directly into the Execution Board (TaskBoard.tsx), which closes the post-meeting follow-through loop inside the same application. The module provides a four-column HTML5 drag-and-drop Kanban board (Pending, In Progress, Blocked, and Completed) backed live by SQLite, paired with an execution score banner explaining how overall sprint progress is computed.

Each task card displays priority, owner, normalized ISO deadline, estimated effort hours, dependency badges, and interactive persisted checklist subtasks that users can check off or extend directly on the card. Users can filter by owner, priority, status, or keyword, toggle into a real date-bucketed Timeline view (Overdue, Due Today, Tomorrow, This Week, Later), export open deadlines to an iCalendar (.ics) file, or inspect an immutable Audit Drawer showing every historical status and reassignment change. Above the board, the Team Capacity and Workload Balancer tracks open effort hours against a 16-hour sprint limit and highlights overloaded engineers with a one-click auto-rebalance trigger, as illustrated in Chapter 10 (Fig 10.3).

## 7.5 Cross-Meeting Memory, Knowledge Graph and Decision Lifecycle Module

The Cross-Meeting Memory module (CrossMeetingIntelligence.tsx and KnowledgeGraph.tsx) prevents teams from treating every call as an isolated event. At the top of the workspace, Project DNA summarizes the latest health score, decision stability percentage, highest-risk recurring blocker, and most heavily loaded teammate across all indexed sessions.

The module automatically highlights live semantic recall matches between meetings using token similarity and provides one-click Decision Reuse counters. A dedicated Decision Lifecycle Registry lets leads advance tracked decisions across Proposed, Approved, Implemented, Verified, and Changed states. Below the registry, a recurring blocker tracker flags risks that reappear across consecutive sprints, an AI Next Sync Agenda panel drafts prioritized talking points for the upcoming call, an interactive SVG Knowledge Graph visualizes entity links across meetings, people, tasks, decisions, and risks, and a Meeting Diff view compares any two archived meetings side by side. The rendered memory workspace output is displayed in Chapter 10 (Fig 10.4).

## 7.6 Productivity Analytics, Reminder Scheduler, Webhooks and AI Copilot Module

The Productivity Analytics module (AnalyticsPanel.tsx) gives managers an immediate visual view of team execution without relying on bulky third-party charting packages. It renders zero-dependency SVG visualizations including a Task Status Distribution donut chart, a longitudinal Meeting Health Trend bar chart, and Owner Workload versus Capacity bars, alongside per-member Accountability Scorecards and cumulative meeting cost and ROI summaries.

Integrated inside this workspace are the SQLite-backed Automated Reminder Scheduler (allowing teams to queue and send Slack or Email reminders with live delivery timestamps), CSV and JSON data exports, and the Settings and Integrations modal for configuring SSRF-guarded Slack, Discord, and Microsoft Teams webhooks. Accessible from any screen via Cmd+J, the AI Execution Copilot (AiExecutionCopilot.tsx) answers natural-language operational questions directly from live SQLite tables and surfaces executable one-click buttons to reassign overloaded tasks, extend overdue deadlines, or queue reminders, alongside Universal Semantic Search (Cmd+K). The complete visual output of the Analytics dashboard and AI Copilot is presented in Chapter 10 (Fig 10.5).

## 7.7 Pre-Meeting Brief, Search, Settings and Security Guardrails Module

Supporting the core five-tab workflow are three cross-cutting utility modals accessible from the global navigation header: the Pre-Meeting Brief modal (PreMeetingBriefModal.tsx), Universal Semantic Search (MeetingSearchModal.tsx, shortcut Cmd+K), and the Engine Settings and Integrations panel (SettingsIntegrationsModal.tsx). Before joining a scheduled sync, users generate an instant Pre-Meeting Brief that pulls open overdue tasks, unresolved recurring blockers, and relevant prior decisions from SQLite into a concise agenda card.

Universal Semantic Search indexes meetings, verbatim transcripts, tracked decisions, and Kanban tasks simultaneously, letting team members locate historical technical rationale in milliseconds and jump directly to the corresponding tab. Inside Settings and Integrations, administrators configure default currency and hourly rates, toggle automatic PII redaction (privacy_guard.py), optionally attach a local Ollama or Gemini/OpenAI enhancer, and register Slack, Discord, or Microsoft Teams webhooks protected by WebhookDispatcher's URL and cloud-metadata SSRF validator.

Tying the entire interface together are the persistent navigation shell (Header.tsx) and non-blocking notification layer (Toast.tsx). The top bar guides users cleanly across all five stages (Capture, Approval, Board, Memory, Analytics) with live task counters, a real-time backend SQLite heartbeat badge, one-click Warm Parchment Light and Obsidian Dark theme switching, and direct keyboard triggers for Universal Search (Cmd+K) and the AI Execution Copilot (Cmd+J).

Cross-Module State Synchronization: The top-level React container (App.tsx) maintains unified state handlers across all seven modules so mutations in one tab immediately propagate throughout the workspace. Approving draft items in the Human Verification Portal automatically refreshes active Kanban counts in the navigation badge, updates Knowledge Graph entity relationships, recalculates per-engineer Accountability Scorecards, and populates open calendar export targets without requiring manual browser reloads.

Fault Isolation and Offline Resilience: Every API request dispatched from these modules passes through timeout-guarded helpers in frontend/src/services/api.ts. If the local Uvicorn service restarts momentarily or an optional cloud enhancer times out, non-blocking toast alerts report the exact status while preserving unsaved transcript text and shorthand host notes inside client memory.

# CHAPTER 8: TESTING

Software testing verifies that every component of SmartMeet AI meets its functional and non-functional requirements and handles edge cases gracefully before deployment. Testing is designed to expose defects across natural language extraction rules, database transactions, API schemas, WebSocket streams, and frontend interactions so the platform remains dependable during live meetings.

## 8.1 Types of Testing

### 8.1.1 Unit Testing

Unit testing examines individual backend modules in isolation before integrating them into the full pipeline. Automated checks in test_demo.py verify SpeechAgent subtitle cleanup, IntentClassifier greeting rejection and plural risk regex matching, ActionAgent verb-object extraction, OwnerAgent five-rule disambiguation, DeadlineAgent ISO date resolution, PrivacyGuard regex redaction, and WebhookDispatcher SSRF IP filtering.

### 8.1.2 Integration Testing

Integration testing validates the interaction between the FastAPI gateway, MultiAgentOrchestrator, SQLite persistence engine, and CopilotAgent. The automated integration suite in test_api.py exercises all core API endpoints, including orchestration with host shorthand notes, human task approval, Kanban status transitions, decision lifecycle updates, knowledge graph construction, meeting diff comparison, accountability analytics, pre-meeting briefs, and live WebSocket telemetry.

### 8.1.3 System Testing

System testing evaluates the complete deployed stack (React 18 SPA, FastAPI backend, SQLite database, and Chrome Manifest V3 extension) under realistic end-to-end user scenarios. Full walkthroughs confirm smooth progression from Capture Studio ingestion to Human Approval, Kanban drag-and-drop updates, Cross-Meeting Memory inspection, Analytics rendering, and Copilot rebalancing.

### 8.1.4 Functional Testing

Functional testing validates user-facing forms, navigation tabs, theme switching, file uploads (.vtt, .srt, .txt), exports (.md, .ics, CSV, JSON), search shortcuts (Cmd+K), and Copilot shortcuts (Cmd+J) against expected outputs while verifying clear error responses for malformed inputs.

### 8.1.5 Test Cases


**Table 8.1: Functional and Integration Test Cases**

| TC-ID | Test Case Name | Test Input / Action | Expected Result | Status |
| --- | --- | --- | --- | --- |
| TC-001 | Health & DB Connectivity | GET /api/health | HTTP 200; live SQLite status & version returned | Pass |
| TC-002 | Greeting & Chatter Filtering | Transcript with 'Good morning team' & filler words | Classified as noise; zero false tasks created | Pass |
| TC-003 | Assigner vs. Owner Cascade | 'Alex: Rahul, please verify staging by Friday' | Owner=Rahul, Assigner=Alex (not Alex as owner) | Pass |
| TC-004 | Dynamic ISO Deadline | Relative dates ('tomorrow', 'by Friday', 'EOW') | Normalized to exact ISO-8601 calendar dates | Pass |
| TC-005 | Local PII Privacy Shield | Transcript with email, phone & API token + redact=true | Sensitive fields masked; redaction counts returned | Pass |
| TC-006 | Host Shorthand Note Fusion | POST /api/orchestrate with human_notes bullets | Shorthand focus directly fused into summary | Pass |
| TC-007 | HITL Approval Commit | Edit draft owner/date & POST /api/tasks/approve | Verified meeting, tasks & decisions saved in SQLite | Pass |
| TC-008 | Kanban Status & Audit Trail | Drag card Pending -> In Progress -> Completed | Status persisted; immutable audit event logged | Pass |
| TC-009 | Cross-Meeting Knowledge Graph | GET /api/memory/graph across archived meetings | Typed nodes & edges returned (26 nodes, 60 edges) | Pass |
| TC-010 | Side-by-Side Meeting Diff | GET /api/meetings/compare?a=1&b=2 | Health delta, new risks & resolved tasks computed | Pass |
| TC-011 | WebSocket Live Coach HUD | Stream transcript turns to /ws/live-meeting | Live burn-rate cost & dominance alerts pushed | Pass |
| TC-012 | AI Copilot 1-Click Rebalance | Ask 'Who is overloaded?' & trigger rebalance | Task moved from >16h owner to least-loaded peer | Pass |
| TC-013 | SSRF Webhook Guard | POST /api/webhooks with http://169.254.169.254 | Rejected with HTTP 400 SSRF metadata block | Pass |
| TC-014 | Markdown & iCalendar Export | GET export/markdown & GET /api/tasks/export/ics | Valid .md brief & RFC 5545 .ics calendar file | Pass |

Table 8.1 summarizes fourteen representative test cases (TC-001 through TC-014) covering pipeline accuracy, privacy redaction, human approval, relational memory, live WebSocket telemetry, Copilot interventions, and security checks. All fourteen test cases executed cleanly against the live FastAPI and SQLite backend and passed without defects.

### 8.1.6 Automated Test Suite Coverage and Regression Verification

To guarantee consistent quality across iterative feature updates, SmartMeet AI maintains two repeatable automated test scripts inside backend/: test_demo.py (targeting individual NLP agent rules and Copilot queries directly in memory) and test_api.py (exercising nine full-stack integration suites over FastAPI TestClient and live WebSocket frames).

During Phase II testing, automated regression checks caught and permanently prevented three subtle defects: (1) missing Optional type imports and regex character-class typos in early extraction helpers, (2) plural risk phrasing such as 'timeouts' and 'memory spikes' bypassing singular blocker patterns in intent_classifier.py, and (3) verifying that private host shorthand bullets merge naturally into the synthesized executive brief without duplicating verbatim lines. Re-running both scripts after every update confirms 100 percent pass rates across all nine integration suites before release.

### 8.1.7 Edge-Case, Privacy and Security Verification

Beyond happy-path functional workflows, SmartMeet AI was explicitly stress-tested against malformed transcript inputs, sensitive data leakage scenarios, outbound network abuse attempts, and real-time streaming edge cases to ensure dependable behavior in realistic engineering environments.

Input Robustness and Parsing Edge Cases: Automated checks feed empty strings, subtitle files with non-standard WebVTT header notes, multi-line SubRip cue blocks, consecutive duplicate streaming captions, and decimal-rich technical statements ('96.5% accuracy', 'v4.0 rollout', 'HTTP 400') into SpeechAgent and ActionAgent. In every case, decimal tokens remain intact, duplicate incremental caption fragments collapse cleanly, and empty or greeting-only transcripts return valid structured JSON payloads with zero phantom tasks.

On-Device Privacy Redaction Testing: Suite 2 of test_api.py submits transcripts containing realistic synthetic emails, phone numbers, 16-digit payment card numbers, SSN patterns, and API tokens (sk-..., AIza..., ghp_...) to POST /api/privacy/preview and POST /api/orchestrate with redact_pii enabled. Assertions verify that every sensitive pattern is masked into typed placeholders ([REDACTED_EMAIL], [REDACTED_API_KEY], etc.), itemized counts match exactly, and zero unmasked secrets reach SQLite.

Outbound SSRF Defense and Audit Integrity: Suite 8 submits blocked cloud-metadata addresses (http://169.254.169.254/latest/meta-data/, http://metadata.google.internal) and unsupported schemes (ftp://, file://) to POST /api/webhooks, confirming immediate HTTP 400 rejection by WebhookDispatcher. Simultaneously, Suites 5 and 9 verify that Kanban drag-and-drop transitions and Copilot workload reassignments append immutable timestamped records to audit_log_json while WebSocket /ws/live-meeting streams handle rapid caption bursts and clean socket disconnects without leaking server state.

Chrome Extension DOM Selector Resilience Testing: Because video conferencing clients update obfuscated CSS class names periodically, extension/content.js was tested against both current Google Meet Live Caption containers and simulated legacy container markup. Multi-selector fallback resolution combined with Set-based prefix deduplication confirmed that rapid word-by-word caption updates emit only clean, settled speaker utterances to POST /api/live-captions without flooding FastAPI.

Cross-Meeting Memory, Knowledge Graph and Meeting Diff Verification: Suite 6 validates GET /api/memory/graph and GET /api/meetings/compare against the seeded four-meeting sprint history plus newly approved sessions. Automated assertions confirm non-empty node and edge lists (26 nodes and 60 edges on the baseline sprint dataset), accurate recurring blocker counts across consecutive sprints, and valid health-score deltas when comparing any two archived meetings.

Export Format Conformance Verification: Download routes were verified for strict standards compliance: GET /api/meetings/{id}/export/markdown outputs clean GitHub-flavored Markdown with headings, executive brief, decisions, and action tables; GET /api/tasks/export/ics outputs valid RFC 5545 VCALENDAR/VEVENT blocks importable into Google Calendar and Outlook; and Analytics exports generate well-formed RFC 4180 CSV and UTF-8 JSON archives.

Frontend Build, Type-Safety and UI Verification: Running TypeScript compilation and Vite production bundling (npm run build) confirmed zero compiler errors and produced a compact 88.08 KB gzipped JavaScript bundle and 1.72 KB gzipped CSS bundle. Manual verification across Chrome and Edge confirmed responsive split-screen scrolling, clean contrast across both Warm Parchment Light and Obsidian Dark themes, and working keyboard shortcuts (Cmd+K and Cmd+J).

# CHAPTER 9: RESULTS AND DISCUSSION

### 9.1 Deterministic Pipeline Speed and Zero-Cost Local Execution

End-to-end benchmarking on standard laptop hardware confirmed that SmartMeet AI's multi-agent pipeline completes full normalization, intent routing, action and owner extraction, deadline resolution, deduplication, cross-meeting recall, and health/ROI scoring in well under 500 milliseconds for a typical 30-to-60-line meeting transcript. Local SQLite read and write queries execute in under 10 milliseconds, and the production React/TypeScript frontend compiles with zero TypeScript errors into a compact 88.08 KB gzipped JavaScript bundle and 1.72 KB gzipped CSS stylesheet in under one second.

### 9.2 Noise Reduction, Ownership Clarity and Human Verification Trust

Placing the priority-ordered eight-class intent classifier ahead of task extraction eliminated greeting and casual banter pollution across test transcripts. The five-rule owner disambiguation cascade accurately separated managers delegating work from engineers owning deliverables, while anchored calendar arithmetic converted informal deadlines into unambiguous ISO-8601 dates. Equally important, the split-screen Human-in-the-Loop verification portal allowed reviewers to audit verbatim source quotes and extraction traces in seconds before committing tasks, substantially improving trust compared to auto-populated AI task lists.

### 9.3 Cross-Meeting Recall, Knowledge Graph and Blocker Visibility

Evaluating the seeded four-meeting sprint history demonstrated that SmartMeet AI reliably links related discussions across weeks. The Knowledge Graph builder produced a connected relational map of 26 typed entities and 60 semantic edges across archived meetings, engineers, tasks, decisions, and risks. Recurring infrastructure blockers, such as database failover latency surfacing across consecutive sprints, were automatically flagged with timelines and injected into the auto-drafted Next Sync Agenda and Pre-Meeting Brief, preventing repeated blind spots.

### 9.4 Workload Balancing, Meeting ROI and Privacy Protection

Live accountability analytics computed realistic cumulative meeting salary costs ($634.67 across archived sprint syncs), an average Meeting ROI score of 82, and per-member delivery scorecards across all active engineers. When sprint workload exceeded the 16-hour threshold for an overloaded teammate, both the Kanban capacity banner and the SQLite-grounded AI Copilot surfaced immediate one-click rebalancing recommendations and logged every reassignment cleanly. Finally, verification confirmed that the local PII Privacy Shield masks emails, phone numbers, and API credentials before persistence, and SSRF protection blocks unsafe private or loopback webhook URLs.

### 9.5 User Experience Ergonomics, Visualization Clarity and Export Portability

Evaluating usability across both Warm Parchment Light and Obsidian Dark themes confirmed that rendering all charts and the interactive Knowledge Graph in native SVG eliminates third-party rendering lag while keeping labels sharp on high-DPI displays. Every core workflow (from uploading a transcript to verifying quotes, dragging Kanban tasks, exporting RFC 5545 .ics calendar deadlines, or running Copilot workload rebalancing) completed within one to two clicks with immediate toast confirmations and live SQLite synchronization.


**Table 9.1: Measured System Performance and Verification Metrics**

| Evaluation Metric | Target Specification | Measured Result | Verification Source |
| --- | --- | --- | --- |
| Multi-Agent Pipeline Latency | < 500 ms per meeting | ~120–350 ms local CPU | test_demo.py & API logs |
| SQLite Query & Commit Time | < 10 ms local CRUD | < 5 ms average | test_api.py integration run |
| Frontend Production Bundle | < 100 KB gzipped JS | 88.08 KB JS / 1.72 KB CSS | Vite 5 production build |
| TypeScript Compilation Errors | 0 build errors | 0 errors (938 ms build) | tsc & npm run build |
| Backend API & Table Coverage | Full REST + WS + DB | 43 routes / 6 SQLite tables | main.py & database.py |
| Knowledge Graph Density (Seed) | Connected entity map | 26 nodes, 60 edges | GET /api/memory/graph |
| Automated Test Suite Pass Rate | 100% pass across suites | 9/9 integration suites passed | test_api.py & test_demo.py |
| Mandatory Cloud API Cost | $0 local-first default | $0.00 (100% local default) | Architecture & network trace |

Overall, the measured results validate that a carefully designed deterministic multi-agent architecture, paired with mandatory human oversight and relational SQLite memory, delivers fast, explainable, and privacy-preserving meeting execution tracking suitable for real engineering teams.

![Fig 9.1 Measured Local Processing Latency and Verified Quality Profile](report_diagrams/fig9_1_performance_benchmark.png)

*Fig 9.1 Measured Local Processing Latency and Verified Quality Profile*

From Fig 9.1, every local processing stage stays well below the 500 ms latency target, while automated integration testing achieves a 100 percent pass rate alongside an 88.1 KB gzipped JavaScript bundle.

### 9.6 Qualitative Observations from Simulated Sprint Reviews

During structured sprint evaluation walkthroughs across realistic sprint planning, release war-room, and architecture review transcripts, participants consistently noted two practical advantages. First, split-screen click-to-trace highlighting in the Human Approval Portal reduced post-meeting verification time to under two minutes because leads could confirm exact wording without scrubbing through audio recordings. Second, visualizing speaker talk-time bars alongside open effort hours exposed quiet team members and hidden workload bottlenecks immediately rather than weeks later during sprint retrospectives.

### 9.7 Explainable Health Score and CHBAE ROI Case Analysis

Evaluating the seeded four-meeting sprint history highlighted how quantitative scoring makes meeting hygiene concrete. Focused sprint reviews with balanced participation across four engineers, documented architectural decisions, and clear owners achieved Meeting Health Scores between 88 and 94 alongside 'High-Value Sync' CHBAE verdicts. Conversely, simulated status-heavy check-ins containing zero decisions and one dominant speaker dropped cleanly below 60, immediately triggering an actionable 'Could Have Been an Email' advisory with itemized point deductions that managers could inspect transparently.

### 9.8 Frontend Bundle Efficiency and Cross-Browser Ergonomics

Benchmarking the production Vite 5 build confirmed that implementing charts and the interactive Knowledge Graph in native SVG kept the entire React 18 TypeScript bundle to 88.08 KB gzipped JS and 1.72 KB gzipped CSS with zero TypeScript compiler errors. Both Warm Parchment Light and Obsidian Dark themes maintained crisp label contrast across 1080p and high-DPI laptop screens, while keyboard shortcuts (Cmd+K for Universal Search and Cmd+J for AI Execution Copilot) kept navigation responsive during live demonstrations.

### 9.9 Comparison Against Cloud-Only Commercial Workflows

Compared with commercial transcription assistants that depend on cloud LLM APIs for every meeting, SmartMeet AI achieved predictable sub-500 ms local processing with zero per-seat token cost and complete data locality. Whereas passive note-taking apps end their workflow once a summary document is emailed, uniting human approval, Kanban subtasks, recurring blocker memory, and one-click Copilot rebalancing inside one local SQLite workspace directly eliminated the manual copy-paste step where most verbal commitments are lost.

## 9.10 Course Outcomes, Program Outcomes, SDG and SWOT Evaluation

In accordance with VTU and NBA outcome-based education (OBE) guidelines for Project Phase II in the Department of Information Science and Engineering, this section summarizes SmartMeet AI's alignment with Course Outcomes, Program Outcomes, Sustainable Development Goals, and overall project evaluation.

### Course Outcomes (CO1 to CO5) Achieved

Throughout Project Phase II, all five course outcomes were systematically fulfilled. The team formulated the Meeting-to-Execution Gap and reviewed 18 peer-reviewed research papers spanning meeting corpora, dialogue summarization, temporal grounding, and human-in-the-loop multi-agent systems (CO1), designed a modular four-tier local-first architecture over 14 specialized backend modules and SQLite persistence (CO2), implemented full-stack software across Python 3.11, FastAPI, Pydantic v2, React 18, TypeScript 5, Vite 5, and Chrome Manifest V3 (CO3), validated reliability via nine automated integration and WebSocket suites alongside local PII redaction and SSRF defenses (CO4), and upheld transparent engineering ethics, Git version control, and IEEE technical documentation (CO5).

### Program Outcomes (POs) and Program Specific Outcomes (PSOs) Alignment

The project directly strengthens core engineering knowledge and problem analysis (PO1, PO2) by applying deterministic NLP, temporal arithmetic, and graph modeling to resolve ownership confusion and blocker loss. Designing a zero-lock-in typed full-stack application fulfills modern solution design and tool proficiency (PO3, PO5), while local SQLite storage, PII protection, and mandatory Human-in-the-Loop approval advance workplace privacy and ethical governance (PO6, PO8). Collaborative repository management, structured reporting, and sprint execution design align with teamwork, communication, project management, and departmental software and analytics outcomes (PO9–PO12, PSO1, PSO2).

### Alignment with Sustainable Development Goals (SDGs)

SmartMeet AI contributes practically to three United Nations Sustainable Development Goals. It supports Decent Work and Economic Growth (SDG 8) by cutting unproductive meeting overhead, surfacing hidden engineer overload above the 16-hour threshold, and raising execution clarity across hybrid teams. It advances Industry, Innovation and Infrastructure (SDG 9) by demonstrating CPU-efficient local multi-agent AI that lowers compute energy and operating costs compared to cloud GPU inference, and encourages Responsible Consumption and Production (SDG 12) through paperless meeting governance and elimination of redundant cloud compute cycles.

### SWOT Analysis of SmartMeet AI

The platform's primary strengths include sub-second local deterministic processing, zero mandatory cloud API fees, strict Human-in-the-Loop verbatim quote traceability, integrated Kanban tracking, relational Knowledge Graphs, and on-device PII protection. Current weaknesses stem from live browser caption capture targeting Google Meet and occasional manual approval edits when speakers use highly idiomatic slang outside the curated pattern bank. Key opportunities lie in growing enterprise demand for privacy-compliant on-premise assistants, local Ollama model integration, and two-way synchronization with Jira, Linear, and GitHub Issues, while primary threats involve periodic DOM changes by conferencing vendors and rapid feature expansion by commercial SaaS tools.

### Quantitative Verification and Institutional Readiness

Measured Phase II outcomes confirm 120 to 350 ms end-to-end local latency against a 500 ms target, sub-5 ms SQLite CRUD queries, an 88.08 KB gzipped frontend bundle with zero TypeScript errors, a 26-node and 60-edge baseline Knowledge Graph, and a 100 percent pass rate across all nine automated integration and WebSocket suites. Separating deterministic rule extraction from mandatory human approval proved both transparent and dependable, making the platform immediately practical for academic capstone teams, departmental review panels, and small-to-medium software engineering squads seeking privacy-respecting execution tracking without recurring SaaS costs.

### Engineering Lessons Learned During Phase II

Building and validating SmartMeet AI reinforced three practical software engineering lessons. First, decomposing meeting intelligence into small, independently testable modules (intent filtering, owner disambiguation, deadline arithmetic, and validation) made debugging transparent and kept false-positive tasks out of sprint boards. Second, pairing automated extraction with split-screen verbatim quote tracing earned substantially higher reviewer confidence than silent auto-creation. Third, rendering charts and graphs in native SVG over embedded SQLite storage eliminated heavy cloud dependencies while keeping local response times instantaneous.

### Long-Term Maintainability and Extensibility Evaluation

Because backend routes, agent contracts, database helpers, React components, and Chrome extension scripts follow strict typing and modular directory boundaries, future contributors can add Zoom or Microsoft Teams caption adapters, local Faster-Whisper audio diarization, or PostgreSQL multi-tenant storage without redesigning core business logic. Automated regression suites (test_demo.py and test_api.py) provide an immediate safety net whenever new regex rules, analytics metrics, or webhook integrations are introduced.

# CHAPTER 10: SCREENSHOTS

This chapter presents verified application screenshots captured directly from the running SmartMeet AI React 18 and FastAPI web platform across all five operational stages: multi-modal capture, human-in-the-loop verification, Kanban execution tracking, cross-meeting organizational memory, and productivity analytics with the AI Execution Copilot.

## 10.1 Capture Studio and Live Transcription

Fig 10.1 shows the Capture Studio workspace when an engineering sprint sync transcript is loaded inside SmartMeet AI. The top navigation bar presents the five guided workflow tabs alongside live task counts, theme controls, Universal Search (Cmd+K), and the AI Execution Copilot trigger (Cmd+J). Inside the main workspace, live signal counters continuously update as transcript lines arrive, displaying active line count, detected decisions, candidate tasks, flagged risks, and open questions before orchestration begins.

![Fig 10.1 Capture Studio and Live Transcription Screenshot](report_screenshots/01_capture_studio.png)

*Fig 10.1 Capture Studio and Live Transcription Screenshot*

As seen in Fig 10.1, the Capture Studio cleanly unifies one-click sprint scenarios, drag-and-drop file upload (.vtt, .srt, .txt, .md), Speaker Studio microphone dictation, host shorthand note controls, and the live backend SQLite heartbeat badge in one screen.

## 10.2 Human-in-the-Loop Verification Portal

Immediately after executing pipeline analysis, SmartMeet AI displays the unapproved draft inside the split-screen Human-in-the-Loop Verification Portal shown in Fig 10.2. At the top of the portal, the system renders the synthesized executive summary fused with host shorthand notes, the itemized Meeting Health Score, speaker talk-time equity bars, and categorized lists of decisions, completed milestones, and risks.

Rather than forcing reviewers to trust opaque extractions blindly, each draft task card exposes editable inputs for task title, resolved owner, anchored ISO calendar deadline, priority tier, and estimated sprint effort hours alongside confidence badges and cross-meeting duplicate alerts.

![Fig 10.2 Human-in-the-Loop Verification Portal Screenshot](report_screenshots/02_human_approval_portal.png)

*Fig 10.2 Human-in-the-Loop Verification Portal Screenshot*

From Fig 10.2, clicking any extracted candidate task automatically scrolls and highlights its verbatim source sentence inside the right-hand transcript pane while displaying the matched owner and deadline rule trace. Reviewers can modify fields inline, remove false positives, download the Markdown executive brief, or copy a Slack/Email digest before clicking Approve to commit verified records atomically into SQLite.

## 10.3 Real-Time Execution Board and Workload Balancer

Once the reviewer clicks Approve, verified tasks commit atomically to smartmeet.db and populate the four-column Execution Board shown in Fig 10.3. The top execution score bar calculates sprint completion dynamically while the Team Capacity banner sums open effort hours per engineer against the 16-hour sprint limit and highlights overloaded members with an actionable rebalance trigger.

Users can drag cards directly between Pending, In Progress, Blocked, and Completed columns, toggle into the date-bucketed Timeline view (Overdue, Due Today, Tomorrow, This Week, Later), filter by owner or priority, and inspect an immutable per-task Audit Drawer.

![Fig 10.3 Real-Time Execution Board and Workload Balancer Screenshot](report_screenshots/03_execution_board_kanban.png)

*Fig 10.3 Real-Time Execution Board and Workload Balancer Screenshot*

From Fig 10.3, every Kanban card displays priority badges, resolved assignee, anchored ISO-8601 deadline, effort hours, dependency links, and interactive checklist subtasks persisted in SQLite. Whenever an engineer crosses the 16-hour threshold, the capacity banner flags the overload immediately and enables one-click task rebalancing alongside native iCalendar (.ics) export.

## 10.4 Cross-Meeting Memory and Decision Lifecycle

Across multiple archived sprints, SmartMeet AI renders the longitudinal Cross-Meeting Memory Hub shown in Fig 10.4. The Project DNA summary surfaces overall decision stability, highest-risk recurring infrastructure blockers, and cumulative workload alerts, followed by semantic recall matches with one-click Decision Reuse counters and the interactive five-state Decision Lifecycle registry.

Below the lifecycle registry, engineers can switch between the typed SVG Knowledge Graph (26 nodes and 60 edges on the baseline sprint dataset), side-by-side Meeting Diff comparisons showing health deltas and resolved tasks, and the searchable historical meeting archive.

![Fig 10.4 Cross-Meeting Memory and Decision Lifecycle Screenshot](report_screenshots/04_cross_meeting_memory.png)

*Fig 10.4 Cross-Meeting Memory and Decision Lifecycle Screenshot*

From Fig 10.4, the Memory Hub turns isolated meeting minutes into structured institutional memory by tracking decisions from Proposed through Verified, escalating blockers that reappear across consecutive sprints, and auto-drafting a prioritized Next Sync Agenda before the next call begins.

## 10.5 Productivity Analytics and AI Execution Copilot

Fig 10.5 captures the Productivity Analytics Dashboard alongside the slide-over AI Execution Copilot (Cmd+J). On the left, zero-dependency native SVG charts render task status distribution, historical meeting health trends, and owner capacity usage above the persistent SQLite Reminder Scheduler, Accountability Scorecards, and CSV/JSON export controls.

Because every chart is rendered natively in lightweight SVG without external visualization libraries, updates remain crisp across high-DPI screens and synchronize instantly whenever tasks move on the Execution Board.

![Fig 10.5 Productivity Analytics Dashboard and AI Copilot Screenshot](report_screenshots/05_analytics_and_copilot.png)

*Fig 10.5 Productivity Analytics Dashboard and AI Copilot Screenshot*

From Fig 10.5, the SQLite-grounded AI Copilot answers operational workload questions in real time without cloud hallucinations and exposes direct one-click intervention buttons to rebalance pending tasks, nudge overdue owners, and log every action cleanly in the audit trail.

## 10.6 Summary of Verified Application Screens

Together, the five verified application screenshots presented in Fig 10.1 through Fig 10.5 demonstrate full visual continuity across every stage of the SmartMeet AI workflow. Starting from multi-modal ingestion and live signal counters in the Capture Studio, meeting dialogue transitions smoothly into split-screen verbatim quote verification inside the Human-in-the-Loop Portal before any commitment enters the persistent database.

Once approved, verified tasks populate the four-column Kanban Execution Board with live 16-hour workload capacity monitoring, enrich the longitudinal Cross-Meeting Memory Hub with decision lifecycles and recurring blocker timelines, and feed native SVG productivity visualizations alongside the SQLite-grounded AI Execution Copilot. Across all five screens, responsive navigation tabs, consistent status badges, Warm Parchment Light and Obsidian Dark themes, and keyboard shortcuts (Cmd+K and Cmd+J) keep end-to-end sprint tracking intuitive and fast.

Every visual component captured in these screenshots connects directly to the local FastAPI backend and auto-migrating SQLite database without external cloud dependencies, confirming that teams can move from live spoken capture to audited sprint execution and organizational memory inside one consistent interface.

# CHAPTER 11: CONCLUSION AND FUTURE WORK

## 11.1 Conclusion

SmartMeet AI successfully demonstrates a practical, transparent, and local-first solution to the persistent Meeting-to-Execution Gap faced by software engineering and enterprise teams. By moving beyond passive speech transcription and generic black-box summaries, the platform unites live Google Meet caption capture, browser microphone dictation, local PII protection, deterministic multi-agent natural language extraction, mandatory Human-in-the-Loop verification, drag-and-drop Kanban execution tracking, cross-meeting organizational memory, and actionable AI Copilot analytics inside one cohesive web application.

Through careful separation of responsibilities across specialized backend modules (SpeechAgent, IntentClassifier, SummaryAgent, ActionAgent, OwnerAgent, DeadlineAgent, PriorityAgent, ValidationAgent, CrossMeetingAgent, MeetingIntelligenceAgent, PrivacyGuard, and CopilotAgent), the platform eliminates greeting noise, accurately distinguishes assigners from owners, grounds relative dates to exact ISO calendar deadlines, and links every task back to its verbatim transcript quote. Automated unit, integration, and WebSocket test suites verify fast sub-second execution, reliable SQLite persistence, SSRF-safe team alerting, and zero mandatory cloud API dependency.

In practical terms, the project confirms that transparent rule-based NLP pipelines strengthened by human verification and relational memory can deliver dependable execution tracking while preserving complete institutional privacy and explainability.

## 11.2 Future Work

While the current Phase II prototype achieves complete end-to-end functionality for local teams and Google Meet workflows, several valuable extensions can further expand its reach in future iterations:

First, extending native live-caption capture beyond Google Meet to support Zoom and Microsoft Teams desktop and web clients would allow mixed-platform organizations to standardize on one execution board.

Second, integrating an optional on-device automatic speech recognition and neural speaker diarization module, such as Faster-Whisper combined with pyannote.audio, would enable direct ingestion of raw MP3, WAV, and MP4 meeting recordings without relying on browser captions.

Third, expanding outbound webhook alerts into full two-way OAuth synchronization with Jira, GitHub Issues, Linear, and Google Calendar would allow tasks updated in external engineering trackers to stay synchronized with SmartMeet AI's Cross-Meeting Memory Hub. Fourth, supporting multi-tenant PostgreSQL deployment with enterprise role-based access control (RBAC), single sign-on (SSO), and formal Precision, Recall, and F1 benchmarking on public annotated corpora such as AMI and QMSum will prepare the platform for large organizations and future academic publication.

Together, these future enhancements preserve SmartMeet AI's local-first, privacy-respecting design philosophy while scaling its explainable execution tracking from agile engineering squads to distributed multi-team enterprises.

# REFERENCES

[1] J. Carletta, S. Ashby, S. Bourban, M. Flynn, M. Guillemot, T. Hain, J. Kadlec, V. Karaiskos, W. Kraaij, M. Kronenthal, G. Lathoud, M. Lincoln, A. Lisowska, I. McCowan, W. Post, D. Reidsma, and P. Wellner, "The AMI meeting corpus: A pre-announcement," in Machine Learning for Multimodal Interaction (MLMI), Lecture Notes in Computer Science, vol. 3869, Springer, 2006, pp. 28–39.

[2] G. Murray, S. Renals, and J. Carletta, "Extractive summarization of meeting recordings," in Proceedings of Interspeech, Lisbon, Portugal, 2005, pp. 593–596.

[3] M. Purver, P. Ehlen, and J. Niekrasz, "Detecting action items in multi-party meetings: Annotation and initial experiments," in Machine Learning for Multimodal Interaction (MLMI), Lecture Notes in Computer Science, vol. 4299, Springer, 2006, pp. 200–211.

[4] P.-Y. S. Hsueh and J. D. Moore, "Automatic decision detection in meeting speech," in Machine Learning for Multimodal Interaction (MLMI), Springer, 2007, pp. 168–179.

[5] S. G. Rogelberg, C. Scott, and J. Kello, "The science and fiction of meetings," MIT Sloan Management Review, vol. 48, no. 2, pp. 18–21, 2007.

[6] N. Garg, B. Favre, K. Riedhammer, and D. Hakkani-Tür, "ClusterRank: A graph based method for meeting summarization," in Proceedings of Interspeech, Brighton, UK, 2009, pp. 1499–1502.

[7] J. Strötgen and M. Gertz, "HeidelTime: High quality rule-based extraction and normalization of temporal expressions," in Proceedings of the 5th International Workshop on Semantic Evaluation (SemEval), 2010, pp. 321–324.

[8] A. X. Chang and C. D. Manning, "SUTime: A library for recognizing and normalizing time expressions," in Proceedings of the Eighth International Conference on Language Resources and Evaluation (LREC), Istanbul, Turkey, 2012, pp. 3735–3740.

[9] C. Zhu, R. Xu, M. Zeng, and X. Huang, "A hierarchical network for abstractive meeting summarization with cross-domain pretraining," in Findings of the Association for Computational Linguistics: EMNLP, 2020, pp. 194–203.

[10] H. Bredin, R. Yin, J. M. Coria, G. Gelly, P. Korshunov, M. Lavechin, D. Fustes, H. Titeux, W. Bouaziz, and M.-P. Gill, "pyannote.audio: Neural building blocks for speaker diarization," in Proceedings of IEEE ICASSP, 2020, pp. 7124–7128.

[11] M. Zhong, D. Yin, T. Yu, A. Zaidi, M. Mutuma, R. Jha, A. H. Awadallah, A. Celikyilmaz, Y. Liu, X. Qiu, and D. Radev, "QMSum: A new benchmark for query-based multi-domain meeting summarization," in Proceedings of NAACL-HLT, 2021, pp. 5905–5921.

[12] S. Samrose, D. McDuff, R. Sim, J. Suh, K. Rowan, J. Hernandez, S. Rintel, K. Moynihan, and M. Czerwinski, "MeetingCoach: An intelligent dashboard for supporting effective & inclusive meetings," in Proceedings of the ACM CHI Conference on Human Factors in Computing Systems, 2021, pp. 1–13.

[13] Z. J. Wang, D. Choi, S. Xu, and D. Yang, "Putting humans in the natural language processing loop: A survey," in Proceedings of the First Workshop on Bridging Human-Computer Interaction and Natural Language Processing (EACL), 2021, pp. 47–52.

[14] X. Wu, L. Xiao, Y. Sun, J. Zhang, T. Ma, and L. He, "A survey of human-in-the-loop for machine learning," Future Generation Computer Systems, vol. 135, pp. 364–381, 2022.

[15] V. Rennard, G. Shang, J. Hunter, and M. Vazirgiannis, "Abstractive meeting summarization: A survey," Transactions of the Association for Computational Linguistics (TACL), vol. 11, pp. 861–884, 2023.

[16] J. Liu, C. Deng, Q. Zhang, Q. Chen, and W. Wang, "Meeting action item detection with regularized context modeling," in Proceedings of IEEE ICASSP, Rhodes Island, Greece, 2023, pp. 1–5.

[17] Y. Hu, T. Ganter, H. Deilamsalehy, F. Dernoncourt, H. Foroosh, and F. Liu, "MeetingBank: A benchmark dataset for meeting summarization," in Proceedings of ACL, Toronto, Canada, 2023, pp. 16409–16423.

[18] Q. Wu, G. Bansal, J. Zhang, Y. Wu, B. Li, E. Zhu, L. Jiang, X. Zhang, S. Zhang, J. Liu, A. H. Awadallah, R. W. White, D. Burger, and C. Wang, "AutoGen: Enabling next-gen LLM applications via multi-agent conversation," in Proceedings of COLM, 2024.

# SmartMeet AI: A Local-First Multi-Agent Platform for Explainable Meeting Intelligence and Execution Tracking

Abstract—Synchronous meetings are the main coordination mechanism for software engineering and enterprise teams, yet a large share of verbally agreed commitments is never tracked to completion. Workplace studies report that up to 73 percent of verbal meeting commitments slip once a call ends. Existing cloud meeting assistants focus heavily on speech transcription and generic large language model (LLM) summarization, introducing recurring per-seat token costs, enterprise data-privacy risks, greeting false positives, and frequent confusion between task assigners and responsible owners while treating every meeting in isolation. This paper presents SmartMeet AI, a local-first, full-stack meeting intelligence and execution tracking platform built around a modular multi-agent Natural Language Processing (NLP) pipeline orchestrated over Python FastAPI and backed by an auto-migrating SQLite 3 relational database. Conversations are captured live from Google Meet via a Manifest V3 Chrome extension, recorded via a browser Web Speech Speaker Studio, or imported as VTT/SRT/text transcripts with private host shorthand notes. Before analysis, an on-device PrivacyGuard redacts emails, phone numbers, card digits, SSNs, and API credentials. Specialized agents normalize speech, filter conversational noise through a priority-ordered eight-class intent classifier, extract verb-object deliverables, separate assigners from owners through a five-rule cascade, ground relative deadlines into ISO-8601 calendar dates, compute explainable health and salary burn-rate ROI scores, and build a relational cross-meeting Knowledge Graph. A mandatory Human-in-the-Loop (HITL) verification portal links every candidate task to its verbatim source sentence before persistence to a four-column Kanban board and database-grounded AI Execution Copilot. Automated verification across nine integration suites confirms 120–350 ms local pipeline latency, sub-5 ms SQLite CRUD operations, an 88.08 KB gzipped frontend bundle, zero mandatory cloud API fees, and complete rule-level explainability.

Keywords—Meeting Intelligence, Multi-Agent Pipeline, Deterministic NLP, Intent Classification, Human-in-the-Loop Verification, Knowledge Graph, Execution Tracking, FastAPI, SQLite, React, Chrome MV3.

### I. INTRODUCTION

Modern engineering and product teams depend heavily on synchronous video meetings across Google Meet, Zoom, and Microsoft Teams to plan sprints, evaluate architectural trade-offs, assign ownership, and unblock production issues. Empirical organizational research estimates that knowledge workers spend 15 to 25 percent of their weekly schedule inside meetings, and technical leads spend even more. Yet once a call ends, verbally agreed tasks and architectural rationale frequently disappear into unedited chat logs, personal scratchpads, or sprawling transcripts that participants rarely revisit.

Commercial meeting assistants such as Otter.ai, Fireflies.ai, Fathom, and tl;dv automate speech transcription by deploying virtual meeting bots and passing raw transcripts to cloud LLMs for prose summarization. While helpful for passive reading, purely cloud-LLM pipelines exhibit five structural shortcomings in day-to-day software teams: (1) they stop at static bullet summaries rather than tracking deliverables through Kanban execution; (2) generic prompting leaks casual greetings and conversational banter into task lists while confusing the delegating manager with the actual task owner; (3) temporal expressions such as 'by Friday' or 'end of week' remain ungrounded text strings rather than ISO calendar dates; (4) each call is processed in isolation without cross-meeting decision lifecycles or recurring blocker detection; and (5) streaming confidential source-code or client discussions to external APIs creates privacy, compliance, and recurring subscription barriers.

To bridge this Meeting-to-Execution Gap, this paper presents SmartMeet AI, a local-first, full-stack multi-agent platform and Chrome extension. The key contributions of this work are: (i) an explicit, priority-ordered eight-class intent classifier placed ahead of task extraction to eliminate greeting noise; (ii) a five-rule owner disambiguation cascade paired with anchored ISO-8601 deadline normalization; (iii) a mandatory split-screen Human-in-the-Loop (HITL) verification gate preserving verbatim quote provenance and extraction traces; (iv) a stateful six-table SQLite organizational memory engine supporting typed Knowledge Graphs, side-by-side meeting diffs, explainable Health/CHBAE ROI scoring, and one-click workload rebalancing; and (v) an on-device PII redaction shield and SSRF-validated webhook dispatcher requiring zero mandatory external LLM APIs.

### II. RELATED WORK

Research in automated meeting understanding spans five closely linked domains: meeting corpus construction, extractive and abstractive summarization, structured action and decision detection, conversational analytics, and human-in-the-loop multi-agent systems.

Early multimodal work on the AMI Meeting Corpus [1] demonstrated that multi-party meeting speech is markedly more fragmented, disfluent, and distributed across speakers than written news text. Extractive summarization studies on meeting recordings [2] showed that raw term frequency is easily distorted by conversational filler and requires structural redundancy filtering. Extending graph summarization to noisy ASR text, ClusterRank [6] proved that lightweight lexical similarity graphs remain resilient to transcription noise without heavy GPU models.

On commitment modeling, action-item detection research [3] decomposed meeting commitments into four explicit sub-roles (task description, owner, timeframe, and agreement), establishing that dedicated role detection outperforms flat sentence tagging. Automatic decision detection studies [4] highlighted that decisions comprise under two percent of utterances yet hold disproportionate long-term value. For temporal grounding, HeidelTime [7] and SUTime [8] proved that deterministic, reference-anchored rule taggers deliver high precision, millisecond speed, and full transparency.

In neural and speech processing literature, hierarchical meeting summarization with cross-domain pretraining [9] addressed long-transcript truncation, while neural speaker diarization pipelines such as pyannote.audio [10] improved multi-speaker turn attribution. Query-focused benchmarks like QMSum [11] and agenda-aligned corpora like MeetingBank [17] confirmed that real meetings routinely exceed neural context windows and benefit from targeted operational queries. Surveys on abstractive meeting summarization [15] and context-regularized action detection [16] further noted that neural models still struggle with factual hallucination, speaker misattribution, and cross-meeting amnesia.

Complementing NLP research, organizational studies on meeting science [5] documented the payroll cost of unstructured meetings, interactive analytics systems such as MeetingCoach [12] demonstrated that visualizing speaker talk-time equity improves inclusivity, Human-in-the-Loop NLP and machine learning surveys [13], [14] proved that explainable review gates markedly improve user trust, and multi-agent conversation frameworks like AutoGen [18] highlighted modular multi-agent decomposition. SmartMeet AI unites these findings inside one deployable local-first system.

### III. SYSTEM ARCHITECTURE AND METHODOLOGY

A. Four-Tier Local-First Architecture: SmartMeet AI is structured across four decoupled architectural tiers as shown in Fig. 1: (1) a Multi-Modal Capture and Presentation Layer comprising the React 18 + TypeScript 5 SPA, browser Web Speech Speaker Studio, .vtt/.srt/.txt/.md drag-and-drop ingestion, private host shorthand notes, and a Manifest V3 Google Meet caption scraper; (2) a FastAPI REST and WebSocket Gateway exposing 42 typed HTTP endpoints, a bi-directional /ws/live-meeting Live Coach stream, and SSRF-guarded Slack, Discord, and Microsoft Teams webhooks; (3) a Multi-Agent Intelligence Engine coordinated by MultiAgentOrchestrator across 14 single-responsibility Python modules; and (4) an Auto-Migrating SQLite 3 relational datastore (meetings, tasks, decisions, reminders, webhooks, and webhook_logs) paired with an optional LLMEnhancerAgent adapter (local Ollama, Gemini, or OpenAI) that remains disabled by default for zero cloud dependency.

B. Multi-Modal Ingestion and On-Device PII Redaction: Before any downstream agent inspects raw dialogue, PrivacyGuard optionally scans both the transcript and private host shorthand bullets using five compiled regex classes: API tokens (OpenAI, Gemini, GitHub, Slack, Bearer), email addresses, 16-digit payment cards, SSNs, and international phone numbers. Matched substrings are replaced locally with typed placeholders (e.g., [REDACTED_EMAIL]) and itemized counts are recorded for audit reporting.

C. Speech Normalization and Priority-Ordered Intent Filtering: As depicted in Fig. 2, SpeechAgent removes WebVTT/SRT timestamps, collapses incremental live-caption prefix updates, filters verbal fillers ('um', 'uh'), protects technical decimals (e.g., '96.5%') during clause segmentation, extracts open questions, and calculates per-speaker talk-time percentages. IntentClassifier then evaluates each clause in strict priority order: (1) Questions vs. polite direct requests; (2) Greeting and meta-chatter rejection ('Good morning team', 'Let's review') routed to Discussion so zero false tasks leak downstream; (3) Status updates; (4) Decisions ('freeze features', 'we decided', 'agreed to'); (5) Completed milestones (excluding clauses containing future auxiliaries); (6) Risks and pluralized blockers ('bottlenecks', 'timeouts', 'failover'); and (7) Action directives and follow-ups.

D. Five-Rule Ownership Resolution and Anchored ISO Deadlines: ActionAgent extracts concise Verb + Object deliverables and passes candidate items sequentially through OwnerAgent, DeadlineAgent, PriorityAgent, and ValidationAgent. OwnerAgent distinguishes the assigner (speaker prefix) from the true owner via a five-rule cascade against the detected participant roster: Rule 1 captures direct vocative delegation ('Kevin, please improve...'); Rule 2 maps collective directives ('Everyone...', 'We need to...') to Team; Rule 3 resolves first-person commitments ('I will prepare...') to the speaking participant; Rule 4 matches explicit named assignments ('assign to Priya', 'Rahul will handle') and known participant references; and Rule 5 flags unresolved commitments for HITL review. DeadlineAgent anchors calendar arithmetic to the meeting date, normalizing explicit ISO/named-month dates, relative offsets ('today', 'tomorrow', 'in N days'), and weekday or end-of-week phrases ('by Friday', 'EOW') into canonical YYYY-MM-DD strings. PriorityAgent assigns urgency, effort hours, verification subtasks, and dependencies, while ValidationAgent merges near-duplicate items via token overlap.

E. Cross-Meeting Memory, Knowledge Graph and Health/CHBAE Scoring: CrossMeetingAgent queries archived SQLite records to compute token-set Dice and Jaccard similarity matches (>=25 percent overlap), track five-state decision lifecycles (Proposed, Approved, Implemented, Verified, Changed) with one-click Decision Reuse counters, cluster recurring blockers across sprints, compute side-by-side meeting diffs, and construct a typed Knowledge Graph linking Meeting, Person, Task, Decision, and Risk nodes via OWNED_BY, BLOCKED_BY, and DECIDED_IN edges. Concurrently, MeetingIntelligenceAgent computes an explainable Meeting Health Score (baseline 60, bounded 35–98, with itemized factor points for decisions, owner/date coverage, talk-time equity, and constructive sentiment), estimates payroll burn-rate (attendees x hourly_rate x duration_hours), computes cost per decision and ROI (0–100), and assigns an advisory 'Could Have Been an Email' (CHBAE) verdict whenever high salary cost yields zero decisions.

F. Mandatory Human-in-the-Loop Verification Gate: Rather than auto-populating project boards with unreviewed predictions, all pipeline outputs return as editable drafts inside a split-screen React Verification Portal. Clicking any task card scrolls to and highlights its verbatim source sentence alongside the matched rule trace and confidence score. Only after human review, inline editing, or rejection does POST /api/tasks/approve commit verified records atomically into SQLite.

### IV. IMPLEMENTATION AND SECURITY ARCHITECTURE

The backend is implemented in Python 3.11 with FastAPI, Uvicorn, and Pydantic v2 strict schema validation across 43 custom routes (42 REST + 1 WebSocket). Database persistence resides in database.py over SQLite 3 with an automatic _ensure_columns() migration helper that safely upgrades older database files without data loss while using parameterized queries throughout to prevent SQL injection.

The frontend is built with React 18, TypeScript 5, and Vite 5 across 12 modular components supporting Warm Parchment Light and Obsidian Dark themes. All productivity visualizations (Task Status Donut, Health Trend Bar Chart, Owner Capacity Bars, and interactive Knowledge Graph) are rendered using native SVG with zero heavy charting dependencies, yielding a 938 ms production build with zero TypeScript errors and an 88.08 KB gzipped JavaScript bundle (1.72 KB gzipped CSS).

For live Google Meet sessions, an unpacked Chrome Manifest V3 extension (content.js, background.js, popup) observes multiple resilient Google Meet caption DOM selectors via periodic scanning and prefix deduplication, forwarding clean utterances to POST /api/live-captions while /ws/live-meeting pushes 1-second live burn-rate and dominance coaching frames to the Capture Studio HUD. Outbound integrations in webhook_dispatcher.py generate Slack Block Kit, Discord Rich Embed, and Microsoft Teams Adaptive Card payloads while enforcing URL scheme checks and blocking cloud-metadata SSRF hosts (169.254.169.254, metadata.google.internal, and link-local IP ranges).

### V. EXPERIMENTAL VERIFICATION AND RESULTS

A. Automated Unit, Integration and WebSocket Verification: Functional correctness was verified using two automated Python test suites: test_demo.py (direct unit verification of SpeechAgent, IntentClassifier, OwnerAgent, DeadlineAgent, and CopilotAgent) and test_api.py (nine end-to-end FastAPI TestClient suites). All nine integration suites passed with zero failures, verifying: (1) health and engine configuration persistence; (2) on-device PII redaction previews; (3) full pipeline orchestration with private host shorthand note fusion; (4) HITL approval commits to SQLite; (5) Kanban status transitions, persisted subtasks, and immutable audit logging; (6) Knowledge Graph generation (26 nodes and 60 edges on the seeded four-meeting sprint history) and side-by-side meeting diffs; (7) accountability scorecards ($634.67 cumulative meeting cost, 82 average ROI, and 3 active member scorecards); (8) SSRF metadata URL blocking and webhook payload previews; and (9) live WebSocket /ws/live-meeting coaching frames.

B. Measured Latency and Efficiency Profile: As summarized in Fig. 3, local end-to-end orchestration averaged 185 ms (120–340 ms peak on 40–60 line sprint transcripts) on a standard laptop CPU, staying comfortably under the 500 ms latency budget. Local SQLite CRUD operations averaged under 5 ms, PrivacyGuard PII scanning completed in ~12 ms, and the default local-first configuration operated at $0.00 external API cost.

C. Worked Sprint Synchronization Case Study: On a representative nine-turn Sprint 12 Release Sync transcript containing a greeting ('Good morning everyone'), decimal metrics ('88.5% to 96.5%'), an embedded email ('qa-lead@company.io'), two technical risks ('CPU bottleneck', 'database failover latency'), one architectural decision ('freeze new features'), three delegated/self-committed tasks, and a private host note, PrivacyGuard masked the email cleanly, SpeechAgent preserved all decimals and computed balanced talk shares (13.7%–43.5%), IntentClassifier rejected the greeting with zero false tasks, OwnerAgent resolved Kevin, Priya, and Rahul accurately across Rules 1 and 3, DeadlineAgent anchored ISO calendar dates, CrossMeetingAgent flagged the recurring failover blocker across three sprints, and MeetingIntelligenceAgent computed a 93% Health Score. When cumulative open effort for an overloaded engineer exceeded the 16-hour sprint threshold, CopilotAgent (Cmd+J) executed one-click task reassignment to the least-loaded peer with full audit logging.

### VI. LIMITATIONS AND THREATS TO VALIDITY

Three practical boundaries guide ongoing development. First, deterministic regular expressions deliver millisecond latency and full rule-level auditability for standard software engineering English, but highly idiomatic speech or non-English dialogue outside the curated pattern bank may require manual edits inside the HITL Verification Portal; enabling the optional local Ollama or cloud hybrid enhancer assists narrative polish without compromising deterministic task provenance.

Second, live browser capture currently relies on Google Meet's live caption DOM structure via the Manifest V3 Chrome extension, and single-file SQLite persistence targets small-to-medium teams rather than high-concurrency multi-tenant clusters. Third, while automated integration suites and realistic sprint case studies confirm strong operational accuracy, formal Precision, Recall, and F1 benchmarking on public annotated corpora (AMI and QMSum) and controlled longitudinal team trials remain planned next steps.

### VII. CONCLUSION AND FUTURE WORK

SmartMeet AI demonstrates that a transparent, local-first multi-agent NLP pipeline paired with mandatory Human-in-the-Loop verification and stateful SQLite organizational memory effectively bridges the Meeting-to-Execution Gap. By combining noise-free eight-class intent routing, five-rule owner disambiguation, anchored ISO deadline grounding, interactive Kanban execution, relational Knowledge Graphs, explainable Health/CHBAE ROI analytics, and a database-grounded AI Execution Copilot, the platform turns ephemeral calls into accountable engineering outcomes at zero mandatory cloud API cost.

Future work will extend live caption adapters to Zoom and Microsoft Teams, add optional local audio diarization using Faster-Whisper and pyannote.audio, implement two-way OAuth synchronization with Jira, Linear, and GitHub Issues, support multi-tenant PostgreSQL RBAC deployments, and publish formal Precision/Recall/F1 evaluations across the AMI and QMSum benchmarks.

### ACKNOWLEDGMENT

The authors sincerely thank the Management of AMC Engineering College, Bengaluru, the Department of Information Science and Engineering, and their project guide and Head of Department, Dr. Rashmi R. Deshpande, for her valuable technical guidance, continuous encouragement, and review throughout Project Phase II.

### REFERENCES (IEEE PAPER)

[1] J. Carletta et al., "The AMI meeting corpus: A pre-announcement," in Proc. MLMI, Springer LNCS, vol. 3869, pp. 28–39, 2006.

[2] G. Murray, S. Renals, and J. Carletta, "Extractive summarization of meeting recordings," in Proc. Interspeech, pp. 593–596, 2005.

[3] M. Purver, P. Ehlen, and J. Niekrasz, "Detecting action items in multi-party meetings: Annotation and initial experiments," in Proc. MLMI, Springer LNCS, vol. 4299, pp. 200–211, 2006.

[4] P.-Y. S. Hsueh and J. D. Moore, "Automatic decision detection in meeting speech," in Proc. MLMI, Springer, pp. 168–179, 2007.

[5] S. G. Rogelberg, C. Scott, and J. Kello, "The science and fiction of meetings," MIT Sloan Management Review, vol. 48, no. 2, pp. 18–21, 2007.

[6] N. Garg, B. Favre, K. Riedhammer, and D. Hakkani-Tür, "ClusterRank: A graph based method for meeting summarization," in Proc. Interspeech, pp. 1499–1502, 2009.

[7] J. Strötgen and M. Gertz, "HeidelTime: High quality rule-based extraction and normalization of temporal expressions," in Proc. SemEval, pp. 321–324, 2010.

[8] A. X. Chang and C. D. Manning, "SUTime: A library for recognizing and normalizing time expressions," in Proc. LREC, pp. 3735–3740, 2012.

[9] C. Zhu, R. Xu, M. Zeng, and X. Huang, "A hierarchical network for abstractive meeting summarization with cross-domain pretraining," in Findings of EMNLP, pp. 194–203, 2020.

[10] H. Bredin et al., "pyannote.audio: Neural building blocks for speaker diarization," in Proc. IEEE ICASSP, pp. 7124–7128, 2020.

[11] M. Zhong et al., "QMSum: A new benchmark for query-based multi-domain meeting summarization," in Proc. NAACL-HLT, pp. 5905–5921, 2021.

[12] S. Samrose et al., "MeetingCoach: An intelligent dashboard for supporting effective & inclusive meetings," in Proc. ACM CHI, pp. 1–13, 2021.

[13] Z. J. Wang, D. Choi, S. Xu, and D. Yang, "Putting humans in the natural language processing loop: A survey," in Proc. EACL HCI+NLP Workshop, pp. 47–52, 2021.

[14] X. Wu et al., "A survey of human-in-the-loop for machine learning," Future Generation Computer Systems, vol. 135, pp. 364–381, 2022.

[15] V. Rennard, G. Shang, J. Hunter, and M. Vazirgiannis, "Abstractive meeting summarization: A survey," TACL, vol. 11, pp. 861–884, 2023.

[16] J. Liu, C. Deng, Q. Zhang, Q. Chen, and W. Wang, "Meeting action item detection with regularized context modeling," in Proc. IEEE ICASSP, pp. 1–5, 2023.

[17] Y. Hu et al., "MeetingBank: A benchmark dataset for meeting summarization," in Proc. ACL, pp. 16409–16423, 2023.

[18] Q. Wu et al., "AutoGen: Enabling next-gen LLM applications via multi-agent conversation," in Proc. COLM, 2024.
