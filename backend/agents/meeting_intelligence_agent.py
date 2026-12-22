import re
from typing import List, Dict, Any
from models import SpeechOutput, SummaryOutput, EnrichedTask, HealthBreakdownItem


class MeetingIntelligenceAgent:
    """Agent #10: Meeting Sentiment, Explainable Health Score, Auto-Agenda & Digest Synthesizer."""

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
    ) -> Dict[str, Any]:
        sentiment_label, sentiment_score = self._compute_sentiment(speech.transcript, summary)
        health_score, health_breakdown = self._compute_health_score(speech, summary, tasks)
        followup_agenda = self._build_followup_agenda(summary, tasks)
        followup_digest = self._build_followup_digest(title, summary, tasks, health_score, sentiment_label)

        return {
            "sentiment_label": sentiment_label,
            "sentiment_score": sentiment_score,
            "health_score": health_score,
            "health_breakdown": [b.model_dump() for b in health_breakdown],
            "followup_agenda": followup_agenda,
            "followup_digest": followup_digest,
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

        # 1. Owner attribution coverage
        if tasks:
            owned = sum(1 for t in tasks if t.owner and t.owner not in {"Unassigned", "Unknown", "Participant"})
            owner_ratio = owned / len(tasks)
            if owner_ratio >= 0.9:
                score += 12
                breakdown.append(HealthBreakdownItem(
                    label=f"Owner Coverage ({int(owner_ratio * 100)}%)",
                    impact=12,
                    status="positive",
                    detail=f"{owned}/{len(tasks)} action items have explicit owners."
                ))
            elif owner_ratio < 0.7:
                score -= 10
                breakdown.append(HealthBreakdownItem(
                    label=f"Unassigned Tasks ({len(tasks) - owned})",
                    impact=-10,
                    status="negative",
                    detail="Multiple tasks lack clear individual ownership."
                ))
            else:
                score += 4
                breakdown.append(HealthBreakdownItem(
                    label=f"Partial Owner Coverage ({int(owner_ratio * 100)}%)",
                    impact=4,
                    status="neutral",
                    detail=f"{owned}/{len(tasks)} action items assigned."
                ))
        else:
            score -= 6
            breakdown.append(HealthBreakdownItem(
                label="No Action Items Extracted",
                impact=-6,
                status="negative",
                detail="Meeting produced no trackable next steps."
            ))

        # 2. Deadline specificity
        if tasks:
            dated = sum(1 for t in tasks if t.deadline and t.deadline != "No Deadline")
            if dated == len(tasks):
                score += 8
                breakdown.append(HealthBreakdownItem(
                    label="100% Deadline Clarity",
                    impact=8,
                    status="positive",
                    detail="Every action item has a resolved ISO target date."
                ))
            else:
                score -= 5
                breakdown.append(HealthBreakdownItem(
                    label="Missing Deadlines",
                    impact=-5,
                    status="negative",
                    detail=f"{len(tasks) - dated} task(s) missing target dates."
                ))

        # 3. Decision output
        if summary.decisions:
            pts = min(10, len(summary.decisions) * 5)
            score += pts
            breakdown.append(HealthBreakdownItem(
                label=f"Clear Decisions ({len(summary.decisions)})",
                impact=pts,
                status="positive",
                detail="Concrete alignment recorded for organizational memory."
            ))

        # 4. Risk exposure
        if summary.risks:
            penalty = -min(14, len(summary.risks) * 4)
            score += penalty
            breakdown.append(HealthBreakdownItem(
                label=f"Active Risks Flagged ({len(summary.risks)})",
                impact=penalty,
                status="negative",
                detail="Technical or schedule risks require mitigation tracking."
            ))
        else:
            score += 4
            breakdown.append(HealthBreakdownItem(
                label="Zero Active Blockers",
                impact=4,
                status="positive",
                detail="No critical blockers detected in discussion."
            ))

        # 5. Speaker participation balance
        if len(speech.speaker_stats) >= 2:
            top_share = speech.speaker_stats[0].share_percent
            if top_share <= 55:
                score += 6
                breakdown.append(HealthBreakdownItem(
                    label="Balanced Participation",
                    impact=6,
                    status="positive",
                    detail=f"Top speaker share is {top_share}% across {len(speech.speaker_stats)} participants."
                ))
            elif top_share > 72:
                score -= 5
                breakdown.append(HealthBreakdownItem(
                    label="Monologue Dominance Warning",
                    impact=-5,
                    status="negative",
                    detail=f"{speech.speaker_stats[0].speaker} accounted for {top_share}% of talk time."
                ))

        # 6. Open unanswered questions
        if summary.questions:
            score -= min(6, len(summary.questions) * 2)
            breakdown.append(HealthBreakdownItem(
                label=f"Open Questions ({len(summary.questions)})",
                impact=-min(6, len(summary.questions) * 2),
                status="neutral",
                detail="Queued for next sync agenda."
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
    ) -> str:
        lines = [
            f"📋 *{title}* — SmartMeet AI Executive Digest",
            f"Health Score: {health_score}% | Tone: {sentiment_label}",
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
