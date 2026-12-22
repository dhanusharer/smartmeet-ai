import re
from typing import List
from models import RawTaskList, EnrichedTask, SpeechOutput


class OwnerAgent:
    """Owner & Delegator Resolution Agent:
    Distinguishes who assigns a task (assigned_by) from who owns it (owner) using a 5-rule cascade.
    """

    INVALID_NAMES = {
        'Today', 'Tomorrow', 'Please', 'Meeting', 'Action', 'Review', 'Finish',
        'Prepare', 'Complete', 'Decide', 'High', 'Medium', 'Low', 'Task', 'Sprint',
        'Sure', 'Great', 'Okay', 'Alright', 'Also', 'Next', 'Monday', 'Tuesday',
        'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Well', 'Basically',
        'However', 'Actually', 'First', 'Second', 'Finally'
    }

    def process(self, task_list: RawTaskList, speech_data: SpeechOutput) -> List[EnrichedTask]:
        enriched: List[EnrichedTask] = []
        known_speakers = speech_data.speakers or []
        known_lower_map = {s.lower(): s for s in known_speakers}

        for raw_task in task_list.tasks:
            context = raw_task.context or ""
            assigned_by = raw_task.speaker or 'Meeting'
            raw_statement = context

            if ":" in context:
                parts = context.split(":", 1)
                assigned_by = parts[0].strip()
                raw_statement = parts[1].strip()

            owner = "Unassigned"
            owner_rule = "Fallback"

            # RULE 1: Direct Assignment to Addressed Person ("Kevin, please...", "Priya, verify...")
            addressed_match = re.search(
                r'^\s*([A-Za-z][A-Za-z0-9]{1,20})\s*,\s*(?:please|can you|could you|make sure|finish|improve|prioritise|prioritize|attend|prepare|conduct|run|add|update|notify|verify|configure|build|fix|deploy|create|measure|review|draft|send|schedule|check)\b',
                raw_statement,
                flags=re.IGNORECASE,
            )
            if addressed_match:
                cand_raw = addressed_match.group(1)
                cand_norm = known_lower_map.get(cand_raw.lower(), cand_raw.capitalize())
                if cand_norm not in self.INVALID_NAMES:
                    owner = cand_norm
                    owner_rule = f"Direct address by {assigned_by}"

            # RULE 2: Group Directive ("Everyone...", "Let's...", "We need to...")
            if owner == "Unassigned":
                if (
                    re.search(r'\b(?:everyone|all of us|whole team)\b', raw_statement, flags=re.IGNORECASE)
                    or re.search(r'^\s*(?:let\'s|we should|we need to|we will|our team)\b', raw_statement, flags=re.IGNORECASE)
                ):
                    owner = "Team"
                    owner_rule = "Group directive"

            # RULE 3: Self-Commitment ("I will...", "I'll...", "I'm going to...")
            if owner == "Unassigned":
                if re.search(r'\b(?:i will|i\'ll|i am going to|i\'m going to|i\'m gonna|i can|myself)\b', raw_statement, flags=re.IGNORECASE):
                    owner = assigned_by if assigned_by not in ['Meeting', 'Participant'] else "Unassigned"
                    owner_rule = "Speaker self-commitment"

            # RULE 4: Explicit Name Mention ("assigned to Kevin", "ask Priya", "Kevin will handle")
            if owner == "Unassigned":
                name_match = re.search(
                    r'\b(?:assigned to|ask|check with|notify|delegate to)\s+([A-Za-z][A-Za-z0-9]{1,20})\b',
                    raw_statement,
                    flags=re.IGNORECASE,
                )
                if not name_match:
                    name_match = re.search(
                        r'\b([A-Za-z][A-Za-z0-9]{1,20})\s+(?:will|should|can|needs to)\s+(?:handle|own|finish|build|deploy|verify|prepare|update|fix|configure|improve|run|review)\b',
                        raw_statement,
                        flags=re.IGNORECASE,
                    )
                if name_match:
                    cand_raw = name_match.group(1)
                    cand_norm = known_lower_map.get(cand_raw.lower(), cand_raw.capitalize())
                    if cand_norm not in self.INVALID_NAMES and cand_raw.lower() not in {'i', 'we', 'you', 'they', 'he', 'she', 'it', 'team'}:
                        owner = cand_norm
                        owner_rule = "Named assignee in statement"

            # RULE 4b: Mention of a known speaker inside statement (different from assigner)
            if owner == "Unassigned" and known_speakers:
                for spk in known_speakers:
                    if spk.lower() != assigned_by.lower() and re.search(r'\b' + re.escape(spk) + r'\b', raw_statement, re.IGNORECASE):
                        owner = spk
                        owner_rule = f"Matched known participant ({spk})"
                        break

            # RULE 5: Fallback to speaker
            if owner == "Unassigned" and assigned_by not in ['Meeting', 'Participant']:
                owner = assigned_by
                owner_rule = "Default speaker attribution"

            verb = getattr(raw_task, 'detected_verb', 'execute') or 'execute'
            ai_reason = f"Verb '{verb}' detected | Owner '{owner}' ({owner_rule})"

            enriched.append(
                EnrichedTask(
                    task=raw_task.task,
                    context=raw_task.context,
                    owner=owner,
                    assigned_by=assigned_by,
                    condition=raw_task.condition,
                    origin_timestamp=raw_task.origin_timestamp,
                    origin_transcript_quote=raw_task.context,
                    ai_reason=ai_reason,
                    item_type=raw_task.item_type,
                    confidence=raw_task.confidence,
                )
            )

        return enriched
