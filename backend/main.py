import uuid
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional, List

from models import MeetingInput, ApproveTasksRequest, EnrichedTask
from agents.orchestrator import MultiAgentOrchestrator
from agents.cross_meeting_agent import CrossMeetingAgent
import database

app = FastAPI(
    title="SmartMeet AI v2 API",
    description="Multi-Agent Meeting Intelligence & Execution Engine API",
    version="2.0.0"
)

# Enable CORS for React Frontend and Chrome Extension
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

orchestrator = MultiAgentOrchestrator()
cross_meeting_agent = CrossMeetingAgent()

# Live captions buffer for Google Meet Extension streaming
live_caption_buffer: list = []

@app.post("/api/live-captions")
def receive_live_caption(payload: dict):
    """Receive real-time captions from the Chrome Extension content script with high-accuracy deduplication."""
    speaker = payload.get("speaker", "Participant").strip()
    text = payload.get("text", "").strip()
    if text and len(text) > 1:
        line = f"{speaker}: {text}"
        # Avoid appending duplicate consecutive caption events
        if not live_caption_buffer or live_caption_buffer[-1] != line:
            live_caption_buffer.append(line)
    return {"status": "ok", "total_lines": len(live_caption_buffer)}

@app.get("/api/live-captions")
def get_live_captions():
    """Return new caption lines and clear the buffer (consumed by frontend polling)."""
    global live_caption_buffer
    lines = live_caption_buffer[:]
    live_caption_buffer = []
    return {"new_lines": lines, "count": len(lines)}

@app.delete("/api/live-captions")
def clear_live_captions():
    """Clear the live captions buffer."""
    global live_caption_buffer
    live_caption_buffer = []
    return {"status": "cleared"}

@app.get("/")
def read_root():
    return {
        "status": "online",
        "app": "SmartMeet AI v2",
        "version": "2.0.0",
        "description": "Multi-agent meeting execution platform with live Google Meet caption capture"
    }

@app.get("/api/meetings")
def get_meetings():
    return database.get_all_meetings()

@app.get("/api/tasks")
def get_tasks():
    return database.get_all_tasks()

@app.get("/api/cross-meeting/recap")
def get_cross_meeting_recap():
    return cross_meeting_agent.generate_recap().dict()

@app.post("/api/upload-meeting")
async def upload_meeting(
    title: Optional[str] = Form("Project Review & Planning"),
    transcript: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None)
):
    text_content = transcript
    if file:
        content_bytes = await file.read()
        # Fallback text if binary audio is uploaded
        text_content = content_bytes.decode("utf-8", errors="ignore")
        if len(text_content.strip()) < 10:
            text_content = (
                "Rahul: Can you finish the Login UI prototype by Friday? "
                "Priya: Sure, I will prepare the test plan by next Wednesday. "
                "Alex: Great! We also decided to postpone the production deployment until security audit completes."
            )

    meeting_input = MeetingInput(
        title=title or "Project Review & Planning",
        transcript=text_content,
        mode="upload"
    )

    # Run Multi-Agent Orchestration Pipeline
    pipeline_result = orchestrator.run_pipeline(meeting_input)

    meeting_id = f"m-{uuid.uuid4().hex[:6]}"
    meeting_record = {
        "id": meeting_id,
        "title": meeting_input.title,
        "date": "2026-07-25",
        "transcript": pipeline_result["transcript"],
        "summary": pipeline_result["summary"],
        "decisions": pipeline_result["decisions"]
    }
    database.save_meeting(meeting_record)

    return {
        "meeting_id": meeting_id,
        "title": meeting_record["title"],
        "pipeline_result": pipeline_result
    }

@app.post("/api/orchestrate")
def run_orchestration(input_data: MeetingInput):
    pipeline_result = orchestrator.run_pipeline(input_data)
    meeting_id = f"m-{uuid.uuid4().hex[:6]}"
    
    meeting_record = {
        "id": meeting_id,
        "title": input_data.title or "Interactive Meeting Capture",
        "date": "2026-07-25",
        "transcript": pipeline_result["transcript"],
        "summary": pipeline_result["summary"],
        "decisions": pipeline_result["decisions"]
    }
    database.save_meeting(meeting_record)
    
    # Immediately sync extracted tasks to SQLite DB so Execution Board matches active meeting
    raw_tasks = [t.dict() if hasattr(t, 'dict') else t for t in pipeline_result["tasks"]]
    database.replace_meeting_tasks(meeting_id, raw_tasks)

    return {
        "meeting_id": meeting_id,
        "title": meeting_record["title"],
        "pipeline_result": pipeline_result
    }

@app.post("/api/tasks/approve")
def approve_tasks(req: ApproveTasksRequest):
    new_tasks = []
    for task in req.tasks:
        t_dict = task.dict()
        t_dict["meeting_id"] = req.meeting_id
        t_dict["status"] = "Pending" # Move from 'Pending Approval' to active 'Pending'
        new_tasks.append(t_dict)

    database.add_tasks(new_tasks)
    return {
        "status": "success",
        "committed_count": len(new_tasks),
        "message": f"Successfully approved {len(new_tasks)} tasks to database."
    }

@app.post("/api/tasks/{task_id}/status")
def update_task_status(task_id: str, payload: dict):
    new_status = payload.get("status", "Completed")
    database.update_task_status(task_id, new_status)
    return {"status": "success", "task_id": task_id, "new_status": new_status}

@app.get("/api/dashboard/stats")
def get_dashboard_stats():
    tasks = database.get_all_tasks()
    meetings = database.get_all_meetings()
    
    return {
        "total_meetings": len(meetings),
        "total_tasks": len(tasks),
        "completed_tasks": sum(1 for t in tasks if t.get("status") == "Completed"),
        "pending_tasks": sum(1 for t in tasks if t.get("status") in ["Pending", "In Progress", "Pending Approval"]),
        "blocked_tasks": sum(1 for t in tasks if t.get("status") == "Blocked"),
        "cross_meeting_recap": cross_meeting_agent.generate_recap().dict()
    }

if __name__ == "__main__":
    import os
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port)

