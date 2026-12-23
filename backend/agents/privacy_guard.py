import re
from typing import Tuple, Dict


class PrivacyGuard:
    """Enterprise PII & Secret Redaction Guard.
    Masks emails, phone numbers, API keys/tokens, credit cards, and SSNs before
    external LLM submission, storage (when enabled), or external report sharing.
    """

    PATTERNS = [
        ("API_KEY", re.compile(r'\b(?:sk-[A-Za-z0-9_\-]{12,}|AIza[0-9A-Za-z\-_]{16,}|ghp_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9\-]{10,}|Bearer\s+[A-Za-z0-9\-_\.]{16,})\b')),
        ("EMAIL", re.compile(r'\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b')),
        ("CARD", re.compile(r'\b(?:\d{4}[-\s]?){3}\d{4}\b')),
        ("SSN", re.compile(r'\b\d{3}-\d{2}-\d{4}\b')),
        ("PHONE", re.compile(r'(?<!\d)(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3}\)?[-.\s])\d{3}[-.\s]\d{4}(?!\d)')),
    ]

    def redact(self, text: str) -> Tuple[str, Dict[str, int]]:
        if not text:
            return "", {}

        masked = text
        counts: Dict[str, int] = {}

        for label, pattern in self.PATTERNS:
            matches = pattern.findall(masked)
            if matches:
                counts[label] = len(matches)
                masked = pattern.sub(f"[REDACTED_{label}]", masked)

        return masked, counts

    def total_redactions(self, counts: Dict[str, int]) -> int:
        return sum(counts.values())
