import re
from typing import List, Tuple, Optional
from models import RawTaskList, RawTask, SpeechOutput
from agents.intent_classifier import IntentClassifier


class ActionAgent:
    """Stage 2 Action Extractor Agent:
    Uses Stage 1 IntentClassifier to isolate actionable clauses and extracts clean
    Verb + Object task titles, conditional triggers, detected verbs, and timestamps.
    """

    ACTION_VERBS = [
        'finish', 'improve', 'prepare', 'verify', 'configure', 'deploy', 'build',
        'create', 'design', 'optimize', 'audit', 'schedule', 'document', 'refactor',
        'resolve', 'fix', 'update', 'submit', 'evaluate', 'measure', 'conduct',
        'implement', 'integrate', 'test', 'run', 'add', 'notify', 'reduce', 'send',
        'migrate', 'publish', 'coordinate', 'deliver', 'draft', 'review', 'check',
        'investigate', 'attend', 'complete'
    ]

    def process(self, speech_data: SpeechOutput) -> RawTaskList:
        transcript = speech_data.transcript
        lines = [l.strip() for l in transcript.split('\n') if l.strip()]
        tasks: List[RawTask] = []
        seen_tasks = set()

        total_lines = max(len(lines), 1)
        est_duration = max(speech_data.estimated_duration_minutes, 5)

        for idx, line in enumerate(lines):
            speaker = "Participant"
            text = line
            if ":" in line:
                parts = line.split(":", 1)
                speaker = parts[0].strip()
                text = parts[1].strip()

            # Compute approximate meeting timestamp for traceability
            est_seconds = int(((idx + 1) / total_lines) * est_duration * 60)
            mins, secs = divmod(est_seconds, 60)
            timestamp_str = f"{mins:02d}:{secs:02d}"

            # Split sentences preserving decimal numbers (e.g. 96.5%)
            sentences = re.split(r'(?<!\d)[\.\!\?\;\n]+(?!\d)', text)

            for sentence in sentences:
                # Split compound "and also / then" only if second part starts a clear new directive
                sub_clauses = re.split(r'\b(?:;\s*|also,\s*|then\s+(?:please\s+)?)\b', sentence, flags=re.IGNORECASE)
                for clause in sub_clauses:
                    c_clean = clause.strip()
                    if len(c_clean) < 6:
                        continue

                    intent, confidence = IntentClassifier.classify(c_clean)
                    if intent == "Action":
                        task_title, condition_str, detected_verb = self._extract_action_details(c_clean)
                        if task_title:
                            norm_key = task_title.lower()
                            if norm_key not in seen_tasks:
                                seen_tasks.add(norm_key)
                                tasks.append(
                                    RawTask(
                                        task=task_title,
                                        context=f"{speaker}: {c_clean}",
                                        speaker=speaker,
                                        condition=condition_str,
                                        detected_verb=detected_verb,
                                        origin_timestamp=timestamp_str,
                                        item_type="Action Item",
                                        confidence=confidence,
                                    )
                                )

        return RawTaskList(tasks=tasks[:15])

    def _extract_action_details(self, clause: str) -> Tuple[str, Optional[str], str]:
        """Extract clean Verb+Object title, conditional trigger, and action verb."""
        condition_str = None
        working = clause.strip()

        # 1. Leading conditional: "If X, Y"
        cond_match = re.search(r'^\s*if\s+(.*?),\s*(.*)$', working, flags=re.IGNORECASE)
        if cond_match:
            condition_str = f"If {cond_match.group(1).strip()}"
            working = cond_match.group(2).strip()
        else:
            # Trailing conditional: "I'll prepare X if Y"
            trail_cond = re.search(r'^(.*?)\s+if\s+(.{6,})$', working, flags=re.IGNORECASE)
            if trail_cond:
                working = trail_cond.group(1).strip()
                condition_str = f"If {trail_cond.group(2).strip()}"

        # 2. Strip addressed person prefix ("Kevin, please ..." / "Priya, can you ...")
        cleaned = re.sub(
            r'^\s*[A-Za-z][A-Za-z0-9]{1,20}\s*,\s*(?:please\s+|can you\s+|could you\s+|make sure\s+(?:to\s+)?)?',
            '',
            working,
            flags=re.IGNORECASE,
        ).strip()

        # 3. Strip leading conversational auxiliaries
        cleaned = re.sub(
            r'^(?:sure,?\s*|okay,?\s*|great,?\s*|alright,?\s*)?(?:can you|could you|would you|we need to|i think we should|make sure to|please|i will|i\'ll|i am going to|i\'m going to|you should|you need to|we have to|we should|we will|let\'s|our task is to)\s+',
            '',
            cleaned,
            flags=re.IGNORECASE,
        ).strip()

        # 4. Strip trailing redundant politeness
        cleaned = re.sub(r'\b(?:please|thanks|thank you)\b$', '', cleaned, flags=re.IGNORECASE).strip(' ,;:-?')
        cleaned = re.sub(r'\b(?:fucking|bitch|shit|crap|damn)\b', '', cleaned, flags=re.IGNORECASE).strip()
        cleaned = re.sub(r'\s+', ' ', cleaned).strip()

        if len(cleaned) < 5:
            return "", None, "execute"

        # Detect primary action verb
        detected_verb = "execute"
        c_lower = cleaned.lower()
        for v in self.ACTION_VERBS:
            if re.search(r'\b' + v + r'\b', c_lower):
                detected_verb = v
                break

        task_title = cleaned[0].upper() + cleaned[1:]
        if len(task_title) > 95:
            task_title = task_title[:92] + "..."

        return task_title, condition_str, detected_verb
