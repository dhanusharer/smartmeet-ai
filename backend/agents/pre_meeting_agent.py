import datetime
from typing import List, Dict, Any
import database
from agents.cross_meeting_agent import CrossMeetingAgent, _extract_keywords


class PreMeetingAgent:
    """Pre-Meeting Intelligence Dossier Agent.
    Assembles attendee open/overdue commitments, prior matching decisions, recurring blockers,
    and recommended talking points from SQLite memory before the meeting begins.
    """

    def __init__(self):
        self.cross_agent = CrossMeetingAgent()

    def generate_brief(self, topic: str, participants: List[str]) -> Dict[str, Any]:
        tasks = database.get_all_tasks()
        meetings = database.get_all_meetings()
        decisions = database.get_all_decisions()
        today = datetime.date.today()

        clean_participants = [p.strip() for p in participants if p and p.strip()]
        if not clean_participants:
            clean_participants = sorted({t.get("owner") for t in tasks if t.get("owner") and t.get("owner") not in {"Unassigned", "Team"}})[:5]

        # 1. Per-attendee readiness & open/overdue commitments
        attendee_dossiers: List[Dict[str, Any]] = []
        for person in clean_participants:
            p_tasks = [t for t in tasks if (t.get("owner") or "").lower() == person.lower()]
            open_t = [t for t in p_tasks if t.get("status") != "Completed"]
            blocked_t = [t for t in open_t if t.get("status") == "Blocked"]
            overdue_t = []
            for t in open_t:
                try:
                    if datetime.date.fromisoformat(str(t.get("deadline", ""))) < today:
                        overdue_t.append(t)
                except Exception:
                    pass
            hours = sum(int(t.get("estimated_hours") or 4) for t in open_t)
            cap_pct = int(round((hours / 16.0) * 100))

            attendee_dossiers.append({
                "name": person,
                "open_count": len(open_t),
                "blocked_count": len(blocked_t),
                "overdue_count": len(overdue_t),
                "estimated_hours": hours,
                "capacity_percent": cap_pct,
                "status": "Overloaded" if cap_pct > 100 else ("At Capacity" if cap_pct >= 75 else "Available"),
                "top_items": [
                    {
                        "id": t["id"],
                        "task": t["task"],
                        "deadline": t["deadline"],
                        "status": t["status"],
                        "priority": t["priority"],
                    }
                    for t in open_t[:3]
                ],
            })

        # 2. Topic-matched historical meetings & decisions
        topic_tokens = _extract_keywords(topic)
        related_meetings = []
        for m in meetings:
            m_tokens = _extract_keywords(f"{m.get('title', '')} {m.get('summary', '')} {' '.join(m.get('risks', []))}")
            overlap = len(topic_tokens & m_tokens) if topic_tokens else 1
            if overlap > 0 or not topic_tokens:
                related_meetings.append({
                    "id": m["id"],
                    "title": m["title"],
                    "date": m["date"],
                    "health_score": m.get("health_score", 82),
                    "summary": m.get("summary", "")[:140],
                    "overlap": overlap,
                })
        related_meetings.sort(key=lambda x: (x["overlap"], x["date"]), reverse=True)

        related_decisions = []
        for d in decisions:
            d_tokens = _extract_keywords(f"{d.get('title', '')} {d.get('impact', '')} {d.get('meeting_title', '')}")
            if not topic_tokens or (topic_tokens & d_tokens):
                related_decisions.append(d)
        if not related_decisions:
            related_decisions = decisions[:3]

        # 3. Unresolved questions & recurring blockers
        recap = self.cross_agent.generate_recap()
        open_questions = []
        for m in meetings[:3]:
            for q in m.get("questions", []):
                if q not in open_questions:
                    open_questions.append(q)

        # 4. Synthesized talking points & timeboxed agenda
        talking_points: List[str] = []
        for ad in attendee_dossiers:
            if ad["blocked_count"] > 0 and ad["top_items"]:
                talking_points.append(f"Unblock {ad['name']}: resolve stalled item '{ad['top_items'][0]['task']}' ({ad['blocked_count']} blocked).")
            elif ad["capacity_percent"] > 100:
                talking_points.append(f"Capacity check with {ad['name']} ({ad['capacity_percent']}% load / {ad['estimated_hours']}h) — consider delegating lower-priority scope.")
        if recap.repeated_blockers:
            talking_points.append(f"Address recurring cross-sprint blocker: '{recap.repeated_blockers[0]['topic']}' (appeared {recap.repeated_blockers[0]['count']}x).")
        if open_questions:
            talking_points.append(f"Close open question from prior sync: {open_questions[0]}")
        if not talking_points:
            talking_points.append(f"Align on key milestones, ownership, and target ISO deadlines for '{topic}'.")

        copy_text_lines = [
            f"📋 Pre-Meeting Intelligence Brief — {topic}",
            f"Participants: {', '.join(clean_participants)}",
            "",
            "Key Talking Points:",
            *[f"• {tp}" for tp in talking_points],
            "",
            "Attendee Load Snapshot:",
            *[f"• {a['name']}: {a['open_count']} open ({a['estimated_hours']}h / {a['capacity_percent']}% — {a['status']})" for a in attendee_dossiers],
        ]

        return {
            "topic": topic,
            "generated_at": datetime.datetime.now().isoformat(timespec="seconds"),
            "participants": clean_participants,
            "attendee_dossiers": attendee_dossiers,
            "related_meetings": related_meetings[:3],
            "related_decisions": related_decisions[:4],
            "recurring_blockers": recap.repeated_blockers[:3],
            "open_questions": open_questions[:3],
            "talking_points": talking_points[:5],
            "brief_text": "\n".join(copy_text_lines),
        }
