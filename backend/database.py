import sqlite3
import os
import json
import uuid
import datetime
from typing import Dict, List, Any, Optional

DB_FILE = os.path.join(os.path.dirname(__file__), "smartmeet.db")


def get_db_connection():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn


def _ensure_columns(cursor, table: str, columns: Dict[str, str]):
    """Safely migrate existing SQLite tables by adding missing columns."""
    cursor.execute(f"PRAGMA table_info({table})")
    existing = {row["name"] for row in cursor.fetchall()}
    for col_name, col_def in columns.items():
        if col_name not in existing:
            cursor.execute(f"ALTER TABLE {table} ADD COLUMN {col_name} {col_def}")


def _json_loads_safe(value: Any, default: Any):
    if value is None:
        return default
    if isinstance(value, (list, dict)):
        return value
    try:
        return json.loads(value)
    except Exception:
        return default


def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    # Create Meetings table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS meetings (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            date TEXT NOT NULL,
            transcript TEXT NOT NULL,
            summary TEXT NOT NULL,
            decisions TEXT NOT NULL,
            risks TEXT DEFAULT '[]',
            completed_work TEXT DEFAULT '[]',
            speakers TEXT DEFAULT '[]',
            speaker_stats TEXT DEFAULT '[]',
            questions TEXT DEFAULT '[]',
            health_score INTEGER DEFAULT 82,
            health_breakdown TEXT DEFAULT '[]',
            sentiment_label TEXT DEFAULT 'Constructive',
            sentiment_score REAL DEFAULT 0.65,
            duration_minutes INTEGER DEFAULT 30,
            overall_confidence REAL DEFAULT 0.92,
            followup_agenda TEXT DEFAULT '[]',
            followup_digest TEXT DEFAULT '',
            created_at TEXT
        )
    """)

    _ensure_columns(cursor, "meetings", {
        "risks": "TEXT DEFAULT '[]'",
        "completed_work": "TEXT DEFAULT '[]'",
        "speakers": "TEXT DEFAULT '[]'",
        "speaker_stats": "TEXT DEFAULT '[]'",
        "questions": "TEXT DEFAULT '[]'",
        "health_score": "INTEGER DEFAULT 82",
        "health_breakdown": "TEXT DEFAULT '[]'",
        "sentiment_label": "TEXT DEFAULT 'Constructive'",
        "sentiment_score": "REAL DEFAULT 0.65",
        "duration_minutes": "INTEGER DEFAULT 30",
        "overall_confidence": "REAL DEFAULT 0.92",
        "followup_agenda": "TEXT DEFAULT '[]'",
        "followup_digest": "TEXT DEFAULT ''",
        "human_notes": "TEXT DEFAULT ''",
        "estimated_cost": "REAL DEFAULT 0.0",
        "currency": "TEXT DEFAULT '$'",
        "roi_score": "INTEGER DEFAULT 82",
        "chbae_verdict": "TEXT DEFAULT 'Productive Execution Sync'",
        "pii_redacted_count": "INTEGER DEFAULT 0",
        "engine_used": "TEXT DEFAULT 'Local 11-Agent Engine'",
        "created_at": "TEXT",
    })

    # Create Tasks table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id TEXT PRIMARY KEY,
            meeting_id TEXT,
            task TEXT NOT NULL,
            context TEXT,
            owner TEXT NOT NULL,
            assigned_by TEXT DEFAULT 'Meeting',
            deadline TEXT NOT NULL,
            priority TEXT NOT NULL,
            confidence REAL NOT NULL,
            confidence_level TEXT DEFAULT 'High Confidence',
            status TEXT NOT NULL,
            item_type TEXT DEFAULT 'Action Item',
            condition TEXT,
            depends_on TEXT,
            estimated_hours INTEGER DEFAULT 4,
            progress_percent INTEGER DEFAULT 0,
            subtasks TEXT DEFAULT '[]',
            ai_reason TEXT,
            origin_meeting TEXT,
            origin_timestamp TEXT,
            origin_transcript_quote TEXT,
            history TEXT DEFAULT '[]',
            cross_meeting_note TEXT,
            created_at TEXT,
            updated_at TEXT,
            FOREIGN KEY (meeting_id) REFERENCES meetings (id)
        )
    """)

    _ensure_columns(cursor, "tasks", {
        "assigned_by": "TEXT DEFAULT 'Meeting'",
        "confidence_level": "TEXT DEFAULT 'High Confidence'",
        "item_type": "TEXT DEFAULT 'Action Item'",
        "condition": "TEXT",
        "depends_on": "TEXT",
        "estimated_hours": "INTEGER DEFAULT 4",
        "progress_percent": "INTEGER DEFAULT 0",
        "subtasks": "TEXT DEFAULT '[]'",
        "ai_reason": "TEXT",
        "origin_meeting": "TEXT",
        "origin_timestamp": "TEXT",
        "origin_transcript_quote": "TEXT",
        "history": "TEXT DEFAULT '[]'",
        "created_at": "TEXT",
        "updated_at": "TEXT",
    })

    # Create Decisions Lifecycle table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS decisions (
            id TEXT PRIMARY KEY,
            meeting_id TEXT,
            meeting_title TEXT,
            title TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Approved',
            owner TEXT DEFAULT 'Team',
            impact TEXT DEFAULT 'Aligned across engineering & product',
            reused_count INTEGER DEFAULT 0,
            created_at TEXT,
            updated_at TEXT,
            FOREIGN KEY (meeting_id) REFERENCES meetings (id)
        )
    """)

    # Create Reminders table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS reminders (
            id TEXT PRIMARY KEY,
            task_id TEXT,
            recipient TEXT NOT NULL,
            channel TEXT DEFAULT 'Slack + Email',
            priority TEXT DEFAULT 'Medium',
            message TEXT NOT NULL,
            status TEXT NOT NULL,
            scheduled_for TEXT,
            sent_at TEXT,
            FOREIGN KEY (task_id) REFERENCES tasks (id)
        )
    """)

    _ensure_columns(cursor, "reminders", {
        "channel": "TEXT DEFAULT 'Slack + Email'",
        "priority": "TEXT DEFAULT 'Medium'",
        "scheduled_for": "TEXT",
    })

    # Create Outbound Webhooks table (v4.0)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS webhooks (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            provider TEXT NOT NULL DEFAULT 'slack',
            url TEXT NOT NULL,
            events TEXT NOT NULL DEFAULT '["meeting.completed","tasks.approved"]',
            enabled INTEGER NOT NULL DEFAULT 1,
            last_status TEXT DEFAULT 'Never Fired',
            last_fired_at TEXT,
            created_at TEXT
        )
    """)

    # Create Webhook Delivery Logs table (v4.0)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS webhook_logs (
            id TEXT PRIMARY KEY,
            webhook_id TEXT,
            webhook_name TEXT,
            provider TEXT,
            event TEXT NOT NULL,
            status_code INTEGER DEFAULT 0,
            success INTEGER DEFAULT 0,
            response_preview TEXT,
            fired_at TEXT,
            FOREIGN KEY (webhook_id) REFERENCES webhooks (id)
        )
    """)

    conn.commit()

    cursor.execute("SELECT COUNT(*) as count FROM meetings")
    if cursor.fetchone()["count"] == 0:
        seed_db(cursor, conn)

    conn.close()


