import os
import tempfile
from fastapi.testclient import TestClient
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
    EngineSettingsUpdate,
    PrivacyPreviewRequest,
    EnrichedTask,
)
import database
import main


def run_api_tests():
    orig_db = database.DB_FILE
    tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    tmp.close()
    database.DB_FILE = tmp.name

    try:
        database.init_db()
        client = TestClient(main.app)

        # 1. Health & seed verification (v4.0)
        health = main.health_check()
        assert health["status"] == "online" and health["version"] == "4.0.0"

        stats = main.get_dashboard_stats()
        assert stats["total_meetings"] == 3
        assert stats["total_tasks"] == 7
        assert stats["total_decisions"] == 4
        assert stats["rebalance_suggestion"] is not None
        assert len(stats["accountability"]["scorecards"]) >= 3

        # 2. PrivacyGuard PII redaction preview & pipeline integration
        priv = main.preview_pii_redaction(
            PrivacyPreviewRequest(
                text="Email alex@company.com or call 415-555-1234 with key sk-testsecretkey123456."
            )
        )
        assert priv["total_redactions"] == 3
        assert "[REDACTED_EMAIL]" in priv["redacted_text"]
        assert "[REDACTED_PHONE]" in priv["redacted_text"]
        assert "[REDACTED_API_KEY]" in priv["redacted_text"]

        # 3. Orchestrate with Granola-style human_notes, PII redaction, and Cost/ROI
        orch = main.run_orchestration(
            MeetingInput(
                title="v4.0 Full Feature Sync",
                transcript=(
                    "Alex: Good morning team. Contact me at alex@smartmeet.ai.\n"
                    "Priya: Please deploy the Redis monitoring alert by Friday.\n"
                    "Kevin: We decided to standardize on OpenTelemetry tracing.\n"
                    "Rahul: High memory usage is causing occasional API timeouts.\n"
                    "Alex: Can we review failover recovery on Monday?"
                ),
                human_notes="- push back on new UI scope until failover passes\n- prioritize Redis alert",
                redact_pii=True,
                hourly_rate=100.0,
                attendee_count=4,
                currency="$",
                mode="demo",
            )
        )
        mid = orch["meeting_id"]
        pr = orch["pipeline_result"]
        assert len(pr["tasks"]) >= 1
        assert len(pr["decisions"]) >= 1
        assert len(pr["risks"]) >= 1
        assert len(pr["questions"]) >= 1
        assert pr["pii_redacted_count"] >= 1
        assert "[REDACTED_EMAIL]" in pr["transcript"]
        assert pr["estimated_cost"] > 0
        assert 22 <= pr["roi_score"] <= 98
        assert "push back on new ui scope" in pr["summary"].lower()

        # 4. Non-destructive approval + Task CRUD + Audit trail
        approve_res = main.approve_tasks(
            ApproveTasksRequest(
                meeting_id=mid,
                tasks=[EnrichedTask(**t) for t in pr["tasks"]],
            )
        )
        assert approve_res["status"] == "success"
        assert len(main.get_tasks()) >= 8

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
        assert main.delete_task(custom_id)["status"] == "deleted"

        # 5. Knowledge Graph, Pre-Meeting Brief, Meeting Diff & Accountability
        graph = main.get_knowledge_graph()
        assert graph["stats"]["total_nodes"] >= 10
        assert graph["stats"]["total_edges"] >= 10

        brief = main.generate_pre_meeting_brief(
            PreMeetingBriefRequest(topic="OCR Redis Failover", participants=["Kevin", "Priya", "Rahul"])
        )
        assert len(brief["attendee_dossiers"]) == 3
        assert len(brief["talking_points"]) >= 1

        diff = main.compare_two_meetings("m-prev-002", "m-prev-003")
        assert "diff" in diff and diff["meeting_a"]["id"] == "m-prev-002"

        acct = main.get_accountability_analytics()
        assert len(acct["scorecards"]) >= 3 and acct["meeting_roi"]["total_estimated_cost"] > 0

        # 6. Decision lifecycle, Copilot, Search & Auto-Rebalance
        decs = main.get_decisions()
        dec_id = decs[0]["id"]
        assert main.set_decision_status(dec_id, DecisionStatusUpdate(status="Verified"))["decision"]["status"] == "Verified"
        assert main.reuse_decision(dec_id)["decision"]["reused_count"] >= 1

        chat = main.copilot_chat(CopilotChatRequest(query="Who is overloaded right now?"))
        assert "Kevin" in chat["answer"] and len(chat["actions"]) >= 1
        assert main.semantic_search(SearchQueryRequest(query="Redis"))["total_hits"] >= 2
        assert main.rebalance_workload({})["status"] == "rebalanced"

        # 7. Engine Settings + Webhook SSRF Guard & CRUD
        eng = main.update_engine_settings(EngineSettingsUpdate(default_currency="₹", default_hourly_rate=120.0))
        assert eng["default_currency"] == "₹"
        main.update_engine_settings(EngineSettingsUpdate(default_currency="$", default_hourly_rate=85.0))

        # SSRF block check
        ssrf_resp = client.post("/api/webhooks", json={
            "name": "Bad Metadata", "provider": "custom", "url": "http://169.254.169.254/latest/meta-data"
        })
        assert ssrf_resp.status_code == 400

        wh_res = main.add_webhook(WebhookCreateRequest(
            name="Slack Sprint Alerts", provider="slack", url="https://hooks.slack.com/services/T000/B000/XXX"
        ))
        wh_id = wh_res["webhook"]["id"]
        assert main.preview_webhook_payload("slack")["payload"]["blocks"]
        assert main.remove_webhook(wh_id)["status"] == "deleted"

        # 8. WebSocket Live Meeting Coach check
        with client.websocket_connect("/ws/live-meeting") as ws:
            initial = ws.receive_json()
            assert initial["type"] == "metrics_update"
            ws.send_json({"type": "config", "attendees": 5, "hourly_rate": 100, "currency": "$"})
            cfg_frame = ws.receive_json()
            assert cfg_frame["attendees"] == 5
            ws.send_json({"type": "utterance", "speaker": "Alex", "text": "We decided to prioritize failover before Friday."})
            utt_frame = ws.receive_json()
            assert utt_frame["decisions"] >= 1
            assert "Alex" in utt_frame["talk_ratios"]

        # 9. Reminders & Exports (.md & .ics)
        new_rem = main.create_reminder(
            ReminderCreateRequest(recipient="Rahul", channel="Slack + Email", priority="High", message="Check demo deck")
        )
        assert main.send_reminder(new_rem["reminder"]["id"])["reminder"]["status"] == "Sent"
        assert "# v4.0 Full Feature Sync" in main.export_meeting_markdown(mid).body.decode("utf-8")
        ics_text = main.export_tasks_ics().body.decode("utf-8")
        assert "BEGIN:VCALENDAR" in ics_text and "BEGIN:VEVENT" in ics_text

        print("ALL 9 SMARTMEET AI v4.0 FULL-STACK & WEBSOCKET INTEGRATION SUITES PASSED!")
    finally:
        database.DB_FILE = orig_db
        if os.path.exists(tmp.name):
            os.remove(tmp.name)


if __name__ == "__main__":
    run_api_tests()
