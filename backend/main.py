import uuid
import json
import asyncio
import datetime
from typing import Optional
from fastapi import FastAPI, File, UploadFile, Form, HTTPException, WebSocket, WebSocketDisconnect, BackgroundTasks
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
    PreMeetingBriefRequest,
    WebhookCreateRequest,
    WebhookToggleRequest,
    EngineSettingsUpdate,
    PrivacyPreviewRequest,
)
from agents.orchestrator import MultiAgentOrchestrator
from agents.cross_meeting_agent import CrossMeetingAgent
from agents.copilot_agent import CopilotAgent
from agents.pre_meeting_agent import PreMeetingAgent
from agents.privacy_guard import PrivacyGuard
from agents.webhook_dispatcher import WebhookDispatcher
from agents.llm_enhancer_agent import engine_settings
from agents.intent_classifier import IntentClassifier
import database

app = FastAPI(
    title="SmartMeet AI v4.0 API",
    description="Autonomous Multi-Agent Meeting Intelligence, Knowledge Graph, Live WebSocket Coach & Execution OS API",
    version="4.0.0",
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
pre_meeting_agent = PreMeetingAgent()
privacy_guard = PrivacyGuard()
webhook_dispatcher = WebhookDispatcher()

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
        "human_notes": pipeline_result.get("human_notes", ""),
        "estimated_cost": pipeline_result.get("estimated_cost", 0.0),
        "currency": pipeline_result.get("currency", "$"),
        "roi_score": pipeline_result.get("roi_score", 82),
        "chbae_verdict": pipeline_result.get("chbae_verdict", "Productive Execution Sync"),
        "pii_redacted_count": pipeline_result.get("pii_redacted_count", 0),
        "engine_used": pipeline_result.get("engine_used", "Local 11-Agent Engine"),
    }


@app.get("/")
def read_root():
    return {
        "status": "online",
        "app": "SmartMeet AI v4.0",
        "version": "4.0.0",
        "agents": 14,
        "engine": engine_settings.active_engine_label(),
        "description": "Multi-agent meeting intelligence, knowledge graph, WebSocket coach & execution OS",
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "online",
        "version": "4.0.0",
        "engine": engine_settings.active_engine_label(),
        "timestamp": datetime.datetime.now().isoformat(timespec="seconds"),
    }


# ===================== WEBSOCKET LIVE MEETING COACH (v4.0) =====================

@app.websocket("/ws/live-meeting")
async def live_meeting_coach_ws(websocket: WebSocket):
    """Real-time bidirectional WebSocket streaming burn-rate cost, talk ratios,
    live Chrome Extension captions, and AI coaching nudges every second.
    """
    await websocket.accept()
    state = {
        "elapsed_seconds": 0,
        "attendees": 4,
        "hourly_rate": engine_settings.default_hourly_rate,
        "currency": engine_settings.default_currency,
        "speaker_words": {},
        "decisions": 0,
        "actions": 0,
        "risks": 0,
        "active": True,
    }

    def ingest_utterance(speaker: str, text: str):
        spk = (speaker or "Participant").strip() or "Participant"
        words = len((text or "").split())
        if words > 0:
            state["speaker_words"][spk] = state["speaker_words"].get(spk, 0) + words
        intent, _ = IntentClassifier.classify(text or "")
        if intent == "Decision":
            state["decisions"] += 1
        elif intent == "Action":
            state["actions"] += 1
        elif intent == "Risk":
            state["risks"] += 1

    def build_metrics_frame(new_captions=None):
        total_w = sum(state["speaker_words"].values())
        ratios = {
            spk: round((w / max(total_w, 1)) * 100, 1)
            for spk, w in sorted(state["speaker_words"].items(), key=lambda kv: kv[1], reverse=True)
        }
        cost_per_sec = (state["attendees"] * state["hourly_rate"]) / 3600.0
        est_cost = round(state["elapsed_seconds"] * cost_per_sec, 2)
        coach = orchestrator.meeting_intelligence_agent.generate_live_coaching_tip(
            elapsed_seconds=state["elapsed_seconds"],
            speaker_words=state["speaker_words"],
            decisions_detected=state["decisions"],
            actions_detected=state["actions"],
            risks_detected=state["risks"],
        )
        return {
            "type": "metrics_update",
            "elapsed_seconds": state["elapsed_seconds"],
            "estimated_cost": est_cost,
            "currency": state["currency"],
            "attendees": state["attendees"],
            "hourly_rate": state["hourly_rate"],
            "talk_ratios": ratios,
            "decisions": state["decisions"],
            "actions": state["actions"],
            "risks": state["risks"],
            "coaching": coach,
            "new_captions": new_captions or [],
        }

    async def ticker():
        global live_caption_buffer
        while state["active"]:
            await asyncio.sleep(1)
            state["elapsed_seconds"] += 1
            pulled = []
            if live_caption_buffer:
                pulled = live_caption_buffer[:]
                live_caption_buffer = []
                for line in pulled:
                    if ":" in line:
                        s, t = line.split(":", 1)
                        ingest_utterance(s, t)
                    else:
                        ingest_utterance("Participant", line)
            await websocket.send_text(json.dumps(build_metrics_frame(pulled)))

    ticker_task = asyncio.create_task(ticker())
    try:
        # Send immediate initial state frame
        await websocket.send_text(json.dumps(build_metrics_frame()))
        while True:
            raw = await websocket.receive_text()
            msg = json.loads(raw)
            mtype = msg.get("type")
            if mtype == "config":
                if msg.get("attendees"):
                    state["attendees"] = max(1, int(msg["attendees"]))
                if msg.get("hourly_rate"):
                    state["hourly_rate"] = max(1.0, float(msg["hourly_rate"]))
                if msg.get("currency") in {"$", "₹", "€"}:
                    state["currency"] = msg["currency"]
            elif mtype == "utterance":
                ingest_utterance(msg.get("speaker", "Participant"), msg.get("text", ""))
            elif mtype == "reset":
                state["elapsed_seconds"] = 0
                state["speaker_words"] = {}
                state["decisions"] = 0
                state["actions"] = 0
                state["risks"] = 0
            await websocket.send_text(json.dumps(build_metrics_frame()))
    except (WebSocketDisconnect, Exception):
        state["active"] = False
    finally:
        state["active"] = False
        ticker_task.cancel()


