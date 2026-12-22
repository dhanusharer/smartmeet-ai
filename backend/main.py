import uuid
import datetime
from typing import Optional
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse

from models import (
    MeetingInput,
    ApproveTasksRequest,
    CreateTaskRequest,
    UpdateTaskRequest,
    DecisionStatusUpdate,
    ReminderCreateRequest,
    CopilotChatRequest,
    SearchQueryRequest,
)
from agents.orchestrator import MultiAgentOrchestrator
from agents.cross_meeting_agent import CrossMeetingAgent
from agents.copilot_agent import CopilotAgent
import database

app = FastAPI(
    title="SmartMeet AI v3.0 API",
    description="Multi-Agent Meeting Intelligence, Organizational Memory & Execution OS API",
    version="3.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

orchestrator = MultiAgentOrchestrator()
cross_meeting_agent = CrossMeetingAgent()
copilot_agent = CopilotAgent()

# Live captions buffer for Google Meet Extension streaming
live_caption_buffer: list = []


def _build_meeting_record(meeting_id: str, title: str, pipeline_result: dict) -> dict:
    return {
        "id": meeting_id,
        "title": title,
        "date": datetime.date.today().isoformat(),
        "transcript": pipeline_result["transcript"],
        "summary": pipeline_result["summary"],
        "decisions": pipeline_result["decisions"],
        "risks": pipeline_result.get("risks", []),
        "completed_work": pipeline_result.get("completed_work", []),
        "speakers": pipeline_result.get("speakers", []),
        "speaker_stats": pipeline_result.get("speaker_stats", []),
        "questions": pipeline_result.get("questions", []),
        "health_score": pipeline_result.get("health_score", 82),
        "health_breakdown": pipeline_result.get("health_breakdown", []),
        "sentiment_label": pipeline_result.get("sentiment_label", "Constructive"),
        "sentiment_score": pipeline_result.get("sentiment_score", 0.65),
        "duration_minutes": pipeline_result.get("estimated_duration_minutes", 20),
        "overall_confidence": pipeline_result.get("overall_confidence", 0.92),
        "followup_agenda": pipeline_result.get("followup_agenda", []),
        "followup_digest": pipeline_result.get("followup_digest", ""),
    }


@app.get("/")
def read_root():
    return {
        "status": "online",
        "app": "SmartMeet AI v3.0",
        "version": "3.0.0",
        "agents": 11,
        "description": "Multi-agent meeting intelligence, organizational memory & execution platform",
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "online",
        "version": "3.0.0",
        "engine": "Local 11-Agent Intelligence Engine + SQLite",
        "timestamp": datetime.datetime.now().isoformat(timespec="seconds"),
    }


# ===================== LIVE CAPTIONS =====================

@app.post("/api/live-captions")
def receive_live_caption(payload: dict):
    """Receive real-time captions from the Chrome Extension content script with deduplication."""
    speaker = str(payload.get("speaker", "Participant")).strip() or "Participant"
    text = str(payload.get("text", "")).strip()
    if text and len(text) > 1:
        line = f"{speaker}: {text}"
        if not live_caption_buffer or live_caption_buffer[-1] != line:
            live_caption_buffer.append(line)
    return {"status": "ok", "total_lines": len(live_caption_buffer)}


@app.get("/api/live-captions")
def get_live_captions():
    global live_caption_buffer
    lines = live_caption_buffer[:]
    live_caption_buffer = []
    return {"new_lines": lines, "count": len(lines)}


@app.delete("/api/live-captions")
def clear_live_captions():
    global live_caption_buffer
    live_caption_buffer = []
    return {"status": "cleared"}


# ===================== MEETINGS & PIPELINE =====================

@app.get("/api/meetings")
def get_meetings():
    return database.get_all_meetings()


@app.get("/api/meetings/{meeting_id}")
def get_meeting_detail(meeting_id: str):
    meeting = database.get_meeting_by_id(meeting_id)
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    tasks = [t for t in database.get_all_tasks() if t.get("meeting_id") == meeting_id]
    decisions = [d for d in database.get_all_decisions() if d.get("meeting_id") == meeting_id]
    return {"meeting": meeting, "tasks": tasks, "decisions": decisions}


@app.delete("/api/meetings/{meeting_id}")
def delete_meeting(meeting_id: str):
    deleted = database.delete_meeting(meeting_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return {"status": "deleted", "meeting_id": meeting_id}


@app.post("/api/upload-meeting")
async def upload_meeting(
    title: Optional[str] = Form("Project Review & Planning"),
    transcript: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
):
    text_content = transcript or ""
    effective_title = (title or "").strip()

    if file:
        content_bytes = await file.read()
        decoded = content_bytes.decode("utf-8", errors="ignore")
        if len(decoded.strip()) >= 10:
            text_content = decoded
        elif not text_content.strip():
            text_content = (
                "Rahul: Can you finish the Login UI prototype by Friday?\n"
                "Priya: Sure, I will prepare the test plan by next Wednesday.\n"
                "Alex: Great! We also decided to postpone the production deployment until security audit completes."
            )
        if not effective_title and file.filename:
            effective_title = file.filename.rsplit(".", 1)[0].replace("_", " ").replace("-", " ").title()

    if not effective_title:
        effective_title = "Uploaded Meeting Transcript"

    meeting_input = MeetingInput(
        title=effective_title,
        transcript=text_content,
        mode="upload",
    )
    pipeline_result = orchestrator.run_pipeline(meeting_input)
    meeting_id = f"m-{uuid.uuid4().hex[:6]}"
    meeting_record = _build_meeting_record(meeting_id, meeting_input.title, pipeline_result)
    database.save_meeting(meeting_record)

    return {
        "meeting_id": meeting_id,
        "title": meeting_record["title"],
        "date": meeting_record["date"],
        "pipeline_result": pipeline_result,
    }


@app.post("/api/orchestrate")
def run_orchestration(input_data: MeetingInput):
    effective_title = (input_data.title or "").strip() or "Interactive Meeting Capture"
    input_data.title = effective_title
    pipeline_result = orchestrator.run_pipeline(input_data)
    meeting_id = f"m-{uuid.uuid4().hex[:6]}"

    meeting_record = _build_meeting_record(meeting_id, effective_title, pipeline_result)
    database.save_meeting(meeting_record)

    return {
        "meeting_id": meeting_id,
        "title": meeting_record["title"],
        "date": meeting_record["date"],
        "pipeline_result": pipeline_result,
    }


@app.get("/api/meetings/{meeting_id}/export/markdown")
def export_meeting_markdown(meeting_id: str):
    meeting = database.get_meeting_by_id(meeting_id)
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    tasks = [t for t in database.get_all_tasks() if t.get("meeting_id") == meeting_id]

    md = [
        f"# {meeting['title']}",
        f"**Date:** {meeting['date']} | **Health Score:** {meeting.get('health_score', 82)}% | **Tone:** {meeting.get('sentiment_label', 'Constructive')} | **Duration:** ~{meeting.get('duration_minutes', 20)} min",
        "",
        "## Executive Summary",
        meeting.get("summary", ""),
        "",
        "## Key Decisions",
    ]
    for d in meeting.get("decisions", []) or ["None recorded"]:
        md.append(f"- {d}")

    md.append("\n## Risks & Challenges")
    for r in meeting.get("risks", []) or ["None flagged"]:
        md.append(f"- ⚠️ {r}")

    md.append("\n## Completed Milestones")
    for c in meeting.get("completed_work", []) or ["None recorded"]:
        md.append(f"- ✅ {c}")

    md.append("\n## Action Items")
    if tasks:
        md.append("| Task | Owner | Deadline | Priority | Status |")
        md.append("|---|---|---|---|---|")
        for t in tasks:
            md.append(f"| {t['task']} | {t['owner']} | {t['deadline']} | {t['priority']} | {t['status']} |")
    else:
        md.append("_No committed tasks linked to this meeting._")

    if meeting.get("followup_agenda"):
        md.append("\n## Next Meeting Follow-Up Agenda")
        for i, item in enumerate(meeting["followup_agenda"], 1):
            md.append(f"{i}. {item}")

    md.append("\n## Full Transcript\n```text")
    md.append(meeting.get("transcript", ""))
    md.append("```")

    return PlainTextResponse(
        content="\n".join(md),
        media_type="text/markdown",
        headers={"Content-Disposition": f'attachment; filename="smartmeet-{meeting_id}.md"'},
    )


# ===================== TASKS CRUD & EXECUTION =====================

@app.get("/api/tasks")
def get_tasks():
    return database.get_all_tasks()


@app.post("/api/tasks")
def create_task(req: CreateTaskRequest):
    task_id = f"t-{uuid.uuid4().hex[:6]}"
    now_iso = datetime.datetime.now().isoformat(timespec="seconds")
    t_dict = req.model_dump()
    t_dict["id"] = task_id
    t_dict["confidence"] = 1.0
    t_dict["confidence_level"] = "Human Verified"
    t_dict["ai_reason"] = "Created manually on Execution Board"
    t_dict["origin_meeting"] = "Direct Execution Board Entry"
    t_dict["history"] = [{"timestamp": now_iso, "action": "Task created manually", "author": req.assigned_by or "User"}]
    database.add_tasks([t_dict])
    return {"status": "created", "task": database.get_task_by_id(task_id)}


@app.post("/api/tasks/approve")
def approve_tasks(req: ApproveTasksRequest):
    new_tasks = []
    for task in req.tasks:
        t_dict = task.model_dump()
        t_dict["meeting_id"] = req.meeting_id
        if not t_dict.get("status") or "Approval" in t_dict["status"]:
            t_dict["status"] = "Pending"
        new_tasks.append(t_dict)

    database.add_tasks(new_tasks)
    return {
        "status": "success",
        "committed_count": len(new_tasks),
        "message": f"Successfully approved and committed {len(new_tasks)} task(s) to SQLite.",
    }


@app.patch("/api/tasks/{task_id}")
def patch_task(task_id: str, req: UpdateTaskRequest):
    updates = req.model_dump(exclude_none=True)
    actor = updates.pop("actor", "User")
    updated = database.update_task_fields(task_id, updates, actor=actor)
    if not updated:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"status": "updated", "task": updated}


@app.post("/api/tasks/{task_id}/status")
def update_task_status(task_id: str, payload: dict):
    new_status = payload.get("status", "Completed")
    actor = payload.get("actor", "User")
    updated = database.update_task_status(task_id, new_status, actor=actor)
    if not updated:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"status": "success", "task_id": task_id, "new_status": new_status, "task": updated}


