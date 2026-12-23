import re
from typing import List, Dict, Any, Optional
from models import SpeechOutput, SummaryOutput, EnrichedTask, HealthBreakdownItem


class MeetingIntelligenceAgent:
    """Agent #10: Meeting Sentiment, Explainable Health Score, Financial Cost/ROI & CHBAE
    ("Could Have Been an Email") Scoring, Live Coaching Tips, Auto-Agenda & Digest Synthesizer.
    """

    POSITIVE_WORDS = {
        'completed', 'improved', 'great', 'aligned', 'achieved', 'resolved',
        'faster', 'ready', 'approved', 'success', 'positive', 'shipped',
        'better', 'accurate', 'verified', 'launched', 'dropped', 'clean'
    }
    NEGATIVE_WORDS = {
        'blocker', 'blocked', 'blocking', 'risk', 'delay', 'delayed', 'bottleneck',
        'bug', 'issue', 'concern', 'failing', 'outage', 'spike', 'overload',
        'overloaded', 'vulnerability', 'regression', 'timeout', 'problem', 'urgent'
    }

    def analyze(
        self,
        title: str,
        speech: SpeechOutput,
        summary: SummaryOutput,
        tasks: List[EnrichedTask],
        hourly_rate: float = 85.0,
        attendee_count: Optional[int] = None,
        currency: str = "$",
    ) -> Dict[str, Any]:
        sentiment_label, sentiment_score = self._compute_sentiment(speech.transcript, summary)
        health_score, health_breakdown = self._compute_health_score(speech, summary, tasks)
        roi_info = self._compute_cost_and_roi(
            duration_min=speech.estimated_duration_minutes,
            attendees=attendee_count or max(len(speech.speakers), 2),
            hourly_rate=hourly_rate,
            currency=currency,
            decisions_cnt=len(summary.decisions),
            tasks_cnt=len(tasks),
            risks_cnt=len(summary.risks),
            health_score=health_score,
        )
        followup_agenda = self._build_followup_agenda(summary, tasks)
        followup_digest = self._build_followup_digest(
            title, summary, tasks, health_score, sentiment_label, roi_info
        )

        return {
            "sentiment_label": sentiment_label,
            "sentiment_score": sentiment_score,
            "health_score": health_score,
            "health_breakdown": [b.model_dump() for b in health_breakdown],
            "estimated_cost": roi_info["estimated_cost"],
            "currency": currency,
            "roi_score": roi_info["roi_score"],
            "chbae_verdict": roi_info["chbae_verdict"],
            "cost_per_decision": roi_info["cost_per_decision"],
            "followup_agenda": followup_agenda,
            "followup_digest": followup_digest,
        }

    def _compute_cost_and_roi(
        self,
        duration_min: int,
        attendees: int,
        hourly_rate: float,
        currency: str,
        decisions_cnt: int,
        tasks_cnt: int,
        risks_cnt: int,
        health_score: int,
    ) -> Dict[str, Any]:
        dur = max(duration_min, 5)
        att = max(attendees, 1)
        rate = max(hourly_rate, 1.0)
        estimated_cost = round(att * rate * (dur / 60.0), 2)

        # Value units: decisions weigh highest (2.5), actions (1.5), surfaced risks (0.8)
        outcomes = decisions_cnt * 2.5 + tasks_cnt * 1.5 + risks_cnt * 0.8
        outcome_density = outcomes / max(dur / 15.0, 1.0)  # outcomes per 15 min block

        raw_roi = int(round(min(98, max(22, 42 + outcome_density * 14 + (health_score - 70) * 0.45))))

        if decisions_cnt == 0 and tasks_cnt == 0:
            raw_roi = min(raw_roi, 34)
            verdict = "Could Have Been an Email"
        elif raw_roi >= 82:
            verdict = "High-ROI Strategic Sync"
        elif raw_roi >= 65:
            verdict = "Productive Execution Sync"
        elif raw_roi >= 48:
            verdict = "Borderline — Trim Length"
        else:
            verdict = "Could Have Been an Email"

        cost_per_dec = round(estimated_cost / max(decisions_cnt + tasks_cnt, 1), 2)
        return {
            "estimated_cost": estimated_cost,
            "currency": currency,
            "roi_score": raw_roi,
            "chbae_verdict": verdict,
            "cost_per_decision": cost_per_dec,
        }

    def generate_live_coaching_tip(
        self,
        elapsed_seconds: int,
        speaker_words: Dict[str, int],
        decisions_detected: int,
        actions_detected: int,
        risks_detected: int,
    ) -> Dict[str, str]:
        """Real-time coaching nudge for the WebSocket Live Meeting Coach HUD."""
        total_words = sum(speaker_words.values())
        if total_words > 20 and len(speaker_words) >= 2:
            top_spk, top_w = max(speaker_words.items(), key=lambda kv: kv[1])
            top_pct = round((top_w / total_words) * 100, 1)
            if top_pct >= 65.0:
                return {
                    "level": "warning",
                    "tip": f"Talk balance alert: {top_spk} is at {top_pct}% share — invite input from quieter attendees.",
                }

        if risks_detected > actions_detected and risks_detected >= 1:
            return {
                "level": "warning",
                "tip": f"{risks_detected} risk(s) raised without matching mitigation tasks — assign an owner and deadline now.",
            }

        if elapsed_seconds >= 120 and decisions_detected == 0 and actions_detected == 0:
            return {
                "level": "alert",
                "tip": "Low outcome density so far — lock in at least one concrete decision or owner before continuing.",
            }

        if decisions_detected >= 1 and actions_detected >= 1:
            return {
                "level": "positive",
                "tip": f"Strong execution pace: {decisions_detected} decision(s) and {actions_detected} action item(s) captured live.",
            }

        return {
            "level": "info",
            "tip": "Listening live — speak clear commitments ('Name, please <verb> by <day>') for 95%+ auto-attribution.",
        }

    def _compute_sentiment(self, transcript: str, summary: SummaryOutput):
        words = re.findall(r'[a-z]+', transcript.lower())
        pos = sum(1 for w in words if w in self.POSITIVE_WORDS)
        neg = sum(1 for w in words if w in self.NEGATIVE_WORDS)
        raw = (pos - neg) / max(pos + neg, 3)
        score = round(max(0.15, min(0.96, 0.62 + raw * 0.32)), 2)

        if len(summary.risks) >= 3 or score < 0.42:
            label = "At Risk"
        elif len(summary.risks) >= 2 and score < 0.60:
            label = "Urgent"
        elif len(summary.decisions) >= 2 and score >= 0.70:
            label = "Aligned"
        else:
            label = "Constructive"

        return label, score

    def _compute_health_score(
        self,
        speech: SpeechOutput,
        summary: SummaryOutput,
        tasks: List[EnrichedTask],
    ):
        score = 68
        breakdown: List[HealthBreakdownItem] = []

        if tasks:
            owned = sum(1 for t in tasks if t.owner and t.owner not in {"Unassigned", "Unknown", "Participant"})
            owner_ratio = owned / len(tasks)
            if owner_ratio >= 0.9:
                score += 12
                breakdown.append(HealthBreakdownItem(
                    label=f"Owner Coverage ({int(owner_ratio * 100)}%)",
                    impact=12, status="positive", detail=f"{owned}/{len(tasks)} action items have explicit owners."
                ))
            elif owner_ratio < 0.7:
                score -= 10
                breakdown.append(HealthBreakdownItem(
                    label=f"Unassigned Tasks ({len(tasks) - owned})",
                    impact=-10, status="negative", detail="Multiple tasks lack clear individual ownership."
                ))
            else:
                score += 4
                breakdown.append(HealthBreakdownItem(
                    label=f"Partial Owner Coverage ({int(owner_ratio * 100)}%)",
                    impact=4, status="neutral", detail=f"{owned}/{len(tasks)} action items assigned."
                ))
        else:
            score -= 6
            breakdown.append(HealthBreakdownItem(
                label="No Action Items Extracted",
                impact=-6, status="negative", detail="Meeting produced no trackable next steps."
            ))

        if tasks:
            dated = sum(1 for t in tasks if t.deadline and t.deadline != "No Deadline")
            if dated == len(tasks):
                score += 8
                breakdown.append(HealthBreakdownItem(
                    label="100% Deadline Clarity",
                    impact=8, status="positive", detail="Every action item has a resolved ISO target date."
                ))
            else:
                score -= 5
                breakdown.append(HealthBreakdownItem(
                    label="Missing Deadlines",
                    impact=-5, status="negative", detail=f"{len(tasks) - dated} task(s) missing target dates."
                ))

        if summary.decisions:
            pts = min(10, len(summary.decisions) * 5)
            score += pts
            breakdown.append(HealthBreakdownItem(
                label=f"Clear Decisions ({len(summary.decisions)})",
                impact=pts, status="positive", detail="Concrete alignment recorded for organizational memory."
            ))

        if summary.risks:
            penalty = -min(14, len(summary.risks) * 4)
            score += penalty
            breakdown.append(HealthBreakdownItem(
                label=f"Active Risks Flagged ({len(summary.risks)})",
                impact=penalty, status="negative", detail="Technical or schedule risks require mitigation tracking."
            ))
        else:
            score += 4
            breakdown.append(HealthBreakdownItem(
                label="Zero Active Blockers",
                impact=4, status="positive", detail="No critical blockers detected in discussion."
            ))

        if len(speech.speaker_stats) >= 2:
            top_share = speech.speaker_stats[0].share_percent
            if top_share <= 55:
                score += 6
                breakdown.append(HealthBreakdownItem(
                    label="Balanced Participation",
                    impact=6, status="positive", detail=f"Top speaker share is {top_share}% across {len(speech.speaker_stats)} participants."
                ))
            elif top_share > 72:
                score -= 5
                breakdown.append(HealthBreakdownItem(
                    label="Monologue Dominance Warning",
                    impact=-5, status="negative", detail=f"{speech.speaker_stats[0].speaker} accounted for {top_share}% of talk time."
                ))

        if summary.questions:
            score -= min(6, len(summary.questions) * 2)
            breakdown.append(HealthBreakdownItem(
                label=f"Open Questions ({len(summary.questions)})",
                impact=-min(6, len(summary.questions) * 2), status="neutral", detail="Queued for next sync agenda."
            ))

        final_score = max(35, min(98, score))
        return final_score, breakdown

    def _build_followup_agenda(self, summary: SummaryOutput, tasks: List[EnrichedTask]) -> List[str]:
        agenda: List[str] = []
        for risk in summary.risks[:2]:
            agenda.append(f"Mitigate risk: {risk}")
        high_tasks = [t for t in tasks if t.priority == "High"]
        for t in high_tasks[:3]:
            agenda.append(f"Check progress on '{t.task}' ({t.owner}, due {t.deadline})")
        for q in summary.questions[:2]:
            agenda.append(f"Resolve open question — {q}")
        if not agenda:
            agenda.append("Review pending action items and sprint velocity metrics")
        return agenda[:6]

    def _build_followup_digest(
        self,
        title: str,
        summary: SummaryOutput,
        tasks: List[EnrichedTask],
        health_score: int,
        sentiment_label: str,
        roi_info: Dict[str, Any],
    ) -> str:
        lines = [
            f"📋 *{title}* — SmartMeet AI v4.0 Executive Digest",
            f"Health: {health_score}% | Tone: {sentiment_label} | ROI: {roi_info['roi_score']}% ({roi_info['chbae_verdict']}) | Est. Cost: {roi_info['currency']}{roi_info['estimated_cost']}",
            "",
            f"*Summary:* {summary.summary}",
        ]
        if summary.decisions:
            lines.append("\n*Key Decisions:*")
            for d in summary.decisions:
                lines.append(f"• {d}")
        if summary.risks:
            lines.append("\n*Risks & Blockers:*")
            for r in summary.risks:
                lines.append(f"• ⚠️ {r}")
        if tasks:
            lines.append("\n*Action Items:*")
            for t in tasks:
                lines.append(f"• [{t.priority}] {t.task} — @{t.owner} (Due: {t.deadline})")
        return "\n".join(lines)
