import re
from typing import List
from models import SummaryOutput, SpeechOutput
from agents.intent_classifier import IntentClassifier


class SummaryAgent:
    """Stage 2 Categorized Analyst & Abstractive Summarizer Agent:
    Routes clauses into Decisions, Risks, Completed Work, and Open Questions,
    and synthesizes a crisp executive prose summary.
    """

    def process(self, speech_data: SpeechOutput) -> SummaryOutput:
        transcript = speech_data.transcript
        lines = [l.strip() for l in transcript.split('\n') if l.strip()]

        decisions: List[str] = []
        risks: List[str] = []
        completed_work: List[str] = []
        questions: List[str] = list(speech_data.questions or [])

        for line in lines:
            content = line.split(":", 1)[1].strip() if ":" in line else line
            # Split sentences while preserving decimals like 96.5% or v2.0
            clauses = re.split(r'(?<!\d)[\.\!\?\;\n]+(?!\d)', content)
            for clause in clauses:
                c_clean = clause.strip()
                if len(c_clean) < 6:
                    continue

                intent, _ = IntentClassifier.classify(c_clean)
                formatted_item = self._clean_text(c_clean)
                if not formatted_item or len(formatted_item) < 6:
                    continue

                if intent == "Decision":
                    if formatted_item not in decisions and len(decisions) < 6:
                        decisions.append(formatted_item)
                elif intent == "Risk":
                    if formatted_item not in risks and len(risks) < 6:
                        risks.append(formatted_item)
                elif intent == "Completed":
                    if formatted_item not in completed_work and len(completed_work) < 6:
                        completed_work.append(formatted_item)

        # Fallback decision extraction if none explicitly triggered
        if not decisions:
            for line in lines:
                content = line.split(":", 1)[1].strip() if ":" in line else line
                if any(w in content.lower() for w in ['priorit', 'focus', 'agree', 'decid', 'adopt', 'freeze']):
                    item = self._clean_text(content)
                    if item and item not in decisions:
                        decisions.append(item)
                        if len(decisions) >= 2:
                            break

        exec_summary = self._build_abstractive_summary(
            speech_data.speakers, completed_work, risks, decisions
        )

        return SummaryOutput(
            summary=exec_summary,
            decisions=decisions[:6],
            risks=risks[:6],
            completed_work=completed_work[:6],
            questions=questions[:6],
            confidence=0.95,
        )

    def _build_abstractive_summary(
        self,
        speakers: List[str],
        completed: List[str],
        risks: List[str],
        decisions: List[str],
    ) -> str:
        if speakers:
            if len(speakers) > 4:
                spk_str = f"{', '.join(speakers[:4])} and {len(speakers) - 4} others"
            else:
                spk_str = ", ".join(speakers)
        else:
            spk_str = "The project team"

        parts = [f"{spk_str} reviewed active deliverables and execution priorities."]

        if completed:
            c_part = f"Completed milestones include {completed[0].rstrip('.').lower()}"
            if len(completed) > 1:
                c_part += f" and {completed[1].rstrip('.').lower()}"
            parts.append(c_part + ".")

        if risks:
            r_part = f"Key risks flagged: {risks[0].rstrip('.').lower()}"
            if len(risks) > 1:
                r_part += f", as well as {risks[1].rstrip('.').lower()}"
            parts.append(r_part + ".")
        else:
            parts.append("No blocking technical regressions were reported during the session.")

        if decisions:
            d0 = re.sub(r'^(?:we\s+)?(?:decided|agreed|plan|approved)\s+(?:to|on)\s+', '', decisions[0].rstrip('.'), flags=re.IGNORECASE)
            parts.append(f"The team aligned to {d0[0].lower() + d0[1:] if d0 else decisions[0].lower()}.")
        else:
            parts.append("Follow-up ownership and target deadlines were assigned for the next sprint milestone.")

        return " ".join(parts)

    def _clean_text(self, text: str) -> str:
        t = re.sub(
            r'^(?:so|well|basically|you know|we have|we\'ve|i think|note that|also|furthermore|one concern is)\s*',
            '',
            text,
            flags=re.IGNORECASE,
        ).strip()
        t = re.sub(r'\b(?:fucking|bitch|shit|crap|damn)\b', '', t, flags=re.IGNORECASE).strip()
        t = re.sub(r'\s+', ' ', t).strip(' ,;:-')
        if not t:
            return ""
        return t[0].upper() + t[1:]