@app.delete("/api/tasks/{task_id}")
def delete_task(task_id: str):
    deleted = database.delete_task(task_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"status": "deleted", "task_id": task_id}


@app.post("/api/tasks/rebalance")
def rebalance_workload(payload: Optional[dict] = None):
    payload = payload or {}
    return copilot_agent.execute_rebalance(
        task_id=payload.get("task_id"),
        new_owner=payload.get("new_owner"),
    )


@app.get("/api/tasks/export/ics")
def export_tasks_ics():
    """Generate a standards-compliant .ics calendar file for all open task deadlines."""
    tasks = [t for t in database.get_all_tasks() if t.get("status") != "Completed"]
    now_stamp = datetime.datetime.utcnow().strftime("%Y%m%dT%H%M%SZ")

    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//SmartMeet AI//Execution OS v3.0//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
    ]
    for t in tasks:
        try:
            d = datetime.date.fromisoformat(str(t.get("deadline", "")))
        except Exception:
            d = datetime.date.today() + datetime.timedelta(days=3)
        dt_start = d.strftime("%Y%m%d")
        dt_end = (d + datetime.timedelta(days=1)).strftime("%Y%m%d")
        summary = str(t["task"]).replace("\n", " ").replace(",", "\\,")
        desc = f"Owner: {t.get('owner')} | Priority: {t.get('priority')} | Status: {t.get('status')}".replace(",", "\\,")
        lines.extend([
            "BEGIN:VEVENT",
            f"UID:{t['id']}@smartmeet.ai",
            f"DTSTAMP:{now_stamp}",
            f"DTSTART;VALUE=DATE:{dt_start}",
            f"DTEND;VALUE=DATE:{dt_end}",
            f"SUMMARY:[SmartMeet {t.get('priority', 'Med')}] {summary}",
            f"DESCRIPTION:{desc}",
            "END:VEVENT",
        ])
    lines.append("END:VCALENDAR")

    return PlainTextResponse(
        content="\r\n".join(lines),
        media_type="text/calendar",
        headers={"Content-Disposition": 'attachment; filename="smartmeet-deadlines.ics"'},
    )


