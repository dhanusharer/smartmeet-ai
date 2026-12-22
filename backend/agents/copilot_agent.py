import re
import datetime
from typing import Dict, Any, List, Optional
import database
from agents.cross_meeting_agent import CrossMeetingAgent, _extract_keywords


class CopilotAgent:
    """Agent #11: Real SQLite-Grounded AI Execution Copilot, Semantic RAG Search,
    and Executable Workload Auto-Rebalancer.
    """

    def __init__(self):
        self.cross_agent = CrossMeetingAgent()

    def chat(self, query: str) -> Dict[str, Any]:
        tasks = database.get_all_tasks()
        meetings = database.get_all_meetings()
        decisions = database.get_all_decisions()
        recap = self.cross_agent.generate_recap()
        today = datetime.date.today()

        q_lower = (query or "").strip().lower()
        actions: List[Dict[str, Any]] = []

        # Helper lists
        open_tasks = [t for t in tasks if t.get("status") != "Completed"]
        blocked_tasks = [t for t in open_tasks if t.get("status") == "Blocked"]
        high_tasks = [t for t in open_tasks if t.get("priority") == "High"]
        overdue_tasks = []
        for t in open_tasks:
            try:
                if datetime.date.fromisoformat(str(t.get("deadline", ""))) < today:
                    overdue_tasks.append(t)
            except Exception:
                pass

        # 1. Check if user asks about a specific team member / owner
        all_owners = sorted({t.get("owner") for t in tasks if t.get("owner")})
        matched_owner = next((o for o in all_owners if o.lower() in q_lower), None)
        if matched_owner and not any(k in q_lower for k in ["overload", "balance", "who is"]):
            o_tasks = [t for t in tasks if t.get("owner", "").lower() == matched_owner.lower()]
            o_open = [t for t in o_tasks if t.get("status") != "Completed"]
            o_hours = sum(int(t.get("estimated_hours") or 4) for t in o_open)
            lines = [f"👤 **{matched_owner}'s Live Workload** ({len(o_open)} open / {len(o_tasks)} total, ~{o_hours} hrs):"]
            for t in o_tasks[:6]:
                lines.append(f"• [{t['status']}] {t['task']} ({t['priority']}, Due: {t['deadline']})")
            if o_open:
                actions.append({
                    "label": f"🔔 Send Reminder to {matched_owner} for '{o_open[0]['task'][:32]}'",
                    "action_type": "send_reminder",
                    "payload": {"task_id": o_open[0]["id"], "recipient": matched_owner, "message": f"Follow-up on: {o_open[0]['task']}"},
                })
            return {"answer": "\n".join(lines), "actions": actions, "sources": len(o_tasks)}

        # 2. Workload / Overload analysis
        if any(k in q_lower for k in ["overload", "capacity", "workload", "who is", "rebalance", "busy"]):
            owners = recap.overdue_by_owner
            lines = ["📊 **Real-Time Team Capacity Breakdown** (16 hr sprint threshold):"]
            for o in owners:
                flag = "🔴 OVERLOADED" if o["capacity_percent"] > 100 else ("🟡 AT CAPACITY" if o["capacity_percent"] >= 75 else "🟢 AVAILABLE")
                lines.append(f"• {o['owner']}: {o['capacity_percent']}% ({o['estimated_hours']}h across {o['open']} open tasks) — {flag}")

            rebal = self.compute_rebalance_suggestion()
            if rebal:
                lines.append(
                    f"\n💡 **AI Recommendation:** Reassign '{rebal['task_title']}' from {rebal['from_owner']} to {rebal['to_owner']} "
                    f"to reduce {rebal['from_owner']}'s load by {rebal['hours']} hrs."
                )
                actions.append({
                    "label": f"⚡ Reassign '{rebal['task_title'][:30]}' ({rebal['from_owner']} → {rebal['to_owner']})",
                    "action_type": "rebalance",
                    "payload": {"task_id": rebal["task_id"], "new_owner": rebal["to_owner"]},
                })
            return {"answer": "\n".join(lines), "actions": actions, "sources": len(tasks)}

        # 3. Blockers & Bottlenecks
        if any(k in q_lower for k in ["block", "bottleneck", "stuck", "dependency", "release"]):
            lines = []
            if blocked_tasks:
                lines.append(f"🔴 **Active Blocked Tasks ({len(blocked_tasks)}):**")
                for t in blocked_tasks:
                    dep = f" (Depends on: {t['depends_on']})" if t.get("depends_on") else ""
                    lines.append(f"• {t['task']} — Owner: {t['owner']}{dep}")
                    actions.append({
                        "label": f"✅ Unblock & Move '{t['task'][:28]}' to In Progress",
                        "action_type": "update_status",
                        "payload": {"task_id": t["id"], "status": "In Progress"},
                    })
            else:
                lines.append("✨ Zero tasks are currently marked Blocked!")

            if recap.repeated_blockers:
                lines.append("\n⚠️ **Recurring Cross-Meeting Blockers:**")
                for b in recap.repeated_blockers[:3]:
                    lines.append(f"• {b['topic']} (Mentioned {b['count']}x — {b['severity']})")
            return {"answer": "\n".join(lines), "actions": actions[:2], "sources": len(blocked_tasks) + len(recap.repeated_blockers)}

        # 4. Sprint Health / Score explanation
        if any(k in q_lower for k in ["health", "score", "velocity", "status", "how are we"]):
            completed_cnt = recap.completed_count
            lines = [
                f"📈 **Live Execution & Sprint Health Overview:**",
                f"• Execution Completion Rate: **{recap.execution_rate}%** ({completed_cnt}/{recap.total_previous_tasks} tasks completed)",
                f"• Decision Stability: **{recap.decision_stability}%** across {len(decisions)} tracked decisions",
                f"• Risk Factors: **{len(blocked_tasks)} blocked**, **{len(overdue_tasks)} overdue**, **{len(high_tasks)} high-priority open**",
            ]
            if meetings:
                lines.append(f"• Latest Meeting Health: **{meetings[0].get('health_score', 82)}%** ({meetings[0]['title']})")
            if overdue_tasks:
                t0 = overdue_tasks[0]
                actions.append({
                    "label": f"📅 Extend overdue '{t0['task'][:26]}' deadline +2 days",
                    "action_type": "extend_deadline",
                    "payload": {"task_id": t0["id"], "days": 2},
                })
            rebal = self.compute_rebalance_suggestion()
            if rebal:
                actions.append({
                    "label": f"⚡ Auto-Rebalance: Move '{rebal['task_title'][:24]}' → {rebal['to_owner']}",
                    "action_type": "rebalance",
                    "payload": {"task_id": rebal["task_id"], "new_owner": rebal["to_owner"]},
                })
            return {"answer": "\n".join(lines), "actions": actions, "sources": len(tasks) + len(meetings)}

        # 5. Deadline & Risk inquiries
        if any(k in q_lower for k in ["risk", "deadline", "overdue", "due", "urgent", "high priority", "high-priority"]):
            lines = []
            if overdue_tasks:
                lines.append(f"🔥 **Overdue Tasks ({len(overdue_tasks)}):**")
                for t in overdue_tasks[:4]:
                    lines.append(f"• {t['task']} — {t['owner']} (Was due {t['deadline']})")
                    actions.append({
                        "label": f"📅 Reschedule '{t['task'][:26]}' (+2 days)",
                        "action_type": "extend_deadline",
                        "payload": {"task_id": t["id"], "days": 2},
                    })
            if high_tasks:
                lines.append(f"\n⚡ **High-Priority Open Tasks ({len(high_tasks)}):**")
                for t in high_tasks[:4]:
                    lines.append(f"• {t['task']} — {t['owner']} (Due {t['deadline']}, {t['status']})")
            if not lines:
                lines.append("🎯 No overdue or critical-risk tasks detected right now!")
            return {"answer": "\n".join(lines), "actions": actions[:2], "sources": len(overdue_tasks) + len(high_tasks)}

        # 6. Decisions / Agenda
        if any(k in q_lower for k in ["decision", "agreed", "decide"]):
            lines = [f"⚖️ **Tracked Decisions ({len(decisions)}, Stability {recap.decision_stability}%):**"]
            for d in decisions[:6]:
                lines.append(f"• [{d['status']}] {d['title']} (from {d.get('meeting_title', 'Meeting')}, reused {d.get('reused_count', 0)}x)")
            return {"answer": "\n".join(lines), "actions": actions, "sources": len(decisions)}

        if any(k in q_lower for k in ["agenda", "next meeting", "follow-up", "followup"]):
            lines = ["📝 **AI-Generated Next Sync Agenda:**"]
            for i, item in enumerate(recap.next_meeting_agenda, 1):
                lines.append(f"{i}. {item}")
            return {"answer": "\n".join(lines), "actions": actions, "sources": len(meetings)}

        # 7. General semantic keyword search across SQLite meetings + tasks + decisions
        search_res = self.search(query)
        lines = [search_res["answer"]]
        return {"answer": "\n".join(lines), "actions": actions, "sources": search_res["total_hits"]}

    def search(self, query: str) -> Dict[str, Any]:
        """Real full-text & semantic keyword RAG search across meetings, tasks, and decisions."""
        tasks = database.get_all_tasks()
        meetings = database.get_all_meetings()
        decisions = database.get_all_decisions()

        q_clean = (query or "").strip()
        q_lower = q_clean.lower()
        q_tokens = _extract_keywords(q_clean) or set(re.findall(r'[a-z0-9]{2,}', q_lower))

        matched_tasks = []
        matched_meetings = []
        matched_decisions = []

        # Shortcut natural language filters
        if "high" in q_lower and "priorit" in q_lower:
            matched_tasks = [t for t in tasks if t.get("priority") == "High"]
        elif "blocked" in q_lower or "blocker" in q_lower:
            matched_tasks = [t for t in tasks if t.get("status") == "Blocked"]
        elif "completed" in q_lower or "done" in q_lower:
            matched_tasks = [t for t in tasks if t.get("status") == "Completed"]
        elif "risk" in q_lower:
            matched_meetings = [m for m in meetings if m.get("risks")]
            matched_tasks = [t for t in tasks if t.get("status") == "Blocked" or t.get("priority") == "High"]
        else:
            for t in tasks:
                hay = f"{t.get('task', '')} {t.get('owner', '')} {t.get('context', '')} {t.get('deadline', '')} {t.get('status', '')}".lower()
                if q_lower in hay or (q_tokens and any(tok in hay for tok in q_tokens)):
                    score = sum(2 if tok in t.get("task", "").lower() else 1 for tok in q_tokens)
                    matched_tasks.append((score, t))
            matched_tasks.sort(key=lambda x: x[0], reverse=True)
            matched_tasks = [t for _, t in matched_tasks[:8]]

            for m in meetings:
                hay = f"{m.get('title', '')} {m.get('summary', '')} {m.get('transcript', '')} {' '.join(m.get('decisions', []))} {' '.join(m.get('risks', []))}".lower()
                if q_lower in hay or (q_tokens and any(tok in hay for tok in q_tokens)):
                    score = sum(1 for tok in q_tokens if tok in hay)
                    matched_meetings.append((score, m))
            matched_meetings.sort(key=lambda x: x[0], reverse=True)
            matched_meetings = [m for _, m in matched_meetings[:5]]

            for d in decisions:
                hay = f"{d.get('title', '')} {d.get('owner', '')} {d.get('status', '')} {d.get('impact', '')}".lower()
                if q_lower in hay or (q_tokens and any(tok in hay for tok in q_tokens)):
                    matched_decisions.append(d)

        # Build concise grounded RAG summary answer
        summary_parts = []
        if matched_tasks:
            top_t = "; ".join(f"{t['task']} ({t['owner']}, {t['status']})" for t in matched_tasks[:3])
            summary_parts.append(f"Found {len(matched_tasks)} matching task(s): {top_t}.")
        if matched_decisions:
            top_d = "; ".join(f"{d['title']} [{d['status']}]" for d in matched_decisions[:2])
            summary_parts.append(f"Matching decision(s): {top_d}.")
        if matched_meetings:
            top_m = ", ".join(f"'{m['title']}' ({m['date']})" for m in matched_meetings[:3])
            summary_parts.append(f"Mentioned in {len(matched_meetings)} meeting(s): {top_m}.")

        if not summary_parts:
            answer = f"No exact matches found for '{q_clean}' across {len(meetings)} meetings and {len(tasks)} tasks. Try searching by owner name, priority ('high priority'), 'blocked', or a topic like 'OCR' or 'Redis'."
        else:
            answer = " ".join(summary_parts)

        return {
            "query": q_clean,
            "answer": answer,
            "tasks": matched_tasks,
            "meetings": matched_meetings,
            "decisions": matched_decisions,
            "total_hits": len(matched_tasks) + len(matched_meetings) + len(matched_decisions),
        }

    def compute_rebalance_suggestion(self) -> Optional[Dict[str, Any]]:
        """Find the best single task reassignment from the most overloaded owner to the least loaded teammate."""
        tasks = database.get_all_tasks()
        recap = self.cross_agent.generate_recap()
        owners = [o for o in recap.overdue_by_owner if o["owner"] not in {"Unassigned", "Team"}]
        if len(owners) < 2:
            return None

        heaviest = owners[0]
        lightest = owners[-1]
        if heaviest["owner"] == lightest["owner"] or heaviest["estimated_hours"] <= lightest["estimated_hours"] + 3:
            return None

        # Pick a movable non-completed task owned by heaviest
        candidates = [
            t for t in tasks
            if t.get("owner") == heaviest["owner"] and t.get("status") in {"Pending", "In Progress", "Blocked"}
        ]
        if not candidates:
            return None

        # Prefer Pending task so active work isn't disrupted
        candidates.sort(key=lambda t: (0 if t.get("status") == "Pending" else 1, int(t.get("estimated_hours") or 4)))
        chosen = candidates[0]
        return {
            "task_id": chosen["id"],
            "task_title": chosen["task"],
            "from_owner": heaviest["owner"],
            "to_owner": lightest["owner"],
            "hours": int(chosen.get("estimated_hours") or 4),
            "from_load_before": heaviest["capacity_percent"],
            "to_load_before": lightest["capacity_percent"],
        }

    def execute_rebalance(self, task_id: Optional[str] = None, new_owner: Optional[str] = None) -> Dict[str, Any]:
        if task_id and new_owner:
            task = database.get_task_by_id(task_id)
            if not task:
                return {"status": "noop", "message": "Task not found."}
            old_owner = task["owner"]
            updated = database.update_task_fields(task_id, {"owner": new_owner}, actor="AI Workload Balancer")
            return {
                "status": "rebalanced",
                "task": updated,
                "from_owner": old_owner,
                "to_owner": new_owner,
                "message": f"Reassigned '{task['task']}' from {old_owner} to {new_owner}.",
            }

        suggestion = self.compute_rebalance_suggestion()
        if not suggestion:
            return {"status": "balanced", "message": "Team workload is already balanced — no reassignment needed."}

        updated = database.update_task_fields(
            suggestion["task_id"],
            {"owner": suggestion["to_owner"]},
            actor="AI Workload Balancer",
        )
        return {
            "status": "rebalanced",
            "task": updated,
            "from_owner": suggestion["from_owner"],
            "to_owner": suggestion["to_owner"],
            "hours": suggestion["hours"],
            "message": f"Rebalanced '{suggestion['task_title']}' ({suggestion['hours']} hrs) from {suggestion['from_owner']} → {suggestion['to_owner']}.",
        }
