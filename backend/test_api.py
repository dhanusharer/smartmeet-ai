import os
import tempfile
from models import (
    MeetingInput,
    ApproveTasksRequest,
    CreateTaskRequest,
    UpdateTaskRequest,
    DecisionStatusUpdate,
    ReminderCreateRequest,
    CopilotChatRequest,
    SearchQueryRequest,
    EnrichedTask,
)
import database
import main


def run_api_tests():
    # Use a temporary SQLite DB so the workspace DB stays clean
    orig_db = database.DB_FILE
    tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    tmp.close()
    database.DB_FILE = tmp.name

    try:
        database.init_db()

        # 1. Health & seed verification
        health = main.health_check()
        assert health["status"] == "online" and health["version"] == "3.0.0"

        stats = main.get_dashboard_stats()
        assert stats["total_meetings"] == 3
        assert stats["total_tasks"] == 7
        assert stats["total_decisions"] == 4
        assert stats["rebalance_suggestion"] is not None

        # 2. Orchestrate new meeting
        orch = main.run_orchestration(
            MeetingInput(
                title="API Integration Test Sync",
                transcript=(
                    "Alex: Good morning team.\n"
                    "Priya: Please deploy the Redis monitoring alert by Friday.\n"
                    "Kevin: We decided to standardize on OpenTelemetry tracing.\n"
                    "Rahul: High memory usage is causing occasional API timeouts.\n"
                    "Alex: Can we review failover recovery on Monday?"
                ),
                mode="demo",
            )
        )
        mid = orch["meeting_id"]
        pr = orch["pipeline_result"]
        assert len(pr["tasks"]) >= 1
        assert len(pr["decisions"]) >= 1
        assert len(pr["risks"]) >= 1
        assert len(pr["questions"]) >= 1
        assert 35 <= pr["health_score"] <= 98

        # 3. Approve tasks (verify non-destructive persistence!)
        approve_res = main.approve_tasks(
            ApproveTasksRequest(
                meeting_id=mid,
                tasks=[EnrichedTask(**t) for t in pr["tasks"]],
            )
        )
        assert approve_res["status"] == "success"
        all_tasks = main.get_tasks()
        assert len(all_tasks) >= 8, f"Expected >= 8 tasks, got {len(all_tasks)}"

        # 4. Create, Patch subtasks & audit history, Delete custom task
        created = main.create_task(
            CreateTaskRequest(
                task="Verify staging rollback script",
                owner="Priya",
                deadline="2026-12-28",
                priority="High",
                estimated_hours=4,
            )
        )
        custom_id = created["task"]["id"]
        patched = main.patch_task(
            custom_id,
            UpdateTaskRequest(
                status="In Progress",
                subtasks=[
                    {"id": "s1", "title": "Dry run rollback", "completed": True},
                    {"id": "s2", "title": "Sign off checklist", "completed": False},
                ],
                actor="Priya",
            ),
        )
        assert patched["task"]["progress_percent"] == 50
        assert len(patched["task"]["history"]) >= 2

        del_res = main.delete_task(custom_id)
        assert del_res["status"] == "deleted"

        # 5. Decision lifecycle update & reuse
        decs = main.get_decisions()
        dec_id = decs[0]["id"]
        upd_dec = main.set_decision_status(dec_id, DecisionStatusUpdate(status="Verified"))
        assert upd_dec["decision"]["status"] == "Verified"
        reused = main.reuse_decision(dec_id)
        assert reused["decision"]["reused_count"] >= 1

        # 6. Copilot chat, Semantic RAG Search & AI Auto-Rebalance
        chat = main.copilot_chat(CopilotChatRequest(query="Who is overloaded right now?"))
        assert "Kevin" in chat["answer"] and len(chat["actions"]) >= 1

        search = main.semantic_search(SearchQueryRequest(query="Redis"))
        assert search["total_hits"] >= 2

        rebal = main.rebalance_workload({})
        assert rebal["status"] == "rebalanced"

        # 7. Reminder creation & send
        new_rem = main.create_reminder(
            ReminderCreateRequest(
                recipient="Rahul",
                channel="Slack + Email",
                priority="High",
                message="Check demo deck before Friday",
            )
        )
        sent = main.send_reminder(new_rem["reminder"]["id"])
        assert sent["reminder"]["status"] == "Sent" and sent["reminder"]["sent_at"]

        # 8. Exports (.md & .ics)
        md_resp = main.export_meeting_markdown(mid)
        assert "# API Integration Test Sync" in md_resp.body.decode("utf-8")

        ics_resp = main.export_tasks_ics()
        ics_text = ics_resp.body.decode("utf-8")
        assert "BEGIN:VCALENDAR" in ics_text and "BEGIN:VEVENT" in ics_text

        print("ALL 8 FULL-STACK API INTEGRATION TEST SUITES PASSED!")
    finally:
        database.DB_FILE = orig_db
        if os.path.exists(tmp.name):
            os.remove(tmp.name)


if __name__ == "__main__":
    run_api_tests()
