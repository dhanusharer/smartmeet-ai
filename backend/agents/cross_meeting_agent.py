import re
import datetime
from typing import List, Dict, Any, Set
from collections import Counter
from models import EnrichedTask, ValidatedTaskList, CrossMeetingRecap
import database

STOP_WORDS = {
    'this', 'that', 'with', 'from', 'they', 'them', 'have', 'been', 'will', 'would',
    'could', 'should', 'there', 'their', 'about', 'after', 'before', 'which', 'where',
    'while', 'under', 'into', 'over', 'more', 'most', 'some', 'such', 'only', 'also',
    'team', 'meeting', 'sprint', 'project', 'please', 'need', 'needs', 'still', 'just'
}


def _extract_keywords(text: str) -> Set[str]:
    words = re.findall(r'[a-zA-Z0-9]{4,}', (text or "").lower())
    return {w for w in words if w not in STOP_WORDS}


class CrossMeetingAgent:
    """Cross-Meeting Agent: Reconciles extracted tasks with historical meeting memory,
    mines real recurring blockers, computes semantic memory matches across meetings,
    generates Delta Briefings, Decision Stability metrics, and Next-Meeting Agendas.
    """

    def reconcile(self, validated_data: ValidatedTaskList) -> ValidatedTaskList:
        existing_tasks = database.get_all_tasks()

        for new_task in validated_data.tasks:
            n_words = _extract_keywords(new_task.task)
            best_match = None
            best_score = 0.0

            for old_task in existing_tasks:
                o_words = _extract_keywords(old_task.get("task", ""))
                if not n_words or not o_words:
                    continue
                overlap = len(n_words & o_words) / max(min(len(n_words), len(o_words)), 1)
                if old_task.get("owner", "").lower() == (new_task.owner or "").lower():
                    overlap += 0.15
                if overlap > best_score:
                    best_score = overlap
                    best_match = old_task

            if best_match and best_score >= 0.50:
                pct = min(98, int(round(best_score * 100)))
                new_task.cross_meeting_note = (
                    f"{pct}% match with prior task '{best_match['task']}' "
                    f"(Status: {best_match.get('status', 'Pending')}, Owner: {best_match.get('owner')}). "
                    f"Target deadline synced to {new_task.deadline}."
                )
            else:
                new_task.cross_meeting_note = "New action item logged in organizational memory."

        return validated_data

    def find_memory_matches_for_transcript(self, current_title: str, transcript: str, exclude_id: str = "") -> List[Dict[str, Any]]:
        """Find historically similar meetings using Jaccard token similarity."""
        meetings = database.get_all_meetings()
        decisions = database.get_all_decisions()
        dec_by_meeting: Dict[str, List[Dict[str, Any]]] = {}
        for d in decisions:
            dec_by_meeting.setdefault(d.get("meeting_id", ""), []).append(d)

        cur_tokens = _extract_keywords(f"{current_title} {transcript}")
        if not cur_tokens:
            return []

        matches: List[Dict[str, Any]] = []
        for m in meetings:
            if m.get("id") == exclude_id:
                continue
            m_text = f"{m.get('title', '')} {m.get('summary', '')} {' '.join(m.get('decisions', []))} {' '.join(m.get('risks', []))}"
            m_tokens = _extract_keywords(m_text)
            if not m_tokens:
                continue
            shared = cur_tokens & m_tokens
            if not shared:
                continue
            # Dice-style similarity scaled into realistic match %
            sim = (2.0 * len(shared)) / (len(cur_tokens) + len(m_tokens))
            match_pct = min(97, max(42, int(round(sim * 210))))
            if len(shared) >= 2:
                m_decs = dec_by_meeting.get(m["id"], [])
                top_dec = m_decs[0] if m_decs else None
                matches.append({
                    "meeting_id": m["id"],
                    "meeting_title": m["title"],
                    "date": m["date"],
                    "similarity_percent": match_pct,
                    "shared_topics": sorted(list(shared))[:5],
                    "reusable_decision_id": top_dec["id"] if top_dec else None,
                    "reusable_decision": top_dec["title"] if top_dec else (m.get("decisions") or [None])[0],
                    "reused_count": top_dec["reused_count"] if top_dec else 0,
                })

        matches.sort(key=lambda x: x["similarity_percent"], reverse=True)
        return matches[:4]

    def generate_recap(self) -> CrossMeetingRecap:
        tasks = database.get_all_tasks()
        meetings = database.get_all_meetings()
        decisions = database.get_all_decisions()
        today = datetime.date.today()

        total = len(tasks)
        completed = sum(1 for t in tasks if t.get("status") == "Completed")
        pending = sum(1 for t in tasks if t.get("status") in ["Pending", "In Progress", "Pending Approval", "Pending Approval (Review Needed)"])
        blocked = sum(1 for t in tasks if t.get("status") == "Blocked")

        overdue_count = 0
        for t in tasks:
            if t.get("status") == "Completed":
                continue
            try:
                if datetime.date.fromisoformat(str(t.get("deadline", ""))) < today:
                    overdue_count += 1
            except Exception:
                pass

        exec_rate = round((completed / max(total, 1)) * 100, 1) if total > 0 else 0.0

        # Real Decision Stability from decisions table
        if decisions:
            changed_cnt = sum(1 for d in decisions if d.get("status") == "Changed")
            decision_stability = round(((len(decisions) - changed_cnt) / len(decisions)) * 100, 1)
        else:
            decision_stability = 100.0

        # 1. Real Recurring Blockers mined from meeting risks + blocked tasks
        repeated_blockers = self._mine_recurring_blockers(meetings, tasks)

        # 2. Real Owner Workload & Overdue Breakdown
        owner_map: Dict[str, Dict[str, Any]] = {}
        for t in tasks:
            owner = t.get("owner") or "Unassigned"
            if owner not in owner_map:
                owner_map[owner] = {
                    "owner": owner,
                    "total": 0,
                    "open": 0,
                    "completed": 0,
                    "overdue": 0,
                    "blocked": 0,
                    "estimated_hours": 0,
                    "available_hours": 16,
                }
            entry = owner_map[owner]
            entry["total"] += 1
            if t.get("status") == "Completed":
                entry["completed"] += 1
            else:
                entry["open"] += 1
                entry["estimated_hours"] += int(t.get("estimated_hours") or 4)
                if t.get("status") == "Blocked":
                    entry["blocked"] += 1
                try:
                    if datetime.date.fromisoformat(str(t.get("deadline", ""))) < today:
                        entry["overdue"] += 1
                except Exception:
                    pass

        overdue_by_owner = []
        for data in owner_map.values():
            cap_pct = int(round((data["estimated_hours"] / max(data["available_hours"], 1)) * 100))
            status = "Overloaded" if cap_pct > 100 else ("At Capacity" if cap_pct >= 75 else "Available")
            data["capacity_percent"] = cap_pct
            data["status"] = status
            overdue_by_owner.append(data)
        overdue_by_owner.sort(key=lambda x: x["estimated_hours"], reverse=True)

        # 3. Weekly / Meeting Velocity Trends from real meetings & tasks
        weekly_trends = []
        ordered_meetings = list(reversed(meetings[-5:]))
        for idx, m in enumerate(ordered_meetings, 1):
            m_tasks = [t for t in tasks if t.get("meeting_id") == m["id"]]
            m_done = sum(1 for t in m_tasks if t.get("status") == "Completed")
            rate = int(round((m_done / len(m_tasks)) * 100)) if m_tasks else int(m.get("health_score") or 80)
            weekly_trends.append({
                "week": m["date"][5:] if len(m.get("date", "")) >= 10 else f"M{idx}",
                "label": m["title"][:22],
                "tasks": len(m_tasks),
                "completed": m_done,
                "completion_rate": rate,
                "health_score": int(m.get("health_score") or 82),
            })

        # 4. Real Semantic Memory Matches for the latest meeting
        memory_matches = []
        if len(meetings) >= 2:
            latest = meetings[0]
            memory_matches = self.find_memory_matches_for_transcript(
                latest.get("title", ""),
                f"{latest.get('summary', '')} {latest.get('transcript', '')}",
                exclude_id=latest.get("id", ""),
            )

        # 5. Real Delta Briefing ("What Changed Since Last Meeting?")
        delta_briefing = self._build_delta_briefing(meetings, tasks, decisions)

        # 6. Auto-Generated Next Meeting Agenda
        next_meeting_agenda = self._build_next_agenda(tasks, repeated_blockers, meetings)

        # 7. Project DNA computed dynamically from DB
        top_owner = overdue_by_owner[0]["owner"] if overdue_by_owner else "Team"
        top_blocker = repeated_blockers[0]["topic"][:28] if repeated_blockers else "None"
        latest_title = meetings[0]["title"][:28] if meetings else "Active Sprint"
        entity_count = len(meetings) + len(tasks) + len(decisions) + sum(len(m.get("risks", [])) + len(m.get("speakers", [])) for m in meetings)
        project_dna = {
            "focus": latest_title,
            "meetings_indexed": len(meetings),
            "linked_entities": entity_count,
            "top_risk": top_blocker,
            "heaviest_owner": top_owner,
            "decision_stability": decision_stability,
            "open_blockers": blocked,
        }

        # 8. Evidence-Based Dynamic AI Insights
        ai_insights = self._build_ai_insights(meetings, tasks, repeated_blockers, overdue_by_owner, decision_stability)

        topics = [
            f"{m.get('title', 'Meeting')}: {(m.get('summary') or '')[:85]}..."
            for m in meetings[:5]
        ]

        text_recap = (
            f"Tracking {total} tasks and {len(decisions)} decisions across {len(meetings)} meetings. "
            f"Execution Rate: {exec_rate}% | Decision Stability: {decision_stability}% | "
            f"{completed} Completed, {pending} Active, {blocked} Blocked."
        )

        return CrossMeetingRecap(
            total_previous_tasks=total,
            completed_count=completed,
            pending_count=pending,
            blocked_count=blocked,
            overdue_count=overdue_count,
            execution_rate=exec_rate,
            decision_stability=decision_stability,
            topics_needing_followup=topics,
            repeated_blockers=repeated_blockers,
            overdue_by_owner=overdue_by_owner,
            weekly_trends=weekly_trends,
            memory_matches=memory_matches,
            delta_briefing=delta_briefing,
            next_meeting_agenda=next_meeting_agenda,
            project_dna=project_dna,
            ai_insights=ai_insights,
            status_recap_text=text_recap,
        )

    def _mine_recurring_blockers(self, meetings: List[Dict[str, Any]], tasks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Cluster risks across meetings and blocked tasks to detect recurring blockers."""
        clusters: List[Dict[str, Any]] = []

        for m in reversed(meetings):
            for risk in m.get("risks", []):
                r_tokens = _extract_keywords(risk)
                placed = False
                for c in clusters:
                    if len(r_tokens & c["tokens"]) >= 2 or (r_tokens & c["tokens"] and len(r_tokens) <= 3):
                        c["tokens"] |= r_tokens
                        if m["title"] not in c["meetings"]:
                            c["meetings"].append(m["title"])
                            c["dates"].append(m["date"])
                        c["count"] += 1
                        placed = True
                        break
                if not placed:
                    clusters.append({
                        "topic": risk,
                        "tokens": set(r_tokens),
                        "meetings": [m["title"]],
                        "dates": [m["date"]],
                        "count": 1,
                        "severity": "High" if any(w in risk.lower() for w in ['block', 'bottleneck', 'failover', 'outage', 'security', 'cpu']) else "Medium",
                    })

        # Fold in currently blocked tasks
        for t in tasks:
            if t.get("status") != "Blocked":
                continue
            t_tokens = _extract_keywords(f"{t.get('task', '')} {t.get('depends_on', '')}")
            placed = False
            for c in clusters:
                if len(t_tokens & c["tokens"]) >= 1:
                    c["count"] += 1
                    c["severity"] = "High"
                    placed = True
                    break
            if not placed:
                clusters.append({
                    "topic": f"Blocked Task: {t['task']}",
                    "tokens": t_tokens,
                    "meetings": [t.get("origin_meeting") or "Active Sprint"],
                    "dates": [t.get("deadline") or ""],
                    "count": 1,
                    "severity": "High",
                })

        clusters.sort(key=lambda x: (x["count"], x["severity"] == "High"), reverse=True)
        results = []
        for c in clusters[:5]:
            timeline = " ➔ ".join(c["dates"][-3:]) if c["dates"] else "Active"
            results.append({
                "topic": c["topic"],
                "count": c["count"],
                "severity": c["severity"],
                "meetings": c["meetings"],
                "timeline": timeline,
            })
        return results

    def _build_delta_briefing(self, meetings: List[Dict[str, Any]], tasks: List[Dict[str, Any]], decisions: List[Dict[str, Any]]) -> Dict[str, Any]:
        if len(meetings) < 2:
            return {
                "from_meeting": "Baseline",
                "to_meeting": meetings[0]["title"] if meetings else "Current",
                "items": [
                    f"Indexed {len(meetings)} meeting(s) and {len(tasks)} total tasks",
                    f"{sum(1 for t in tasks if t.get('status') == 'Completed')} tasks completed so far",
                ],
            }

        latest = meetings[0]
        prev = meetings[1]
        health_delta = int(latest.get("health_score") or 80) - int(prev.get("health_score") or 80)
        new_risks = [r for r in latest.get("risks", []) if r not in prev.get("risks", [])]
        resolved_risks = [r for r in prev.get("risks", []) if r not in latest.get("risks", [])]
        new_tasks_cnt = sum(1 for t in tasks if t.get("meeting_id") == latest["id"])
        completed_cnt = sum(1 for t in tasks if t.get("status") == "Completed")
        changed_decs = sum(1 for d in decisions if d.get("status") == "Changed")

        items = [
            f"Health Score: {prev.get('health_score', 80)}% ➔ {latest.get('health_score', 80)}% ({'+' if health_delta >= 0 else ''}{health_delta}%)",
            f"Completed Milestones: {len(latest.get('completed_work', []))} logged ({completed_cnt} total tasks completed)",
            f"New Action Items: +{new_tasks_cnt} extracted from '{latest['title']}'",
            f"Risks Delta: {len(new_risks)} new risk(s), {len(resolved_risks)} resolved | {changed_decs} decision(s) modified",
        ]
        return {
            "from_meeting": prev["title"],
            "from_date": prev["date"],
            "to_meeting": latest["title"],
            "to_date": latest["date"],
            "health_delta": health_delta,
            "items": items,
        }

    def _build_next_agenda(self, tasks: List[Dict[str, Any]], blockers: List[Dict[str, Any]], meetings: List[Dict[str, Any]]) -> List[str]:
        agenda: List[str] = []
        blocked_tasks = [t for t in tasks if t.get("status") == "Blocked"]
        for t in blocked_tasks[:2]:
            agenda.append(f"[Unblock] {t['task']} (Owner: {t['owner']}, Dependency: {t.get('depends_on') or 'External'})")

        today = datetime.date.today()
        urgent = []
        for t in tasks:
            if t.get("status") in {"Completed", "Blocked"}:
                continue
            try:
                days_left = (datetime.date.fromisoformat(str(t.get("deadline", ""))) - today).days
            except Exception:
                days_left = 5
            if days_left <= 2 or t.get("priority") == "High":
                urgent.append((days_left, t))
        urgent.sort(key=lambda x: x[0])
        for _, t in urgent[:3]:
            agenda.append(f"[Check-in] {t['task']} — {t['owner']} (Due {t['deadline']})")

        if blockers:
            agenda.append(f"[Recurring Risk Review] {blockers[0]['topic']} (appeared {blockers[0]['count']}x)")

        if meetings and meetings[0].get("questions"):
            agenda.append(f"[Open Question] {meetings[0]['questions'][0]}")

        return agenda[:6]

    def _build_ai_insights(
        self,
        meetings: List[Dict[str, Any]],
        tasks: List[Dict[str, Any]],
        blockers: List[Dict[str, Any]],
        owners: List[Dict[str, Any]],
        decision_stability: float,
    ) -> List[str]:
        insights: List[str] = []
        if blockers:
            top = blockers[0]
            insights.append(
                f"Recurring risk '{top['topic']}' has surfaced {top['count']} time(s) across indexed meetings. "
                f"Assigning dedicated mitigation time will unblock downstream deliverables."
            )
        overloaded = [o for o in owners if o.get("capacity_percent", 0) > 100]
        available = [o for o in owners if o.get("capacity_percent", 0) <= 65]
        if overloaded and available:
            insights.append(
                f"{overloaded[0]['owner']} is overloaded at {overloaded[0]['capacity_percent']}% capacity "
                f"({overloaded[0]['estimated_hours']} hrs). Reassigning 1 task to {available[-1]['owner']} "
                f"({available[-1]['capacity_percent']}% load) balances sprint velocity."
            )
        elif overloaded:
            insights.append(
                f"{overloaded[0]['owner']} is at {overloaded[0]['capacity_percent']}% capacity ({overloaded[0]['open']} open tasks). "
                f"Consider deferring medium-priority scope."
            )
        else:
            insights.append("Team workload is balanced within healthy capacity thresholds across all active owners.")

        insights.append(
            f"Decision Stability stands at {decision_stability}% across {len(meetings)} indexed meeting(s)."
        )
        return insights

    # ===================== v4.0 GRAPH-RAG, DIFF & ACCOUNTABILITY =====================

    def build_knowledge_graph(self) -> Dict[str, Any]:
        """Construct live Organizational Knowledge Graph (Meetings, People, Decisions, Tasks, Blockers)."""
        meetings = database.get_all_meetings()
        tasks = database.get_all_tasks()
        decisions = database.get_all_decisions()
        blockers = self._mine_recurring_blockers(meetings, tasks)

        nodes: Dict[str, Dict[str, Any]] = {}
        edges: List[Dict[str, Any]] = []
        edge_keys = set()

        def add_node(nid: str, label: str, ntype: str, meta: Dict[str, Any]):
            if nid not in nodes:
                nodes[nid] = {"id": nid, "label": label, "type": ntype, "meta": meta}

        def add_edge(src: str, tgt: str, relation: str, weight: float = 1.0):
            key = (src, tgt, relation)
            if src in nodes and tgt in nodes and key not in edge_keys and src != tgt:
                edge_keys.add(key)
                edges.append({"source": src, "target": tgt, "relation": relation, "weight": weight})

        # 1. Meeting nodes & participating People
        for m in meetings[:8]:
            mid = f"meeting:{m['id']}"
            add_node(mid, m["title"], "meeting", {
                "date": m.get("date"),
                "health_score": m.get("health_score", 82),
                "sentiment": m.get("sentiment_label", "Constructive"),
                "roi_score": m.get("roi_score", 82),
                "summary": (m.get("summary") or "")[:140],
            })
            for spk in (m.get("speakers") or [])[:6]:
                pid = f"person:{spk.lower()}"
                add_node(pid, spk, "person", {"role": "Participant / Owner"})
                add_edge(pid, mid, "PARTICIPATED_IN", 1.0)

        # 2. Decision nodes linked to Meetings & Owners
        for d in decisions[:10]:
            did = f"decision:{d['id']}"
            add_node(did, d["title"], "decision", {
                "status": d.get("status", "Approved"),
                "reused_count": d.get("reused_count", 0),
                "impact": d.get("impact", ""),
                "meeting_title": d.get("meeting_title", ""),
            })
            if d.get("meeting_id"):
                add_edge(did, f"meeting:{d['meeting_id']}", "DECIDED_IN", 1.2)
            if d.get("owner") and d["owner"] != "Team":
                pid = f"person:{d['owner'].lower()}"
                add_node(pid, d["owner"], "person", {"role": "Decision Owner"})
                add_edge(pid, did, "CHAMPIONED", 1.0)

        # 3. Task nodes linked to Meetings & Owners
        for t in tasks[:14]:
            tid = f"task:{t['id']}"
            add_node(tid, t["task"], "task", {
                "status": t.get("status"),
                "priority": t.get("priority"),
                "deadline": t.get("deadline"),
                "owner": t.get("owner"),
                "hours": t.get("estimated_hours", 4),
            })
            if t.get("meeting_id"):
                add_edge(f"meeting:{t['meeting_id']}", tid, "GENERATED", 1.0)
            if t.get("owner") and t["owner"] not in {"Unassigned", "Team"}:
                pid = f"person:{t['owner'].lower()}"
                add_node(pid, t["owner"], "person", {"role": "Task Owner"})
                add_edge(tid, pid, "OWNED_BY", 1.1)

        # 4. Recurring Blocker nodes linked to Meetings & Blocked tasks
        for idx, b in enumerate(blockers[:5]):
            bid = f"blocker:b-{idx}"
            add_node(bid, b["topic"], "blocker", {
                "count": b.get("count", 1),
                "severity": b.get("severity", "High"),
                "timeline": b.get("timeline", ""),
            })
            b_tokens = _extract_keywords(b["topic"])
            for m in meetings[:8]:
                if m["title"] in (b.get("meetings") or []):
                    add_edge(bid, f"meeting:{m['id']}", "SURFACED_IN", 1.3)
            for t in tasks[:14]:
                if t.get("status") == "Blocked":
                    t_tokens = _extract_keywords(f"{t.get('task', '')} {t.get('depends_on', '')}")
                    if b_tokens & t_tokens:
                        add_edge(bid, f"task:{t['id']}", "BLOCKS", 1.5)

        # 5. Semantic similarity edges between Meetings
        for i in range(min(len(meetings), 6)):
            m1 = meetings[i]
            tok1 = _extract_keywords(f"{m1.get('title', '')} {m1.get('summary', '')}")
            for j in range(i + 1, min(len(meetings), 6)):
                m2 = meetings[j]
                tok2 = _extract_keywords(f"{m2.get('title', '')} {m2.get('summary', '')}")
                shared = tok1 & tok2
                if len(shared) >= 2:
                    add_edge(f"meeting:{m1['id']}", f"meeting:{m2['id']}", "SIMILAR_TO", round(len(shared) / 5.0, 2))

        node_list = list(nodes.values())
        type_counts: Dict[str, int] = {}
        for n in node_list:
            type_counts[n["type"]] = type_counts.get(n["type"], 0) + 1

        return {
            "nodes": node_list,
            "edges": edges,
            "stats": {
                "total_nodes": len(node_list),
                "total_edges": len(edges),
                **type_counts,
            },
        }

    def compare_meetings(self, meeting_a_id: str, meeting_b_id: str) -> Dict[str, Any]:
        """Side-by-side structural comparison between any two archived meetings."""
        m_a = database.get_meeting_by_id(meeting_a_id)
        m_b = database.get_meeting_by_id(meeting_b_id)
        if not m_a or not m_b:
            return {"error": "One or both meetings not found."}

        tasks = database.get_all_tasks()
        tasks_a = [t for t in tasks if t.get("meeting_id") == meeting_a_id]
        tasks_b = [t for t in tasks if t.get("meeting_id") == meeting_b_id]

        risks_a = m_a.get("risks", [])
        risks_b = m_b.get("risks", [])
        resolved_risks = [r for r in risks_a if not any(len(_extract_keywords(r) & _extract_keywords(rb)) >= 2 for rb in risks_b)]
        persistent_risks = [r for r in risks_b if any(len(_extract_keywords(r) & _extract_keywords(ra)) >= 2 for ra in risks_a)]
        new_risks = [r for r in risks_b if r not in persistent_risks]

        speakers_a = set(m_a.get("speakers", []))
        speakers_b = set(m_b.get("speakers", []))

        tok_a = _extract_keywords(f"{m_a.get('title', '')} {m_a.get('summary', '')} {' '.join(m_a.get('decisions', []))}")
        tok_b = _extract_keywords(f"{m_b.get('title', '')} {m_b.get('summary', '')} {' '.join(m_b.get('decisions', []))}")
        shared_topics = sorted(list(tok_a & tok_b))[:8]
        sim_pct = min(98, int(round((2 * len(tok_a & tok_b) / max(len(tok_a) + len(tok_b), 1)) * 200))) if (tok_a and tok_b) else 0

        health_delta = int(m_b.get("health_score") or 82) - int(m_a.get("health_score") or 82)
        roi_delta = int(m_b.get("roi_score") or 82) - int(m_a.get("roi_score") or 82)

        return {
            "meeting_a": {
                "id": m_a["id"], "title": m_a["title"], "date": m_a["date"],
                "health_score": m_a.get("health_score", 82), "sentiment": m_a.get("sentiment_label", "Constructive"),
                "roi_score": m_a.get("roi_score", 82), "estimated_cost": m_a.get("estimated_cost", 0.0),
                "decisions": m_a.get("decisions", []), "risks": risks_a, "tasks_count": len(tasks_a),
                "speakers": sorted(list(speakers_a)),
            },
            "meeting_b": {
                "id": m_b["id"], "title": m_b["title"], "date": m_b["date"],
                "health_score": m_b.get("health_score", 82), "sentiment": m_b.get("sentiment_label", "Constructive"),
                "roi_score": m_b.get("roi_score", 82), "estimated_cost": m_b.get("estimated_cost", 0.0),
                "decisions": m_b.get("decisions", []), "risks": risks_b, "tasks_count": len(tasks_b),
                "speakers": sorted(list(speakers_b)),
            },
            "diff": {
                "health_delta": health_delta,
                "roi_delta": roi_delta,
                "similarity_percent": sim_pct,
                "shared_topics": shared_topics,
                "resolved_risks": resolved_risks,
                "persistent_risks": persistent_risks,
                "new_risks": new_risks,
                "new_participants": sorted(list(speakers_b - speakers_a)),
                "departed_participants": sorted(list(speakers_a - speakers_b)),
            },
        }

    def compute_owner_accountability(self) -> Dict[str, Any]:
        """Compute per-owner Commitment Reliability Scorecards & cumulative Meeting Cost/ROI."""
        tasks = database.get_all_tasks()
        meetings = database.get_all_meetings()
        today = datetime.date.today()

        owner_data: Dict[str, Dict[str, Any]] = {}
        for t in tasks:
            owner = t.get("owner") or "Unassigned"
            if owner in {"Unassigned", "Team"}:
                continue
            entry = owner_data.setdefault(owner, {
                "owner": owner, "total": 0, "completed": 0, "open": 0,
                "blocked": 0, "overdue": 0, "active_hours": 0,
            })
            entry["total"] += 1
            if t.get("status") == "Completed":
                entry["completed"] += 1
            else:
                entry["open"] += 1
                entry["active_hours"] += int(t.get("estimated_hours") or 4)
                if t.get("status") == "Blocked":
                    entry["blocked"] += 1
                try:
                    if datetime.date.fromisoformat(str(t.get("deadline", ""))) < today:
                        entry["overdue"] += 1
                except Exception:
                    pass

        scorecards = []
        for d in owner_data.values():
            comp_rate = round((d["completed"] / max(d["total"], 1)) * 100, 1)
            on_time_rate = round(((d["total"] - d["overdue"]) / max(d["total"], 1)) * 100, 1)
            reliability = int(round(min(99, max(35, on_time_rate * 0.6 + comp_rate * 0.4 - d["blocked"] * 6))))
            grade = "A+" if reliability >= 92 else ("A" if reliability >= 84 else ("B+" if reliability >= 74 else ("B" if reliability >= 64 else "C")))
            scorecards.append({
                **d,
                "completion_rate": comp_rate,
                "on_time_rate": on_time_rate,
                "reliability_score": reliability,
                "grade": grade,
                "capacity_percent": int(round((d["active_hours"] / 16.0) * 100)),
            })
        scorecards.sort(key=lambda x: x["reliability_score"], reverse=True)

        # Cumulative meeting cost & ROI stats
        total_cost = 0.0
        roi_scores = []
        verdict_counts: Dict[str, int] = {}
        for m in meetings:
            cost = float(m.get("estimated_cost") or 0.0)
            if cost <= 0:
                att = max(len(m.get("speakers") or []), 3)
                dur = int(m.get("duration_minutes") or 25)
                cost = round(att * 85.0 * (dur / 60.0), 2)
            total_cost += cost
            roi = int(m.get("roi_score") or 82)
            roi_scores.append(roi)
            verdict = m.get("chbae_verdict") or "Productive Execution Sync"
            verdict_counts[verdict] = verdict_counts.get(verdict, 0) + 1

        avg_roi = int(round(sum(roi_scores) / max(len(roi_scores), 1))) if roi_scores else 82

        return {
            "scorecards": scorecards,
            "meeting_roi": {
                "total_estimated_cost": round(total_cost, 2),
                "avg_roi_score": avg_roi,
                "meetings_counted": len(meetings),
                "verdict_breakdown": verdict_counts,
            },
        }
