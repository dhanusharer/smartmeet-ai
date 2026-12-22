import re
import datetime
from typing import List
from models import EnrichedTask, SpeechOutput


class DeadlineAgent:
    """Deadline Agent: Resolves explicit ISO/named-month dates, relative weekdays,
    EOD/EOW, and 'in N days' phrases into dynamic ISO dates.
    """

    MONTH_MAP = {
        'jan': 1, 'january': 1, 'feb': 2, 'february': 2, 'mar': 3, 'march': 3,
        'apr': 4, 'april': 4, 'may': 5, 'jun': 6, 'june': 6, 'jul': 7, 'july': 7,
        'aug': 8, 'august': 8, 'sep': 9, 'sept': 9, 'september': 9,
        'oct': 10, 'october': 10, 'nov': 11, 'november': 11, 'dec': 12, 'december': 12,
    }

    def process(self, tasks: List[EnrichedTask], speech_data: SpeechOutput) -> List[EnrichedTask]:
        today = datetime.date.today()

        day_offsets = {
            'today': 0,
            'tonight': 0,
            'eod': 0,
            'end of day': 0,
            'tomorrow': 1,
            'eow': (4 - today.weekday()) % 7 or 7,
            'end of week': (4 - today.weekday()) % 7 or 7,
            'monday': (0 - today.weekday()) % 7 or 7,
            'tuesday': (1 - today.weekday()) % 7 or 7,
            'wednesday': (2 - today.weekday()) % 7 or 7,
            'thursday': (3 - today.weekday()) % 7 or 7,
            'friday': (4 - today.weekday()) % 7 or 7,
            'saturday': (5 - today.weekday()) % 7 or 7,
            'sunday': (6 - today.weekday()) % 7 or 7,
            'next week': 7,
            'in a week': 7,
        }

        for t in tasks:
            search_text = f"{t.task} {t.context or ''}".lower()
            resolved_reason = None

            # 1. Explicit ISO date (YYYY-MM-DD)
            iso_match = re.search(r'\b(20\d{2}[-/]\d{1,2}[-/]\d{1,2})\b', search_text)
            if iso_match:
                parts = re.split(r'[-/]', iso_match.group(1))
                t.deadline = f"{parts[0]}-{int(parts[1]):02d}-{int(parts[2]):02d}"
                resolved_reason = f"Explicit date ({t.deadline})"
            else:
                # 2. Named month + day (e.g., "July 28", "Dec 24")
                month_match = re.search(
                    r'\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?\b',
                    search_text,
                )
                if month_match:
                    m_num = self.MONTH_MAP[month_match.group(1)]
                    d_num = int(month_match.group(2))
                    year = today.year
                    try:
                        cand = datetime.date(year, m_num, d_num)
                        if cand < today - datetime.timedelta(days=30):
                            cand = datetime.date(year + 1, m_num, d_num)
                        t.deadline = cand.isoformat()
                        resolved_reason = f"Named date '{month_match.group(0)}' → {t.deadline}"
                    except ValueError:
                        pass

                # 3. "in N days"
                if not resolved_reason:
                    in_days = re.search(r'\bin\s+(\d{1,2})\s+days?\b', search_text)
                    if in_days:
                        days = int(in_days.group(1))
                        t.deadline = (today + datetime.timedelta(days=days)).isoformat()
                        resolved_reason = f"Relative offset (+{days}d) → {t.deadline}"

                # 4. Relative weekday / EOD / EOW
                if not resolved_reason:
                    for kw, offset in day_offsets.items():
                        if re.search(r'\b' + re.escape(kw) + r'\b', search_text):
                            # Handle "next Friday" (+7 if already upcoming in <=3 days)
                            extra = 7 if f"next {kw}" in search_text and kw in {
                                'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'
                            } and offset <= 3 else 0
                            t.deadline = (today + datetime.timedelta(days=offset + extra)).isoformat()
                            resolved_reason = f"Relative '{kw}' → {t.deadline}"
                            break

                # 5. Default sprint target (4 business days)
                if not resolved_reason:
                    t.deadline = (today + datetime.timedelta(days=4)).isoformat()
                    resolved_reason = f"Default sprint window (+4d) → {t.deadline}"

            if t.ai_reason:
                t.ai_reason = f"{t.ai_reason} | Deadline: {resolved_reason}"
            else:
                t.ai_reason = f"Deadline: {resolved_reason}"

        return tasks
