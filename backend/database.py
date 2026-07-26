import sqlite3
import os
import json
from typing import Dict, List, Any

DB_FILE = os.path.join(os.path.dirname(__file__), "smartmeet.db")

def get_db_connection():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn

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
            decisions TEXT NOT NULL
        )
    """)

    # Create Tasks table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id TEXT PRIMARY KEY,
            meeting_id TEXT,
            task TEXT NOT NULL,
            context TEXT,
            owner TEXT NOT NULL,
            deadline TEXT NOT NULL,
            priority TEXT NOT NULL,
            confidence REAL NOT NULL,
            status TEXT NOT NULL,
            cross_meeting_note TEXT,
            FOREIGN KEY (meeting_id) REFERENCES meetings (id)
        )
    """)

    # Create Reminders table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS reminders (
            id TEXT PRIMARY KEY,
            task_id TEXT,
            recipient TEXT NOT NULL,
            message TEXT NOT NULL,
            status TEXT NOT NULL,
            sent_at TEXT,
            FOREIGN KEY (task_id) REFERENCES tasks (id)
        )
    """)

    conn.commit()

    # Check if seed data exists
    cursor.execute("SELECT COUNT(*) as count FROM meetings")
    if cursor.fetchone()["count"] == 0:
        seed_db(cursor, conn)

    conn.close()

def seed_db(cursor, conn):
    # Seed past meeting
    cursor.execute("""
        INSERT INTO meetings (id, title, date, transcript, summary, decisions)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (
        "m-prev-001",
        "Sprint Planning & Architecture Sync (July 20)",
        "2026-07-20",
        "Alex: Welcome team. Rahul, please start working on the Auth module by July 25. Priya, we need the initial Database Schema by July 24. Also, Alex will draft the API specs.",
        "Team aligned on Sprint 12 deliverables. Auth module assigned to Rahul, DB Schema to Priya.",
        json.dumps(["Use FastAPI for backend services", "Adopt Chrome Extension for live tab audio capture"])
    ))

    # Seed past tasks for Cross-Meeting Intelligence
    tasks_seed = [
        ("t-101", "m-prev-001", "Develop Authentication & JWT Module", "Auth Module", "Rahul", "2026-07-25", "High", 0.95, "Completed", "Completed during previous sprint."),
        ("t-102", "m-prev-001", "Design Initial PostgreSQL Database Schema", "DB Architecture", "Priya", "2026-07-24", "High", 0.92, "Completed", "Completed and committed to repo."),
        ("t-103", "m-prev-001", "Draft OpenAPI Swagger Specification", "API Specs", "Alex", "2026-07-28", "Medium", 0.89, "Pending", "Carried over to current meeting."),
        ("t-104", "m-prev-001", "Configure Redis Celery Worker Pipeline", "Scheduler", "Alex", "2026-07-26", "High", 0.85, "Blocked", "Blocked waiting for infrastructure setup.")
    ]

    for t in tasks_seed:
        cursor.execute("""
            INSERT INTO tasks (id, meeting_id, task, context, owner, deadline, priority, confidence, status, cross_meeting_note)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, t)

    # Seed reminder
    cursor.execute("""
        INSERT INTO reminders (id, task_id, recipient, message, status, sent_at)
        VALUES (?, ?, ?, ?, ?, ?)
    """, ("r-1", "t-103", "alex@smartmeet.ai", "Reminder: Draft OpenAPI Swagger Specification is due on 2026-07-28", "Queued", None))

    conn.commit()

# Database CRUD functions
def get_all_meetings() -> List[Dict[str, Any]]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM meetings")
    rows = cursor.fetchall()
    result = []
    for r in rows:
        m = dict(r)
        m["decisions"] = json.loads(m["decisions"])
        result.append(m)
    conn.close()
    return result

def save_meeting(meeting: Dict[str, Any]):
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT OR REPLACE INTO meetings (id, title, date, transcript, summary, decisions)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (
        meeting["id"],
        meeting["title"],
        meeting["date"],
        meeting["transcript"],
        meeting["summary"],
        json.dumps(meeting["decisions"])
    ))
    conn.commit()
    conn.close()

def get_all_tasks() -> List[Dict[str, Any]]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM tasks")
    rows = cursor.fetchall()
    result = [dict(r) for r in rows]
    conn.close()
    return result

def replace_meeting_tasks(meeting_id: str, new_tasks: List[Dict[str, Any]]):
    """Replaces current active meeting tasks with newly extracted meeting tasks in SQLite."""
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Remove existing non-completed tasks to sync execution board with active meeting
    cursor.execute("DELETE FROM tasks WHERE status != 'Completed'")

    for t in new_tasks:
        cursor.execute("""
            INSERT OR REPLACE INTO tasks (id, meeting_id, task, context, owner, deadline, priority, confidence, status, cross_meeting_note)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            t["id"],
            meeting_id,
            t["task"],
            t.get("context"),
            t["owner"],
            t["deadline"],
            t["priority"],
            t["confidence"],
            t.get("status", "Pending"),
            t.get("cross_meeting_note", "Extracted from active meeting pipeline.")
        ))

    conn.commit()
    conn.close()

def add_tasks(new_tasks: List[Dict[str, Any]]):
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    for t in new_tasks:
        cursor.execute("""
            INSERT OR REPLACE INTO tasks (id, meeting_id, task, context, owner, deadline, priority, confidence, status, cross_meeting_note)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            t["id"],
            t.get("meeting_id"),
            t["task"],
            t.get("context"),
            t["owner"],
            t["deadline"],
            t["priority"],
            t["confidence"],
            t["status"],
            t.get("cross_meeting_note")
        ))
    conn.commit()
    conn.close()

def update_task_status(task_id: str, new_status: str):
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE tasks SET status = ? WHERE id = ?", (new_status, task_id))
    conn.commit()
    conn.close()

def get_reminders() -> List[Dict[str, Any]]:
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM reminders")
    rows = cursor.fetchall()
    result = [dict(r) for r in rows]
    conn.close()
    return result

# Initialize tables on module load
init_db()