# ===================== DECISIONS LIFECYCLE =====================

@app.get("/api/decisions")
def get_decisions():
    return database.get_all_decisions()


@app.post("/api/decisions/{decision_id}/status")
def set_decision_status(decision_id: str, req: DecisionStatusUpdate):
    updated = database.update_decision_status(decision_id, req.status, req.impact)
    if not updated:
        raise HTTPException(status_code=404, detail="Decision not found")
    return {"status": "updated", "decision": updated}


@app.post("/api/decisions/{decision_id}/reuse")
def reuse_decision(decision_id: str):
    updated = database.increment_decision_reuse(decision_id)
    if not updated:
        raise HTTPException(status_code=404, detail="Decision not found")
    return {"status": "reused", "decision": updated}


# ===================== REMINDERS =====================

@app.get("/api/reminders")
def get_reminders():
    return database.get_reminders()


@app.post("/api/reminders")
def create_reminder(req: ReminderCreateRequest):
    record = database.create_reminder(req.model_dump())
    return {"status": "created", "reminder": record}


@app.post("/api/reminders/{reminder_id}/send")
def send_reminder(reminder_id: str):
    updated = database.mark_reminder_sent(reminder_id)
    if not updated:
        raise HTTPException(status_code=404, detail="Reminder not found")
    return {"status": "sent", "reminder": updated}


