import uuid
import re
from typing import List
from models import EnrichedTask, ValidatedTaskList


class ValidationAgent:
    """Validation Agent: Merges near-duplicate tasks into canonical items,
    scores confidence, attaches confidence labels, and flags items needing review.
    """

    def process(self, tasks: List[EnrichedTask]) -> ValidatedTaskList:
        if not tasks:
            return ValidatedTaskList(
                status="VALID",
                overall_confidence=0.88,
                tasks=[],
            )

        unique_tasks: List[EnrichedTask] = []
        needs_review = False

        for t in tasks:
            clean_title = t.task.strip().lower()
            if len(clean_title) < 4:
                continue

            duplicate_found = False
            for idx, existing in enumerate(unique_tasks):
                ex_title = existing.task.lower()
                t_words = set(re.findall(r'\w{4,}', clean_title))
                ex_words = set(re.findall(r'\w{4,}', ex_title))

                if t_words and ex_words:
                    intersection = t_words.intersection(ex_words)
                    overlap = len(intersection) / max(min(len(t_words), len(ex_words)), 1)

                    if overlap >= 0.65 or (clean_title in ex_title or ex_title in clean_title):
                        duplicate_found = True
                        if (t.deadline and t.deadline != "No Deadline" and existing.deadline == "No Deadline") or (
                            len(t.task) > len(existing.task) and "by" in t.task.lower()
                        ):
                            unique_tasks[idx] = t
                        break

            if not duplicate_found:
                if not t.id:
                    t.id = f"t-{uuid.uuid4().hex[:6]}"

                # Compute calibrated confidence score
                conf = float(t.confidence or 0.90)
                if t.owner in ["Unassigned", "Unknown", "Participant"]:
                    conf -= 0.12
                if not t.deadline or t.deadline == "No Deadline":
                    conf -= 0.08
                if t.owner != "Unassigned" and t.deadline != "No Deadline":
                    conf = min(0.98, conf + 0.03)
                t.confidence = round(max(0.55, min(0.99, conf)), 2)

                if t.confidence >= 0.88 and t.owner not in ["Unassigned", "Unknown"]:
                    t.confidence_level = "High Confidence"
                    t.status = "Pending Approval"
                else:
                    t.confidence_level = "Review Recommended"
                    t.status = "Pending Approval (Review Needed)"
                    needs_review = True

                unique_tasks.append(t)

        overall_conf = (
            sum(t.confidence for t in unique_tasks) / len(unique_tasks)
            if unique_tasks
            else 0.88
        )
        status_flag = "REVIEW" if (needs_review or overall_conf < 0.85) else "VALID"

        return ValidatedTaskList(
            status=status_flag,
            overall_confidence=round(overall_conf, 2),
            tasks=unique_tasks,
        )
