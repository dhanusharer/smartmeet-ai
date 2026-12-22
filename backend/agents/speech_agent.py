import re
from typing import List, Tuple, Optional, Dict
from models import SpeechOutput, MeetingInput, SpeakerStat


class SpeechAgent:
    """Speech Recognition & Diarization Cleaning Agent.
    Normalizes transcript text (including VTT/SRT subtitle files), fixes concatenated
    speaker tags, computes speaker talk-time & participation metrics, and extracts open questions.
    """

    def process(self, input_data: MeetingInput) -> SpeechOutput:
        raw_text = input_data.transcript or ""

        if not raw_text.strip():
            return SpeechOutput(
                transcript="No transcript recorded.",
                speakers=[],
                speaker_stats=[],
                questions=[],
                estimated_duration_minutes=0,
                confidence=0.5,
            )

        # 0. Pre-clean WebVTT / SRT subtitle headers and cue timestamps if uploaded
        cleaned_raw = self._strip_subtitle_markup(raw_text)

        # 1. Separate concatenated speaker labels (e.g., "done.Alex: let's" -> "done.\nAlex: let's")
        cleaned_text = re.sub(
            r'([^\n])((?:Speaker\s+\d+|[A-Z][a-zA-Z0-9\s_]{1,20}):)',
            r'\1\n\2',
            cleaned_raw,
        )

        # 2. Extract actual unique speakers, speaker stats, and questions
        extracted_speakers: List[str] = []
        speaker_metrics: Dict[str, Dict[str, int]] = {}
        questions: List[str] = []
        lines = [l.strip() for l in cleaned_text.split('\n') if l.strip()]

        normalized_lines: List[str] = []
        total_words = 0

        for line in lines:
            speaker_name, content = self._parse_speaker_and_content(line)
            content_cleaned = self._clean_speech_artifacts(content)
            if not content_cleaned:
                continue

            spk = speaker_name or (extracted_speakers[-1] if extracted_speakers else "Participant")
            if spk not in extracted_speakers:
                extracted_speakers.append(spk)
            if spk not in speaker_metrics:
                speaker_metrics[spk] = {"utterances": 0, "word_count": 0, "questions_asked": 0}

            words_in_line = len(content_cleaned.split())
            total_words += words_in_line
            speaker_metrics[spk]["utterances"] += 1
            speaker_metrics[spk]["word_count"] += words_in_line

            # Capture questions
            for sentence in re.split(r'(?<=[.!?])\s+', content_cleaned):
                s_clean = sentence.strip()
                if s_clean.endswith('?') and len(s_clean) >= 8:
                    speaker_metrics[spk]["questions_asked"] += 1
                    q_formatted = f"{spk}: {s_clean}"
                    if q_formatted not in questions and len(questions) < 6:
                        questions.append(q_formatted)

            normalized_lines.append(f"{spk}: {content_cleaned}")

        final_transcript = "\n".join(normalized_lines) if normalized_lines else raw_text
        final_speakers = extracted_speakers if extracted_speakers else (input_data.speakers or ["Speaker 1"])

        speaker_stats: List[SpeakerStat] = []
        for spk in final_speakers:
            m = speaker_metrics.get(spk, {"utterances": 0, "word_count": 0, "questions_asked": 0})
            share = round((m["word_count"] / max(total_words, 1)) * 100, 1)
            speaker_stats.append(
                SpeakerStat(
                    speaker=spk,
                    utterances=m["utterances"],
                    word_count=m["word_count"],
                    share_percent=share,
                    questions_asked=m["questions_asked"],
                    commitments=0,
                )
            )
        speaker_stats.sort(key=lambda s: s.word_count, reverse=True)

        # Approximate speaking rate ~130 wpm, scaled gently for concise transcripts
        est_minutes = max(5, min(90, int(round(max(total_words / 25.0, len(normalized_lines) * 1.8)))))

        return SpeechOutput(
            transcript=final_transcript,
            speakers=final_speakers,
            speaker_stats=speaker_stats,
            questions=questions,
            estimated_duration_minutes=est_minutes,
            confidence=0.94 if len(normalized_lines) > 0 else 0.70,
        )

    def _strip_subtitle_markup(self, text: str) -> str:
        """Convert VTT/SRT subtitle files into clean speaker-prefixed lines."""
        lines = text.splitlines()
        cleaned = []
        for line in lines:
            stripped = line.strip()
            if not stripped:
                continue
            if stripped.upper().startswith("WEBVTT") or stripped.upper().startswith("NOTE"):
                continue
            # Pure cue index numbers in SRT
            if re.match(r'^\d+$', stripped):
                continue
            # SRT/VTT timestamp lines e.g. 00:00:12.000 --> 00:00:15.500
            if re.match(r'^\d{1,2}:\d{2}(?::\d{2})?[\.,]\d{3}\s*-->', stripped):
                continue
            # Convert <v Speaker>Text</v> VTT voice tags
            vtt_voice = re.match(r'^<v\s+([^>]+)>(.*?)(?:</v>)?$', stripped, re.IGNORECASE)
            if vtt_voice:
                cleaned.append(f"{vtt_voice.group(1).strip()}: {vtt_voice.group(2).strip()}")
                continue
            # Strip leftover HTML/VTT tags
            stripped = re.sub(r'<[^>]+>', '', stripped).strip()
            if stripped:
                cleaned.append(stripped)
        return "\n".join(cleaned)

    def _parse_speaker_and_content(self, line: str) -> Tuple[Optional[str], str]:
        """Parse speaker and content from a line, handling nested prefixes and timestamps."""
        text = line.strip()
        # Strip leading timestamps like [10:15] or (00:12)
        text = re.sub(r'^[\[\(]\d{1,2}:\d{2}(?::\d{2})?[\]\)]\s*', '', text)
        speaker = None

        safety_count = 0
        while safety_count < 3:
            safety_count += 1
            m_colon = re.match(r'^([A-Za-z][A-Za-z0-9_\s\.\-]{0,28}):\s*(.*)$', text)
            if m_colon:
                cand_spk = m_colon.group(1).strip()
                rest = m_colon.group(2).strip()
                # Avoid splitting URLs or times or generic labels like "Note:"
                if cand_spk.lower() in {"http", "https", "note", "update", "important", "warning", "action", "decision", "risk"}:
                    break
                m_inner_colon = re.match(r'^([A-Za-z][A-Za-z0-9_\s]{0,25}):\s*(.*)$', rest)
                m_inner_talks = re.match(r'^([A-Za-z][A-Za-z0-9_\s]{0,25})\s+(?:talks|says|speaking):\s*(.*)$', rest, re.IGNORECASE)
                if m_inner_colon or m_inner_talks:
                    text = rest
                    continue
                speaker = cand_spk
                text = rest
                break

            m_talks = re.match(r'^([A-Za-z][A-Za-z0-9_\s]{0,25})\s+(?:talks|says|speaking):\s*(.*)$', text, re.IGNORECASE)
            if m_talks:
                speaker = m_talks.group(1).strip()
                text = m_talks.group(2).strip()
                break

            m_bracket = re.match(r'^\[([A-Za-z][A-Za-z0-9_\s]{0,25})\]:?\s*(.*)$', text)
            if m_bracket:
                speaker = m_bracket.group(1).strip()
                text = m_bracket.group(2).strip()
                break

            break

        m_intro = re.search(r'\bmy name is ([A-Z][a-z]+)\b', text, re.IGNORECASE)
        if m_intro and (not speaker or speaker.lower() in ['participant', 'unknown', 'speaker 1']):
            speaker = m_intro.group(1).capitalize()

        return speaker, text

    def _clean_speech_artifacts(self, text: str) -> str:
        """Clean speech stuttering, repeated words, and excessive whitespace."""
        if not text:
            return ""

        words = text.split()
        dedup_words = []
        for w in words:
            clean_w = re.sub(r'[^\w]', '', w.lower())
            if dedup_words:
                prev_clean = re.sub(r'[^\w]', '', dedup_words[-1].lower())
                if clean_w and clean_w == prev_clean and len(clean_w) > 2:
                    continue
            dedup_words.append(w)

        cleaned = " ".join(dedup_words)
        cleaned = re.sub(r'\s+', ' ', cleaned).strip()
        return cleaned