def seed_db(cursor, conn):
    today = datetime.date.today()
    d_minus_14 = (today - datetime.timedelta(days=14)).isoformat()
    d_minus_7 = (today - datetime.timedelta(days=7)).isoformat()
    d_minus_2 = (today - datetime.timedelta(days=2)).isoformat()
    d_minus_1 = (today - datetime.timedelta(days=1)).isoformat()
    d_today = today.isoformat()
    d_plus_2 = (today + datetime.timedelta(days=2)).isoformat()
    d_plus_4 = (today + datetime.timedelta(days=4)).isoformat()
    d_plus_6 = (today + datetime.timedelta(days=6)).isoformat()
    now_iso = datetime.datetime.now().isoformat(timespec="seconds")

    # Seed 3 realistic chronological meetings for Cross-Meeting Memory
    meetings_seed = [
        (
            "m-prev-001",
            "Sprint 10 Architecture & Kickoff",
            d_minus_14,
            (
                "Alex: Good morning team. Let's lock in our Sprint 10 architecture decisions.\n"
                "Rahul: I completed the JWT auth prototype and benchmarked token latency.\n"
                "Priya: We decided to adopt FastAPI for backend services and SQLite for local persistence.\n"
                "Alex: Rahul, please finish the authentication middleware by Friday.\n"
                "Priya: I will design the database schema and migration scripts by Wednesday.\n"
                "Kevin: One concern is database backup failover latency under peak load."
            ),
            "Alex, Rahul, Priya, and Kevin locked in Sprint 10 architecture. JWT auth prototype is complete. Key concern identified around database backup failover latency. Team adopted FastAPI and relational SQLite persistence.",
            json.dumps([
                "Adopt FastAPI for backend microservices",
                "Use relational SQLite with automated migrations for local persistence"
            ]),
            json.dumps(["Database backup failover latency under peak load"]),
            json.dumps(["Completed JWT auth prototype and benchmarked token latency"]),
            json.dumps(["Alex", "Rahul", "Priya", "Kevin"]),
            json.dumps([
                {"speaker": "Alex", "utterances": 2, "word_count": 21, "share_percent": 27.6, "questions_asked": 0, "commitments": 0},
                {"speaker": "Priya", "utterances": 2, "word_count": 26, "share_percent": 34.2, "questions_asked": 0, "commitments": 1},
                {"speaker": "Rahul", "utterances": 1, "word_count": 14, "share_percent": 18.4, "questions_asked": 0, "commitments": 1},
                {"speaker": "Kevin", "utterances": 1, "word_count": 15, "share_percent": 19.8, "questions_asked": 0, "commitments": 0},
            ]),
            json.dumps([]),
            88,
            json.dumps([
                {"label": "Owner Coverage (100%)", "impact": 15, "status": "positive", "detail": "Every action item has a clear owner."},
                {"label": "Explicit Deadlines", "impact": 10, "status": "positive", "detail": "All commitments have resolved target dates."},
                {"label": "Active Risk Flagged", "impact": -5, "status": "negative", "detail": "1 infrastructure failover risk requires mitigation."}
            ]),
            "Aligned",
            0.78,
            28,
            0.94,
            json.dumps(["Verify JWT auth middleware PR", "Review database failover recovery benchmarks"]),
            "Sprint 10 Kickoff Digest: Adopted FastAPI + SQLite; Auth & Schema assigned.",
            d_minus_14 + "T10:00:00",
        ),
        (
            "m-prev-002",
            "Sprint 11 OCR & Pipeline Scaling Review",
            d_minus_7,
            (
                "Alex: Welcome everyone. Let's check OCR pipeline throughput and reliability.\n"
                "Rahul: Receipt OCR accuracy improved from 88% to 95%, and the REST endpoints are complete.\n"
                "Kevin: The OCR worker queue has a CPU bottleneck under concurrent upload bursts.\n"
                "Priya: We decided to use Redis worker queues to parallelize OCR throughput.\n"
                "Alex: Kevin, please configure the Redis worker pool by Tuesday.\n"
                "Priya: I will build automated load tests for 5k concurrent receipts by Thursday.\n"
                "Rahul: Can we verify database backup failover before staging launch?"
            ),
            "Alex, Rahul, Kevin, and Priya reviewed OCR scaling. Receipt OCR accuracy reached 95%. Key risks remain around OCR worker queue CPU bottleneck and database backup failover. Team agreed to parallelize OCR using Redis worker queues.",
            json.dumps([
                "Use Redis worker queues to parallelize OCR throughput",
                "Require 5k concurrent receipt load test before staging cutover"
            ]),
            json.dumps([
                "OCR worker queue CPU bottleneck under concurrent upload bursts",
                "Database backup failover verification still pending"
            ]),
            json.dumps(["Receipt OCR accuracy improved from 88% to 95%"]),
            json.dumps(["Alex", "Rahul", "Kevin", "Priya"]),
            json.dumps([
                {"speaker": "Alex", "utterances": 2, "word_count": 20, "share_percent": 22.0, "questions_asked": 0, "commitments": 0},
                {"speaker": "Rahul", "utterances": 2, "word_count": 26, "share_percent": 28.6, "questions_asked": 1, "commitments": 0},
                {"speaker": "Priya", "utterances": 2, "word_count": 26, "share_percent": 28.6, "questions_asked": 0, "commitments": 1},
                {"speaker": "Kevin", "utterances": 1, "word_count": 19, "share_percent": 20.8, "questions_asked": 0, "commitments": 1},
            ]),
            json.dumps(["Can we verify database backup failover before staging launch?"]),
            81,
            json.dumps([
                {"label": "Clear Architecture Decision", "impact": 12, "status": "positive", "detail": "2 concrete decisions logged."},
                {"label": "Multiple Technical Risks", "impact": -10, "status": "negative", "detail": "2 performance/failover blockers open."},
                {"label": "Open Question Logged", "impact": -4, "status": "neutral", "detail": "1 question needs follow-up in next sync."}
            ]),
            "Urgent",
            0.52,
            36,
            0.93,
            json.dumps([
                "Review Redis worker pool benchmark results (Kevin)",
                "Inspect 5k concurrent OCR load test metrics (Priya)",
                "Close open question: database backup failover readiness"
            ]),
            "Sprint 11 Review Digest: OCR hit 95%; Redis parallelization approved.",
            d_minus_7 + "T14:30:00",
        ),
        (
            "m-prev-003",
            "Sprint 12 Pre-Release Execution Sync",
            d_minus_2,
            (
                "Alex: Let's review Sprint 12 readiness before the enterprise demo.\n"
                "Priya: Dashboard redesign is complete and latency dropped by 34%.\n"
                "Rahul: Speaker diarization accuracy reached 96% in real-time Google Meet tests.\n"
                "Kevin: Redis cluster infrastructure approval is still blocking the OCR worker pipeline.\n"
                "Alex: We decided to freeze new features until security audit and failover tests pass.\n"
                "Alex: Priya, please verify page load times and disaster recovery failover by tomorrow.\n"
                "Alex: Rahul, prepare the executive demo comparison deck by Friday.\n"
                "Kevin: I will optimize prompt templates and fallback heuristics by Wednesday."
            ),
            "Alex, Priya, Rahul, and Kevin aligned on Sprint 12 pre-release readiness. Dashboard redesign and 96% diarization milestones are complete. Redis cluster infrastructure approval remains a blocker. Team decided to freeze new features until security audit and failover tests pass.",
            json.dumps([
                "Freeze new features until security audit and failover tests pass",
                "Prioritize real-time diarization latency reduction ahead of demo"
            ]),
            json.dumps([
                "Redis cluster infrastructure approval blocking OCR worker pipeline",
                "Database backup failover verification required before release"
            ]),
            json.dumps([
                "Dashboard redesign complete with 34% lower latency",
                "Speaker diarization reached 96% accuracy in live tests"
            ]),
            json.dumps(["Alex", "Priya", "Rahul", "Kevin"]),
            json.dumps([
                {"speaker": "Alex", "utterances": 4, "word_count": 49, "share_percent": 44.5, "questions_asked": 0, "commitments": 0},
                {"speaker": "Priya", "utterances": 1, "word_count": 13, "share_percent": 11.8, "questions_asked": 0, "commitments": 1},
                {"speaker": "Rahul", "utterances": 1, "word_count": 16, "share_percent": 14.5, "questions_asked": 0, "commitments": 1},
                {"speaker": "Kevin", "utterances": 2, "word_count": 32, "share_percent": 29.2, "questions_asked": 0, "commitments": 1},
            ]),
            json.dumps([]),
            84,
            json.dumps([
                {"label": "High Commitment Clarity", "impact": 14, "status": "positive", "detail": "All 3 action items have owners and deadlines."},
                {"label": "Scope Freeze Decision", "impact": 8, "status": "positive", "detail": "Protects release stability."},
                {"label": "Infrastructure Blocker", "impact": -8, "status": "negative", "detail": "Redis cluster approval blocking OCR worker pool."}
            ]),
            "Constructive",
            0.71,
            32,
            0.95,
            json.dumps([
                "Unblock Redis cluster approval for OCR worker pipeline (Kevin)",
                "Sign off disaster recovery failover checklist (Priya)",
                "Dry-run executive demo deck (Rahul)"
            ]),
            "Sprint 12 Pre-Release Digest: Feature freeze active; failover & demo deck prioritized.",
            d_minus_2 + "T11:00:00",
        ),
    ]

    for m in meetings_seed:
        cursor.execute("""
            INSERT INTO meetings (
                id, title, date, transcript, summary, decisions, risks, completed_work,
                speakers, speaker_stats, questions, health_score, health_breakdown,
                sentiment_label, sentiment_score, duration_minutes, overall_confidence,
                followup_agenda, followup_digest, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, m)

    # Seed realistic tasks with full traceability, subtasks, history & hours
    tasks_seed = [
        (
            "t-101", "m-prev-001", "Develop Authentication & JWT Middleware",
            "Alex: Rahul, please finish the authentication middleware by Friday.",
            "Rahul", "Alex", d_minus_7, "High", 0.96, "High Confidence", "Completed", "Action Item",
            None, None, 6, 100,
            json.dumps([
                {"id": "st-101-1", "title": "Implement JWT signing & refresh rotation", "completed": True},
                {"id": "st-101-2", "title": "Add FastAPI auth dependency guards", "completed": True},
                {"id": "st-101-3", "title": "Run token latency regression tests", "completed": True},
            ]),
            "Direct address to Rahul + explicit verb 'finish' + Friday deadline.",
            "Sprint 10 Architecture & Kickoff", "08:14",
            "Alex: Rahul, please finish the authentication middleware by Friday.",
            json.dumps([
                {"timestamp": d_minus_14 + "T10:30:00", "action": "Extracted by Multi-Agent Pipeline & approved", "author": "Alex"},
                {"timestamp": d_minus_7 + "T16:10:00", "action": "Marked Completed", "author": "Rahul"},
            ]),
            "Completed on schedule in Sprint 10.", d_minus_14 + "T10:30:00", d_minus_7 + "T16:10:00"
        ),
        (
            "t-102", "m-prev-001", "Design Relational Database Schema & Migrations",
            "Priya: I will design the database schema and migration scripts by Wednesday.",
            "Priya", "Priya", d_minus_7, "High", 0.94, "High Confidence", "Completed", "Action Item",
            None, None, 5, 100,
            json.dumps([
                {"id": "st-102-1", "title": "Model meetings, tasks & decisions tables", "completed": True},
                {"id": "st-102-2", "title": "Add auto-migration column guards", "completed": True},
            ]),
            "Self-commitment ('I will design') + Wednesday deadline.",
            "Sprint 10 Architecture & Kickoff", "11:42",
            "Priya: I will design the database schema and migration scripts by Wednesday.",
            json.dumps([
                {"timestamp": d_minus_14 + "T10:30:00", "action": "Extracted & approved", "author": "Alex"},
                {"timestamp": d_minus_7 + "T11:20:00", "action": "Marked Completed", "author": "Priya"},
            ]),
            "Completed and deployed to repository.", d_minus_14 + "T10:30:00", d_minus_7 + "T11:20:00"
        ),
        (
            "t-103", "m-prev-002", "Configure Redis Worker Pool for OCR Parallelization",
            "Alex: Kevin, please configure the Redis worker pool by Tuesday.",
            "Kevin", "Alex", d_minus_1, "High", 0.93, "High Confidence", "Blocked", "Action Item",
            None, "Infra Redis cluster provisioning approval", 8, 25,
            json.dumps([
                {"id": "st-103-1", "title": "Define worker queue topology & retries", "completed": True},
                {"id": "st-103-2", "title": "Provision staging Redis cluster credentials", "completed": False},
                {"id": "st-103-3", "title": "Benchmark concurrent OCR workers", "completed": False},
                {"id": "st-103-4", "title": "Enable dead-letter monitoring alerts", "completed": False},
            ]),
            "Direct assignment to Kevin + explicit verb 'configure' + Tuesday deadline.",
            "Sprint 11 OCR & Pipeline Scaling Review", "19:05",
            "Alex: Kevin, please configure the Redis worker pool by Tuesday.",
            json.dumps([
                {"timestamp": d_minus_7 + "T15:00:00", "action": "Extracted & approved", "author": "Alex"},
                {"timestamp": d_minus_2 + "T11:15:00", "action": "Flagged Blocked waiting on Redis cluster approval", "author": "Kevin"},
            ]),
            "Carried across 2 sprints; currently blocked on infra provisioning.", d_minus_7 + "T15:00:00", d_minus_2 + "T11:15:00"
        ),
        (
            "t-104", "m-prev-003", "Verify Page Load Times & Disaster Recovery Failover",
            "Alex: Priya, please verify page load times and disaster recovery failover by tomorrow.",
            "Priya", "Alex", d_today, "High", 0.95, "High Confidence", "In Progress", "Action Item",
            None, "Database backup snapshot verification", 6, 50,
            json.dumps([
                {"id": "st-104-1", "title": "Run Lighthouse & p95 API latency audit", "completed": True},
                {"id": "st-104-2", "title": "Simulate primary DB failover recovery", "completed": True},
                {"id": "st-104-3", "title": "Validate RTO < 60 seconds", "completed": False},
                {"id": "st-104-4", "title": "Sign off release readiness checklist", "completed": False},
            ]),
            "Direct address to Priya + verb 'verify' + urgent deadline.",
            "Sprint 12 Pre-Release Execution Sync", "14:22",
            "Alex: Priya, please verify page load times and disaster recovery failover by tomorrow.",
            json.dumps([
                {"timestamp": d_minus_2 + "T11:35:00", "action": "Extracted & approved", "author": "Alex"},
                {"timestamp": d_minus_1 + "T09:40:00", "action": "Status changed to In Progress", "author": "Priya"},
            ]),
            "Directly addresses recurring database failover risk from Sprints 10–12.", d_minus_2 + "T11:35:00", d_minus_1 + "T09:40:00"
        ),
        (
            "t-105", "m-prev-003", "Optimize Prompt Templates & Fallback Heuristics",
            "Kevin: I will optimize prompt templates and fallback heuristics by Wednesday.",
            "Kevin", "Kevin", d_plus_2, "High", 0.94, "High Confidence", "Pending", "Action Item",
            None, "Configure Redis Worker Pool for OCR Parallelization", 6, 0,
            json.dumps([
                {"id": "st-105-1", "title": "Audit false-positive extraction edge cases", "completed": False},
                {"id": "st-105-2", "title": "Refine conditional action clause parser", "completed": False},
                {"id": "st-105-3", "title": "Run regression benchmark across 10 transcripts", "completed": False},
            ]),
            "Self-commitment ('I will optimize') + explicit target deadline.",
            "Sprint 12 Pre-Release Execution Sync", "21:18",
            "Kevin: I will optimize prompt templates and fallback heuristics by Wednesday.",
            json.dumps([
                {"timestamp": d_minus_2 + "T11:35:00", "action": "Extracted & approved", "author": "Alex"},
            ]),
            "New action item linked to Sprint 12 quality gate.", d_minus_2 + "T11:35:00", d_minus_2 + "T11:35:00"
        ),
        (
            "t-106", "m-prev-003", "Prepare Executive Demo Comparison Deck",
            "Alex: Rahul, prepare the executive demo comparison deck by Friday.",
            "Rahul", "Alex", d_plus_4, "Medium", 0.92, "High Confidence", "In Progress", "Action Item",
            None, "Verify Page Load Times & Disaster Recovery Failover", 4, 33,
            json.dumps([
                {"id": "st-106-1", "title": "Compile diarization & OCR accuracy benchmarks", "completed": True},
                {"id": "st-106-2", "title": "Add cross-meeting velocity slide", "completed": False},
                {"id": "st-106-3", "title": "Dry-run 3-minute live demo flow", "completed": False},
            ]),
            "Direct address to Rahul + verb 'prepare' + Friday deadline.",
            "Sprint 12 Pre-Release Execution Sync", "24:05",
            "Alex: Rahul, prepare the executive demo comparison deck by Friday.",
            json.dumps([
                {"timestamp": d_minus_2 + "T11:35:00", "action": "Extracted & approved", "author": "Alex"},
                {"timestamp": d_minus_1 + "T15:00:00", "action": "Status changed to In Progress", "author": "Rahul"},
            ]),
            "New deliverable for upcoming enterprise demonstration.", d_minus_2 + "T11:35:00", d_minus_1 + "T15:00:00"
        ),
        (
            "t-107", "m-prev-002", "Build Automated 5k Concurrent Receipt Load Test",
            "Priya: I will build automated load tests for 5k concurrent receipts by Thursday.",
            "Kevin", "Alex", d_plus_6, "Medium", 0.90, "High Confidence", "Pending", "Action Item",
            None, "Configure Redis Worker Pool for OCR Parallelization", 6, 0,
            json.dumps([
                {"id": "st-107-1", "title": "Generate synthetic 5k receipt dataset", "completed": False},
                {"id": "st-107-2", "title": "Execute k6/Locust burst throughput test", "completed": False},
            ]),
            "Reassigned from Priya to Kevin to align with OCR queue work.",
            "Sprint 11 OCR & Pipeline Scaling Review", "22:10",
            "Priya: I will build automated load tests for 5k concurrent receipts by Thursday.",
            json.dumps([
                {"timestamp": d_minus_7 + "T15:00:00", "action": "Extracted & approved", "author": "Alex"},
            ]),
            "Tracks Sprint 11 throughput gate.", d_minus_7 + "T15:00:00", d_minus_7 + "T15:00:00"
        ),
    ]

    for t in tasks_seed:
        cursor.execute("""
            INSERT INTO tasks (
                id, meeting_id, task, context, owner, assigned_by, deadline, priority,
                confidence, confidence_level, status, item_type, condition, depends_on,
                estimated_hours, progress_percent, subtasks, ai_reason, origin_meeting,
                origin_timestamp, origin_transcript_quote, history, cross_meeting_note,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, t)

    # Seed Decisions Lifecycle table
    decisions_seed = [
        ("dec-001", "m-prev-001", "Sprint 10 Architecture & Kickoff", "Adopt FastAPI for backend microservices", "Verified", "Priya", "API p95 latency improved by 31%", 2, d_minus_14, d_minus_7),
        ("dec-002", "m-prev-001", "Sprint 10 Architecture & Kickoff", "Use relational SQLite with automated migrations", "Implemented", "Priya", "Zero-config local persistence with ACID safety", 1, d_minus_14, d_minus_7),
        ("dec-003", "m-prev-002", "Sprint 11 OCR & Pipeline Scaling Review", "Use Redis worker queues to parallelize OCR throughput", "Approved", "Kevin", "Unlocks 4x concurrent receipt processing", 3, d_minus_7, d_minus_2),
        ("dec-004", "m-prev-003", "Sprint 12 Pre-Release Execution Sync", "Freeze new features until security audit and failover tests pass", "Changed", "Alex", "Shifted release target by 2 days to protect reliability", 1, d_minus_2, d_today),
    ]

    for dec in decisions_seed:
        cursor.execute("""
            INSERT INTO decisions (
                id, meeting_id, meeting_title, title, status, owner, impact, reused_count, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, dec)

    # Seed Reminders
    reminders_seed = [
        ("rem-001", "t-103", "Kevin", "Slack + Email", "High", "Escalation: Unblock Redis cluster provisioning for OCR worker pool", "Queued", d_today + " 09:00", None),
        ("rem-002", "t-104", "Priya", "Slack + Email", "High", "Due Today: Complete disaster recovery failover verification", "Sent", d_today + " 08:30", now_iso),
        ("rem-003", "t-105", "Kevin", "Email Engine", "High", "Upcoming: Optimize prompt templates & fallback heuristics", "Queued", d_plus_2 + " 09:00", None),
        ("rem-004", "t-106", "Rahul", "Calendar + Slack", "Medium", "Check-in: Executive demo comparison deck due in 4 days", "Queued", d_plus_4 + " 09:00", None),
    ]

    for rem in reminders_seed:
        cursor.execute("""
            INSERT INTO reminders (id, task_id, recipient, channel, priority, message, status, scheduled_for, sent_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, rem)

    conn.commit()


def _hydrate_meeting(row) -> Dict[str, Any]:
    m = dict(row)
    m["decisions"] = _json_loads_safe(m.get("decisions"), [])
    m["risks"] = _json_loads_safe(m.get("risks"), [])
    m["completed_work"] = _json_loads_safe(m.get("completed_work"), [])
    m["speakers"] = _json_loads_safe(m.get("speakers"), [])
    m["speaker_stats"] = _json_loads_safe(m.get("speaker_stats"), [])
    m["questions"] = _json_loads_safe(m.get("questions"), [])
    m["health_breakdown"] = _json_loads_safe(m.get("health_breakdown"), [])
    m["followup_agenda"] = _json_loads_safe(m.get("followup_agenda"), [])
    return m


def _hydrate_task(row) -> Dict[str, Any]:
    t = dict(row)
    t["subtasks"] = _json_loads_safe(t.get("subtasks"), [])
    t["history"] = _json_loads_safe(t.get("history"), [])
    return t


# ===================== MEETINGS CRUD =====================

def get_all_meetings() -> List[Dict[str, Any]]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM meetings ORDER BY date DESC, created_at DESC")
    rows = cursor.fetchall()
    conn.close()
    return [_hydrate_meeting(r) for r in rows]


def get_meeting_by_id(meeting_id: str) -> Optional[Dict[str, Any]]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM meetings WHERE id = ?", (meeting_id,))
    row = cursor.fetchone()
    conn.close()
    return _hydrate_meeting(row) if row else None


def save_meeting(meeting: Dict[str, Any]):
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    now_iso = datetime.datetime.now().isoformat(timespec="seconds")

    cursor.execute("""
        INSERT OR REPLACE INTO meetings (
            id, title, date, transcript, summary, decisions, risks, completed_work,
            speakers, speaker_stats, questions, health_score, health_breakdown,
            sentiment_label, sentiment_score, duration_minutes, overall_confidence,
            followup_agenda, followup_digest, human_notes, estimated_cost, currency,
            roi_score, chbae_verdict, pii_redacted_count, engine_used, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        meeting["id"],
        meeting["title"],
        meeting.get("date") or datetime.date.today().isoformat(),
        meeting.get("transcript", ""),
        meeting.get("summary", ""),
        json.dumps(meeting.get("decisions", [])),
        json.dumps(meeting.get("risks", [])),
        json.dumps(meeting.get("completed_work", [])),
        json.dumps(meeting.get("speakers", [])),
        json.dumps(meeting.get("speaker_stats", [])),
        json.dumps(meeting.get("questions", [])),
        int(meeting.get("health_score", 82)),
        json.dumps(meeting.get("health_breakdown", [])),
        meeting.get("sentiment_label", "Constructive"),
        float(meeting.get("sentiment_score", 0.65)),
        int(meeting.get("duration_minutes", 20)),
        float(meeting.get("overall_confidence", 0.92)),
        json.dumps(meeting.get("followup_agenda", [])),
        meeting.get("followup_digest", ""),
        meeting.get("human_notes", ""),
        float(meeting.get("estimated_cost", 0.0)),
        meeting.get("currency", "$"),
        int(meeting.get("roi_score", 82)),
        meeting.get("chbae_verdict", "Productive Execution Sync"),
        int(meeting.get("pii_redacted_count", 0)),
        meeting.get("engine_used", "Local 11-Agent Engine"),
        meeting.get("created_at") or now_iso,
    ))

    # Automatically register new decisions in the Decision Lifecycle table
    existing_dec_titles = {
        r["title"].lower()
        for r in cursor.execute("SELECT title FROM decisions WHERE meeting_id = ?", (meeting["id"],)).fetchall()
    }
    for dec_text in meeting.get("decisions", []):
        if dec_text.lower() not in existing_dec_titles:
            cursor.execute("""
                INSERT INTO decisions (
                    id, meeting_id, meeting_title, title, status, owner, impact, reused_count, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                f"dec-{uuid.uuid4().hex[:6]}",
                meeting["id"],
                meeting["title"],
                dec_text,
                "Approved",
                (meeting.get("speakers") or ["Team"])[0],
                f"Captured in {meeting['title']}",
                0,
                meeting.get("date") or datetime.date.today().isoformat(),
                datetime.date.today().isoformat(),
            ))

    conn.commit()
    conn.close()


def delete_meeting(meeting_id: str) -> bool:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM decisions WHERE meeting_id = ?", (meeting_id,))
    cursor.execute("DELETE FROM meetings WHERE id = ?", (meeting_id,))
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted


# ===================== TASKS CRUD =====================

def get_all_tasks() -> List[Dict[str, Any]]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM tasks ORDER BY created_at DESC")
    rows = cursor.fetchall()
    conn.close()
    return [_hydrate_task(r) for r in rows]


def get_task_by_id(task_id: str) -> Optional[Dict[str, Any]]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM tasks WHERE id = ?", (task_id,))
    row = cursor.fetchone()
    conn.close()
    return _hydrate_task(row) if row else None


def add_tasks(new_tasks: List[Dict[str, Any]]):
    """Non-destructively insert or update tasks in SQLite and auto-schedule reminders."""
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    now_iso = datetime.datetime.now().isoformat(timespec="seconds")

    for t in new_tasks:
        tid = t.get("id") or f"t-{uuid.uuid4().hex[:6]}"
        subtasks = t.get("subtasks") or []
        completed_st = sum(1 for s in subtasks if s.get("completed"))
        progress = int(round((completed_st / len(subtasks)) * 100)) if subtasks else int(t.get("progress_percent", 0))
        if t.get("status") == "Completed":
            progress = 100

        history = t.get("history") or []
        if not history:
            history = [{"timestamp": now_iso, "action": "Approved and committed to Execution Board", "author": "Human Approver"}]

        cursor.execute("""
            INSERT OR REPLACE INTO tasks (
                id, meeting_id, task, context, owner, assigned_by, deadline, priority,
                confidence, confidence_level, status, item_type, condition, depends_on,
                estimated_hours, progress_percent, subtasks, ai_reason, origin_meeting,
                origin_timestamp, origin_transcript_quote, history, cross_meeting_note,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            tid,
            t.get("meeting_id"),
            t["task"],
            t.get("context"),
            t.get("owner") or "Unassigned",
            t.get("assigned_by") or "Meeting",
            t.get("deadline") or "No Deadline",
            t.get("priority") or "Medium",
            float(t.get("confidence", 0.90)),
            t.get("confidence_level") or ("High Confidence" if float(t.get("confidence", 0.90)) >= 0.88 else "Review Recommended"),
            t.get("status") or "Pending",
            t.get("item_type") or "Action Item",
            t.get("condition"),
            t.get("depends_on"),
            int(t.get("estimated_hours", 4)),
            progress,
            json.dumps(subtasks),
            t.get("ai_reason"),
            t.get("origin_meeting"),
            t.get("origin_timestamp"),
            t.get("origin_transcript_quote") or t.get("context"),
            json.dumps(history),
            t.get("cross_meeting_note"),
            t.get("created_at") or now_iso,
            now_iso,
        ))

        # Auto-create a reminder if none exists for this task and task is not Completed
        if t.get("status") != "Completed":
            existing_rem = cursor.execute("SELECT id FROM reminders WHERE task_id = ?", (tid,)).fetchone()
            if not existing_rem:
                cursor.execute("""
                    INSERT INTO reminders (id, task_id, recipient, channel, priority, message, status, scheduled_for, sent_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    f"rem-{uuid.uuid4().hex[:6]}",
                    tid,
                    t.get("owner") or "Unassigned",
                    "Slack + Email" if t.get("priority") == "High" else "Email Engine",
                    t.get("priority") or "Medium",
                    f"Reminder: '{t['task']}' due {t.get('deadline', 'soon')}",
                    "Queued",
                    f"{t.get('deadline', datetime.date.today().isoformat())} 09:00",
                    None,
                ))

    conn.commit()
    conn.close()


def update_task_fields(task_id: str, updates: Dict[str, Any], actor: str = "User") -> Optional[Dict[str, Any]]:
    """Update any subset of fields on a task and append an immutable audit log entry."""
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM tasks WHERE id = ?", (task_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return None

    current = _hydrate_task(row)
    now_iso = datetime.datetime.now().isoformat(timespec="seconds")
    history = list(current.get("history") or [])
    changes = []

    allowed_scalars = ["task", "owner", "deadline", "priority", "status", "context", "depends_on", "estimated_hours", "progress_percent"]
    for key in allowed_scalars:
        if key in updates and updates[key] is not None and updates[key] != current.get(key):
            old_val = current.get(key)
            current[key] = updates[key]
            changes.append(f"{key}: '{old_val}' → '{updates[key]}'")

    if "subtasks" in updates and updates["subtasks"] is not None:
        current["subtasks"] = updates["subtasks"]
        st_list = updates["subtasks"]
        if st_list:
            done_cnt = sum(1 for s in st_list if s.get("completed"))
            current["progress_percent"] = int(round((done_cnt / len(st_list)) * 100))
        changes.append(f"updated checklist ({current['progress_percent']}%)")

    if current.get("status") == "Completed":
        current["progress_percent"] = 100

    if changes:
        history.append({
            "timestamp": now_iso,
            "action": "; ".join(changes),
            "author": actor,
        })

    cursor.execute("""
        UPDATE tasks
        SET task = ?, owner = ?, deadline = ?, priority = ?, status = ?, context = ?,
            depends_on = ?, estimated_hours = ?, progress_percent = ?, subtasks = ?,
            history = ?, updated_at = ?
        WHERE id = ?
    """, (
        current["task"],
        current["owner"],
        current["deadline"],
        current["priority"],
        current["status"],
        current.get("context"),
        current.get("depends_on"),
        int(current.get("estimated_hours", 4)),
        int(current.get("progress_percent", 0)),
        json.dumps(current.get("subtasks", [])),
        json.dumps(history),
        now_iso,
        task_id,
    ))

    conn.commit()
    conn.close()
    current["history"] = history
    current["updated_at"] = now_iso
    return current


def update_task_status(task_id: str, new_status: str, actor: str = "User") -> Optional[Dict[str, Any]]:
    return update_task_fields(task_id, {"status": new_status}, actor=actor)


def delete_task(task_id: str) -> bool:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM reminders WHERE task_id = ?", (task_id,))
    cursor.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted


# ===================== DECISIONS CRUD =====================

def get_all_decisions() -> List[Dict[str, Any]]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM decisions ORDER BY created_at DESC")
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]


def update_decision_status(decision_id: str, status: str, impact: Optional[str] = None) -> Optional[Dict[str, Any]]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM decisions WHERE id = ?", (decision_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return None
    dec = dict(row)
    today_iso = datetime.date.today().isoformat()
    new_impact = impact if impact is not None else dec.get("impact", "")
    cursor.execute(
        "UPDATE decisions SET status = ?, impact = ?, updated_at = ? WHERE id = ?",
        (status, new_impact, today_iso, decision_id),
    )
    conn.commit()
    conn.close()
    dec["status"] = status
    dec["impact"] = new_impact
    dec["updated_at"] = today_iso
    return dec


def increment_decision_reuse(decision_id: str) -> Optional[Dict[str, Any]]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM decisions WHERE id = ?", (decision_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return None
    dec = dict(row)
    new_count = int(dec.get("reused_count", 0)) + 1
    today_iso = datetime.date.today().isoformat()
    cursor.execute(
        "UPDATE decisions SET reused_count = ?, updated_at = ? WHERE id = ?",
        (new_count, today_iso, decision_id),
    )
    conn.commit()
    conn.close()
    dec["reused_count"] = new_count
    dec["updated_at"] = today_iso
    return dec


# ===================== REMINDERS CRUD =====================

def get_reminders() -> List[Dict[str, Any]]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM reminders ORDER BY rowid DESC")
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]


