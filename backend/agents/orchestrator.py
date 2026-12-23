from models import MeetingInput
from agents.speech_agent import SpeechAgent
from agents.summary_agent import SummaryAgent
from agents.action_agent import ActionAgent
from agents.owner_agent import OwnerAgent
from agents.deadline_agent import DeadlineAgent
from agents.priority_agent import PriorityAgent
from agents.validation_agent import ValidationAgent
from agents.cross_meeting_agent import CrossMeetingAgent
from agents.meeting_intelligence_agent import MeetingIntelligenceAgent
from agents.privacy_guard import PrivacyGuard
from agents.llm_enhancer_agent import LLMEnhancerAgent, engine_settings


class MultiAgentOrchestrator:
    """Manager / Dispatcher Agent orchestrating the v4.0 13-stage meeting intelligence pipeline:
    PrivacyGuard -> Speech -> Summary + Action (+ Granola Human Notes Fusion) ->
    Owner -> Deadline -> Priority -> Validation -> Cross-Meeting -> Health/ROI -> Optional Hybrid LLM.
    """

    def __init__(self):
        self.speech_agent = SpeechAgent()
        self.summary_agent = SummaryAgent()
        self.action_agent = ActionAgent()
        self.owner_agent = OwnerAgent()
        self.deadline_agent = DeadlineAgent()
        self.priority_agent = PriorityAgent()
        self.validation_agent = ValidationAgent()
        self.cross_meeting_agent = CrossMeetingAgent()
        self.meeting_intelligence_agent = MeetingIntelligenceAgent()
        self.privacy_guard = PrivacyGuard()
        self.llm_enhancer = LLMEnhancerAgent()

    def run_pipeline(self, input_data: MeetingInput) -> dict:
        meeting_title = input_data.title or "Interactive Meeting Capture"
        raw_transcript = input_data.transcript or ""
        human_notes = (input_data.human_notes or "").strip()

        # Step 0: Optional Enterprise PII Redaction Guard
        redact_flag = (
            input_data.redact_pii
            if input_data.redact_pii is not None
            else engine_settings.default_redact_pii
        )
        pii_counts = {}
        pii_total = 0
        if redact_flag:
            raw_transcript, pii_counts = self.privacy_guard.redact(raw_transcript)
            if human_notes:
                human_notes, note_counts = self.privacy_guard.redact(human_notes)
                for k, v in note_counts.items():
                    pii_counts[k] = pii_counts.get(k, 0) + v
            pii_total = self.privacy_guard.total_redactions(pii_counts)

        # Fuse Granola-style human shorthand notes into extraction context if provided
        combined_input = input_data.model_copy(update={"transcript": raw_transcript})

        # Step 1: Speech Normalization, Diarization & Speaker Analytics
        speech_output = self.speech_agent.process(combined_input)

        # If attendee wrote Granola-style private shorthand bullets, include them in synthesis
        if human_notes:
            note_lines = [l.strip().lstrip("-*• ").strip() for l in human_notes.splitlines() if l.strip()]
            augmented_transcript = speech_output.transcript + "\n" + "\n".join(
                f"Host Note: {nl}" for nl in note_lines
            )
            augmented_speech = speech_output.model_copy(update={"transcript": augmented_transcript})
        else:
            augmented_speech = speech_output

        # Step 2: Parallel Categorized Summarization & Action Extraction
        summary_output = self.summary_agent.process(augmented_speech)
        raw_task_list = self.action_agent.process(augmented_speech)

        # Prepend human shorthand highlight to executive summary when present
        final_summary = summary_output.summary
        if human_notes:
            first_note = human_notes.splitlines()[0].strip().lstrip("-*• ").strip()
            if first_note and first_note.lower() not in final_summary.lower():
                final_summary = f"{final_summary} Host focus note: {first_note.rstrip('.')}."

        # Step 3: Sequential Task Enrichment (Owner -> Deadline -> Priority/Effort/Subtasks)
        owner_tasks = self.owner_agent.process(raw_task_list, speech_output)
        deadline_tasks = self.deadline_agent.process(owner_tasks, speech_output)
        enriched_tasks = self.priority_agent.process(deadline_tasks, speech_output)

        for t in enriched_tasks:
            t.origin_meeting = meeting_title

        # Step 4: Validation, Deduplication & Confidence Calibration
        validated_list = self.validation_agent.process(enriched_tasks)

        # Step 5: Cross-Meeting Intelligence Reconciliation & Memory Matching
        reconciled_list = self.cross_meeting_agent.reconcile(validated_list)
        memory_matches = self.cross_meeting_agent.find_memory_matches_for_transcript(
            meeting_title, speech_output.transcript
        )

        commitment_counts = {}
        for t in reconciled_list.tasks:
            if t.owner:
                commitment_counts[t.owner.lower()] = commitment_counts.get(t.owner.lower(), 0) + 1
        for stat in speech_output.speaker_stats:
            stat.commitments = commitment_counts.get(stat.speaker.lower(), 0)

        # Step 6: Optional Hybrid LLM Enhancement (Gemini / OpenAI / Local Ollama)
        llm_res = self.llm_enhancer.enhance(
            title=meeting_title,
            transcript=speech_output.transcript,
            baseline_summary=final_summary,
            human_notes=human_notes,
            force_llm=input_data.use_llm,
        )
        final_summary = llm_res["summary"]
        summary_output = summary_output.model_copy(update={"summary": final_summary})

        # Step 7: Explainable Health Score, Sentiment, Financial Cost/ROI & CHBAE Verdict
        rate = input_data.hourly_rate or engine_settings.default_hourly_rate
        currency = input_data.currency or engine_settings.default_currency
        intel = self.meeting_intelligence_agent.analyze(
            title=meeting_title,
            speech=speech_output,
            summary=summary_output,
            tasks=reconciled_list.tasks,
            hourly_rate=rate,
            attendee_count=input_data.attendee_count,
            currency=currency,
        )

        return {
            "transcript": speech_output.transcript,
            "human_notes": human_notes,
            "speakers": speech_output.speakers,
            "speaker_stats": [s.model_dump() for s in speech_output.speaker_stats],
            "estimated_duration_minutes": speech_output.estimated_duration_minutes,
            "summary": final_summary,
            "decisions": summary_output.decisions,
            "risks": summary_output.risks,
            "completed_work": summary_output.completed_work,
            "questions": summary_output.questions,
            "health_score": intel["health_score"],
            "health_breakdown": intel["health_breakdown"],
            "sentiment_label": intel["sentiment_label"],
            "sentiment_score": intel["sentiment_score"],
            "estimated_cost": intel["estimated_cost"],
            "currency": intel["currency"],
            "roi_score": intel["roi_score"],
            "chbae_verdict": intel["chbae_verdict"],
            "cost_per_decision": intel["cost_per_decision"],
            "pii_redacted_count": pii_total,
            "pii_redacted_breakdown": pii_counts,
            "engine_used": llm_res["engine_used"],
            "followup_agenda": intel["followup_agenda"],
            "followup_digest": intel["followup_digest"],
            "memory_matches": memory_matches,
            "validation_status": reconciled_list.status,
            "overall_confidence": reconciled_list.overall_confidence,
            "tasks": [t.model_dump() for t in reconciled_list.tasks],
        }