# ===================== AI COPILOT & SEMANTIC RAG SEARCH =====================

@app.post("/api/copilot/chat")
def copilot_chat(req: CopilotChatRequest):
    return copilot_agent.chat(req.query)


@app.post("/api/search/query")
def semantic_search(req: SearchQueryRequest):
    return copilot_agent.search(req.query)


# ===================== CROSS-MEETING & DASHBOARD STATS =====================

@app.get("/api/cross-meeting/recap")
def get_cross_meeting_recap():
    return cross_meeting_agent.generate_recap().model_dump()


@app.get("/api/dashboard/stats")
def get_dashboard_stats():
    tasks = database.get_all_tasks()
    meetings = database.get_all_meetings()
    decisions = database.get_all_decisions()
    reminders = database.get_reminders()
    recap = cross_meeting_agent.generate_recap().model_dump()
    rebalance_suggestion = copilot_agent.compute_rebalance_suggestion()

    avg_health = (
        int(round(sum(int(m.get("health_score") or 82) for m in meetings) / len(meetings)))
        if meetings
        else 82
    )

    return {
        "total_meetings": len(meetings),
        "total_tasks": len(tasks),
        "completed_tasks": sum(1 for t in tasks if t.get("status") == "Completed"),
        "pending_tasks": sum(1 for t in tasks if t.get("status") in ["Pending", "In Progress", "Pending Approval", "Pending Approval (Review Needed)"]),
        "blocked_tasks": sum(1 for t in tasks if t.get("status") == "Blocked"),
        "total_decisions": len(decisions),
        "total_reminders": len(reminders),
        "sent_reminders": sum(1 for r in reminders if r.get("status") == "Sent"),
        "avg_health_score": avg_health,
        "rebalance_suggestion": rebalance_suggestion,
        "cross_meeting_recap": recap,
    }


if __name__ == "__main__":
    import os
    import uvicorn

    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port)