# ===================== LIVE CAPTIONS =====================

@app.post("/api/live-captions")
def receive_live_caption(payload: dict):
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


@app.get("/api/meetings/compare")
def compare_two_meetings(a: str, b: str):
    """Side-by-side structural comparison between any two archived meetings."""
    res = cross_meeting_agent.compare_meetings(a, b)
    if "error" in res:
        raise HTTPException(status_code=404, detail=res["error"])
    return res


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
    background_tasks: BackgroundTasks,
    title: Optional[str] = Form("Project Review & Planning"),
    transcript: Optional[str] = Form(None),
    human_notes: Optional[str] = Form(None),
    redact_pii: Optional[bool] = Form(False),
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
        human_notes=human_notes,
        redact_pii=redact_pii,
        mode="upload",
    )
    pipeline_result = orchestrator.run_pipeline(meeting_input)
    meeting_id = f"m-{uuid.uuid4().hex[:6]}"
    meeting_record = _build_meeting_record(meeting_id, meeting_input.title, pipeline_result)
    database.save_meeting(meeting_record)

    background_tasks.add_task(
        webhook_dispatcher.dispatch_event,
        "meeting.completed",
        {
            "title": meeting_record["title"],
            "summary": pipeline_result["summary"],
            "health_score": pipeline_result["health_score"],
            "tasks": pipeline_result["tasks"],
        },
    )

    return {
        "meeting_id": meeting_id,
        "title": meeting_record["title"],
        "date": meeting_record["date"],
        "pipeline_result": pipeline_result,
    }


@app.post("/api/orchestrate")
def run_orchestration(input_data: MeetingInput, background_tasks: BackgroundTasks = None):
    effective_title = (input_data.title or "").strip() or "Interactive Meeting Capture"
    input_data.title = effective_title
    pipeline_result = orchestrator.run_pipeline(input_data)
    meeting_id = f"m-{uuid.uuid4().hex[:6]}"

    meeting_record = _build_meeting_record(meeting_id, effective_title, pipeline_result)
    database.save_meeting(meeting_record)

    if background_tasks is not None:
        background_tasks.add_task(
            webhook_dispatcher.dispatch_event,
            "meeting.completed",
            {
                "title": meeting_record["title"],
                "summary": pipeline_result["summary"],
                "health_score": pipeline_result["health_score"],
                "tasks": pipeline_result["tasks"],
            },
        )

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
        (
            f"**Date:** {meeting['date']} | **Health Score:** {meeting.get('health_score', 82)}% | "
            f"**Tone:** {meeting.get('sentiment_label', 'Constructive')} | "
            f"**ROI:** {meeting.get('roi_score', 82)}% ({meeting.get('chbae_verdict', 'Productive Execution Sync')}) | "
            f"**Est. Cost:** {meeting.get('currency', '$')}{meeting.get('estimated_cost', 0.0)}"
        ),
        "",
        "## Executive Summary",
        meeting.get("summary", ""),
    ]
    if meeting.get("human_notes"):
        md.extend(["", "## Host Shorthand Focus Notes", meeting["human_notes"]])

    md.append("\n## Key Decisions")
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
def approve_tasks(req: ApproveTasksRequest, background_tasks: BackgroundTasks = None):
    new_tasks = []
    for task in req.tasks:
        t_dict = task.model_dump()
        t_dict["meeting_id"] = req.meeting_id
        if not t_dict.get("status") or "Approval" in t_dict["status"]:
            t_dict["status"] = "Pending"
        new_tasks.append(t_dict)

    database.add_tasks(new_tasks)
    if background_tasks is not None:
        background_tasks.add_task(
            webhook_dispatcher.dispatch_event,
            "tasks.approved",
            {
                "title": f"{len(new_tasks)} Action Items Approved",
                "summary": f"Human verification gate approved {len(new_tasks)} task(s) for execution.",
                "tasks": new_tasks,
            },
        )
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
    tasks = [t for t in database.get_all_tasks() if t.get("status") != "Completed"]
    now_stamp = datetime.datetime.utcnow().strftime("%Y%m%dT%H%M%SZ")

    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//SmartMeet AI//Execution OS v4.0//EN",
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


