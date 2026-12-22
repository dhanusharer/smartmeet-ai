import os
from models import MeetingInput
from agents.orchestrator import MultiAgentOrchestrator
from agents.copilot_agent import CopilotAgent
import database


def run_demo_simulation():
    print("=" * 72)
    print("SMARTMEET AI v3.0 -- MULTI-AGENT PIPELINE & COPILOT VERIFICATION")
    print("=" * 72)

    input_data = MeetingInput(
        title="Sprint 13 Release Readiness Review",
        transcript=(
            "Alex: Good morning team. Let's review our Sprint 13 deliverables.\n"
            "Priya: Dashboard latency dropped by 34% and automated tests are complete.\n"
            "Kevin: The OCR worker queue still has a CPU bottleneck under peak traffic.\n"
            "Alex: We decided to freeze new features until the failover audit passes.\n"
            "Alex: Rahul, please finish the Login UI prototype by Friday.\n"
            "Priya: I will prepare the disaster recovery test plan by next Wednesday.\n"
            "Kevin: Can we confirm Redis staging credentials before Thursday?"
        ),
        speakers=["Alex", "Priya", "Kevin", "Rahul"],
        mode="demo",
    )

    orchestrator = MultiAgentOrchestrator()
    result = orchestrator.run_pipeline(input_data)

    assert result["summary"], "Summary should not be empty"
    assert len(result["tasks"]) >= 2, f"Expected >= 2 tasks, got {len(result['tasks'])}"
    assert len(result["decisions"]) >= 1, "Expected >= 1 decision"
    assert len(result["risks"]) >= 1, "Expected >= 1 risk"
    assert len(result["completed_work"]) >= 1, "Expected >= 1 completed item"
    assert len(result["questions"]) >= 1, "Expected >= 1 open question"
    assert 35 <= result["health_score"] <= 98, "Health score out of range"
    assert len(result["speaker_stats"]) >= 3, "Expected speaker stats"

    print(f"Summary: {result['summary']}")
    print(f"Health Score: {result['health_score']}% | Tone: {result['sentiment_label']}")
    print(f"Decisions ({len(result['decisions'])}): {result['decisions']}")
    print(f"Risks ({len(result['risks'])}): {result['risks']}")
    print(f"Questions ({len(result['questions'])}): {result['questions']}")
    print(f"Memory Matches ({len(result['memory_matches'])}): {[m['meeting_title'] for m in result['memory_matches']]}")
    print(f"Extracted Tasks ({len(result['tasks'])}):")
    for t in result["tasks"]:
        print(f"  - {t['task']} | Owner={t['owner']} | Due={t['deadline']} | Prio={t['priority']} | Hrs={t['estimated_hours']} | Subtasks={len(t['subtasks'])}")

    copilot = CopilotAgent()
    chat_res = copilot.chat("Who is overloaded right now?")
    assert chat_res["answer"], "Copilot answer should not be empty"
    print(f"\nCopilot Workload Check:\n{chat_res['answer']}")

    search_res = copilot.search("Redis")
    assert search_res["total_hits"] >= 1, "Expected hits for Redis"
    print(f"\nSemantic Search ('Redis') -> {search_res['total_hits']} hits: {search_res['answer']}")

    print("\nALL BACKEND PIPELINE ASSERTIONS PASSED!")


if __name__ == "__main__":
    run_demo_simulation()