def create_reminder(rem: Dict[str, Any]) -> Dict[str, Any]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    rid = rem.get("id") or f"rem-{uuid.uuid4().hex[:6]}"
    record = {
        "id": rid,
        "task_id": rem.get("task_id"),
        "recipient": rem["recipient"],
        "channel": rem.get("channel") or "Slack + Email",
        "priority": rem.get("priority") or "Medium",
        "message": rem["message"],
        "status": rem.get("status") or "Queued",
        "scheduled_for": rem.get("scheduled_for") or (datetime.date.today().isoformat() + " 09:00"),
        "sent_at": rem.get("sent_at"),
    }
    cursor.execute("""
        INSERT INTO reminders (id, task_id, recipient, channel, priority, message, status, scheduled_for, sent_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        record["id"], record["task_id"], record["recipient"], record["channel"],
        record["priority"], record["message"], record["status"], record["scheduled_for"], record["sent_at"],
    ))
    conn.commit()
    conn.close()
    return record


def mark_reminder_sent(reminder_id: str) -> Optional[Dict[str, Any]]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM reminders WHERE id = ?", (reminder_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return None
    rem = dict(row)
    now_iso = datetime.datetime.now().isoformat(timespec="seconds")
    cursor.execute(
        "UPDATE reminders SET status = ?, sent_at = ? WHERE id = ?",
        ("Sent", now_iso, reminder_id),
    )
    conn.commit()
    conn.close()
    rem["status"] = "Sent"
    rem["sent_at"] = now_iso
    return rem


# ===================== WEBHOOKS CRUD (v4.0) =====================

def get_webhooks() -> List[Dict[str, Any]]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM webhooks ORDER BY created_at DESC")
    rows = cursor.fetchall()
    conn.close()
    res = []
    for r in rows:
        item = dict(r)
        item["events"] = _json_loads_safe(item.get("events"), [])
        item["enabled"] = bool(item.get("enabled", 1))
        res.append(item)
    return res


def get_webhook_by_id(webhook_id: str) -> Optional[Dict[str, Any]]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM webhooks WHERE id = ?", (webhook_id,))
    row = cursor.fetchone()
    conn.close()
    if not row:
        return None
    item = dict(row)
    item["events"] = _json_loads_safe(item.get("events"), [])
    item["enabled"] = bool(item.get("enabled", 1))
    return item


def create_webhook(wh: Dict[str, Any]) -> Dict[str, Any]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    wid = wh.get("id") or f"wh-{uuid.uuid4().hex[:6]}"
    now_iso = datetime.datetime.now().isoformat(timespec="seconds")
    record = {
        "id": wid,
        "name": wh["name"],
        "provider": wh.get("provider", "slack"),
        "url": wh["url"],
        "events": wh.get("events") or ["meeting.completed", "tasks.approved"],
        "enabled": bool(wh.get("enabled", True)),
        "last_status": "Never Fired",
        "last_fired_at": None,
        "created_at": now_iso,
    }
    cursor.execute("""
        INSERT INTO webhooks (id, name, provider, url, events, enabled, last_status, last_fired_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        record["id"], record["name"], record["provider"], record["url"],
        json.dumps(record["events"]), 1 if record["enabled"] else 0,
        record["last_status"], record["last_fired_at"], record["created_at"],
    ))
    conn.commit()
    conn.close()
    return record


