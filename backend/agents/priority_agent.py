import re
import uuid
import datetime
from typing import List, Dict, Any
from models import EnrichedTask, SpeechOutput


class PriorityAgent:
    """Priority, Effort, Subtasks & Dependency Enrichment Agent:
    Assigns urgency (High/Medium/Low), estimates effort hours, synthesizes
    task-specific subtasks, and infers task dependencies.
    """

    def process(self, tasks: List[EnrichedTask], speech_data: SpeechOutput) -> List[EnrichedTask]:
        high_keywords = [
            'highest priority', 'high priority', 'prioritise', 'prioritize',
            'critical', 'urgent', 'asap', 'immediately', 'emergency', 'blocker',
            'security', 'failover', 'outage', 'production', 'disaster recovery',
            'today', 'tomorrow', 'eod'
        ]

        med_keywords = [
            'medium priority', 'improve', 'prepare', 'complete', 'finish', 'review', 'verify',
            'update', 'schedule', 'work on', 'plan', 'integrate', 'configure', 'prototype',
            'evaluate', 'run', 'optimize', 'build', 'test', 'measure', 'deploy', 'fix'
        ]

        today = datetime.date.today()

        for idx, t in enumerate(tasks):
            text = f"{t.task} {t.context or ''}".lower()

            # Check deadline proximity (<= 2 days -> High)
            near_deadline = False
            try:
                dl_date = datetime.date.fromisoformat(t.deadline)
                if (dl_date - today).days <= 2:
                    near_deadline = True
            except Exception:
                pass

            if near_deadline or any(re.search(r'\b' + re.escape(kw) + r'\b', text) for kw in high_keywords):
                t.priority = "High"
            elif any(re.search(r'\b' + re.escape(kw) + r'\b', text) for kw in med_keywords):
                t.priority = "Medium"
            else:
                t.priority = "Low"

            # Estimate effort hours realistically
            t.estimated_hours = self._estimate_hours(text, t.priority)

            # Generate contextual starter subtasks (not hardcoded OCR text!)
            if not t.subtasks:
                t.subtasks = self._generate_subtasks(t.task, text)

            # Infer dependency from condition or preceding high-priority task
            if not t.depends_on:
                if t.condition:
                    t.depends_on = t.condition
                elif idx > 0 and any(w in text for w in ['deploy', 'release', 'load test', 'demo', 'report', 'qa', 'verify']):
                    t.depends_on = tasks[idx - 1].task[:55]

        return tasks

    def _estimate_hours(self, text: str, priority: str) -> int:
        if any(w in text for w in ['migrate', 'architecture', 'redis', 'cluster', 'security audit', 'disaster recovery', 'load test']):
            return 8
        if any(w in text for w in ['implement', 'build', 'integrate', 'optimize', 'configure', 'pipeline', 'redesign']):
            return 6
        if any(w in text for w in ['verify', 'measure', 'prepare', 'report', 'improve', 'benchmark', 'test']):
            return 4
        return 4 if priority == "High" else 3

    def _generate_subtasks(self, title: str, text: str) -> List[Dict[str, Any]]:
        prefix = uuid.uuid4().hex[:5]
        if any(w in text for w in ['test', 'verify', 'measure', 'benchmark', 'audit', 'failover']):
            steps = [
                "Define verification criteria & test cases",
                "Execute validation run in staging environment",
                "Log metrics & confirm acceptance sign-off",
            ]
        elif any(w in text for w in ['deploy', 'configure', 'redis', 'infrastructure', 'cluster', 'pipeline']):
            steps = [
                "Prepare environment config & access credentials",
                "Roll out configuration to staging",
                "Verify telemetry, alerts & rollback readiness",
            ]
        elif any(w in text for w in ['report', 'deck', 'document', 'plan', 'spec', 'proposal']):
            steps = [
                "Gather supporting metrics & meeting inputs",
                "Draft structured summary & recommendations",
                "Share with stakeholders for final review",
            ]
        elif any(w in text for w in ['prompt', 'model', 'ocr', 'ai', 'diarization', 'embedding']):
            steps = [
                "Collect representative evaluation samples",
                "Tune logic & run accuracy benchmark",
                "Validate latency & edge-case coverage",
            ]
        else:
            short_title = title[:42].rstrip('.')
            steps = [
                f"Scope requirements for {short_title}",
                "Complete core implementation & self-review",
                "Confirm completion & update Execution Board",
            ]

        return [
            {"id": f"st-{prefix}-{i+1}", "title": step, "completed": False}
            for i, step in enumerate(steps)
        ]