# ===================== v4.0 PRE-MEETING BRIEF, KNOWLEDGE GRAPH & ACCOUNTABILITY =====================

@app.post("/api/briefing/pre-meeting")
def generate_pre_meeting_brief(req: PreMeetingBriefRequest):
    return pre_meeting_agent.generate_brief(req.topic, req.participants)


@app.get("/api/memory/graph")
def get_knowledge_graph():
    return cross_meeting_agent.build_knowledge_graph()


@app.get("/api/analytics/accountability")
def get_accountability_analytics():
    return cross_meeting_agent.compute_owner_accountability()


# ===================== v4.0 ENGINE SETTINGS, PRIVACY GUARD & WEBHOOK STUDIO =====================

@app.get("/api/settings/engine")
def get_engine_settings():
    return engine_settings.public_view()


@app.post("/api/settings/engine")
def update_engine_settings(req: EngineSettingsUpdate):
    return engine_settings.update(req.model_dump(exclude_none=True))


@app.post("/api/privacy/preview")
def preview_pii_redaction(req: PrivacyPreviewRequest):
    masked, counts = privacy_guard.redact(req.text)
    return {
        "redacted_text": masked,
        "counts": counts,
        "total_redactions": privacy_guard.total_redactions(counts),
    }


@app.get("/api/webhooks")
def list_webhooks():
    return {"webhooks": database.get_webhooks(), "logs": database.get_webhook_logs(20)}


@app.post("/api/webhooks")
def add_webhook(req: WebhookCreateRequest):
    ok, err = webhook_dispatcher.validate_url(req.url)
    if not ok:
        raise HTTPException(status_code=400, detail=err)
    record = database.create_webhook(req.model_dump())
    return {"status": "created", "webhook": record}


@app.patch("/api/webhooks/{webhook_id}")
def patch_webhook(webhook_id: str, req: WebhookToggleRequest):
    updated = database.toggle_webhook(webhook_id, req.enabled)
    if not updated:
        raise HTTPException(status_code=404, detail="Webhook not found")
    return {"status": "updated", "webhook": updated}


@app.delete("/api/webhooks/{webhook_id}")
def remove_webhook(webhook_id: str):
    deleted = database.delete_webhook(webhook_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Webhook not found")
    return {"status": "deleted", "webhook_id": webhook_id}


@app.post("/api/webhooks/{webhook_id}/test")
def test_webhook(webhook_id: str):
    wh = database.get_webhook_by_id(webhook_id)
    if not wh:
        raise HTTPException(status_code=404, detail="Webhook not found")
    tasks = database.get_all_tasks()[:3]
    log = webhook_dispatcher.fire_single(
        wh,
        "test.ping",
        {
            "title": "SmartMeet AI v4.0 Connection Test",
            "summary": "Outbound webhook verified successfully from SmartMeet AI Integration Studio.",
            "health_score": 94,
            "tasks": tasks,
        },
    )
    return {"status": "fired", "log": log}


@app.get("/api/webhooks/preview/{provider}")
def preview_webhook_payload(provider: str):
    tasks = database.get_all_tasks()[:3]
    meetings = database.get_all_meetings()
    sample_title = meetings[0]["title"] if meetings else "Sprint 12 Sync"
    sample_summary = meetings[0]["summary"] if meetings else "Executive brief summary."
    payload = webhook_dispatcher.build_payload(
        provider,
        "meeting.completed",
        {"title": sample_title, "summary": sample_summary, "health_score": 93, "tasks": tasks},
    )
    return {"provider": provider, "payload": payload}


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
    accountability = cross_meeting_agent.compute_owner_accountability()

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
        "engine_label": engine_settings.active_engine_label(),
        "rebalance_suggestion": rebalance_suggestion,
        "accountability": accountability,
        "cross_meeting_recap": recap,
    }


if __name__ == "__main__":
    import os
    import uvicorn

    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port)