def toggle_webhook(webhook_id: str, enabled: bool) -> Optional[Dict[str, Any]]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE webhooks SET enabled = ? WHERE id = ?", (1 if enabled else 0, webhook_id))
    conn.commit()
    conn.close()
    return get_webhook_by_id(webhook_id)


def delete_webhook(webhook_id: str) -> bool:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM webhook_logs WHERE webhook_id = ?", (webhook_id,))
    cursor.execute("DELETE FROM webhooks WHERE id = ?", (webhook_id,))
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted


def log_webhook_delivery(
    webhook_id: str,
    webhook_name: str,
    provider: str,
    event: str,
    status_code: int,
    success: bool,
    response_preview: str,
) -> Dict[str, Any]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    now_iso = datetime.datetime.now().isoformat(timespec="seconds")
    lid = f"wl-{uuid.uuid4().hex[:6]}"
    status_label = f"HTTP {status_code} ({'OK' if success else 'Failed'})" if status_code else f"Error: {response_preview[:40]}"

    cursor.execute("""
        INSERT INTO webhook_logs (id, webhook_id, webhook_name, provider, event, status_code, success, response_preview, fired_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (lid, webhook_id, webhook_name, provider, event, status_code, 1 if success else 0, response_preview[:240], now_iso))

    cursor.execute(
        "UPDATE webhooks SET last_status = ?, last_fired_at = ? WHERE id = ?",
        (status_label, now_iso, webhook_id),
    )
    conn.commit()
    conn.close()
    return {
        "id": lid,
        "webhook_id": webhook_id,
        "webhook_name": webhook_name,
        "provider": provider,
        "event": event,
        "status_code": status_code,
        "success": success,
        "response_preview": response_preview[:240],
        "fired_at": now_iso,
    }


def get_webhook_logs(limit: int = 20) -> List[Dict[str, Any]]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM webhook_logs ORDER BY fired_at DESC LIMIT ?", (limit,))
    rows = cursor.fetchall()
    conn.close()
    res = []
    for r in rows:
        item = dict(r)
        item["success"] = bool(item.get("success", 0))
        res.append(item)
    return res


# Initialize tables on module load
init_db()
