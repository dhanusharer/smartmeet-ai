import ipaddress
import socket
import requests
from urllib.parse import urlparse
from typing import Dict, Any, List, Tuple
import database


class WebhookDispatcher:
    """Real Outbound Webhook Engine supporting Slack Block Kit, Discord Rich Embeds,
    Microsoft Teams Adaptive Cards, and Custom JSON with SSRF protection.
    """

    BLOCKED_HOSTS = {"169.254.169.254", "metadata.google.internal", "metadata.goog"}

    def validate_url(self, url: str) -> Tuple[bool, str]:
        try:
            parsed = urlparse(url.strip())
            if parsed.scheme not in {"http", "https"}:
                return False, "Only http:// and https:// webhook URLs are allowed."
            host = (parsed.hostname or "").lower()
            if not host:
                return False, "Webhook URL must include a valid hostname."
            if host in self.BLOCKED_HOSTS:
                return False, "Blocked cloud metadata address."
            try:
                ip_obj = ipaddress.ip_address(host)
                if ip_obj.is_link_local:
                    return False, "Link-local metadata IP addresses are blocked."
            except ValueError:
                pass
            return True, "ok"
        except Exception as e:
            return False, f"Invalid URL: {e}"

    def build_payload(self, provider: str, event: str, data: Dict[str, Any]) -> Dict[str, Any]:
        title = data.get("title") or "SmartMeet AI Event"
        summary = data.get("summary") or data.get("message") or "Meeting intelligence update."
        tasks = data.get("tasks") or []
        health = data.get("health_score")

        if provider == "slack":
            blocks = [
                {"type": "header", "text": {"type": "plain_text", "text": f"🧠 SmartMeet AI — {title}"}},
                {"type": "section", "text": {"type": "mrkdwn", "text": f"*Event:* `{event}`" + (f" | *Health Score:* `{health}%`" if health else "") + f"\n{summary}"}},
            ]
            if tasks:
                lines = "\n".join(f"• *[{t.get('priority', 'Med')}]* {t.get('task')} — `@{t.get('owner')}` (Due: `{t.get('deadline')}`)" for t in tasks[:6])
                blocks.append({"type": "section", "text": {"type": "mrkdwn", "text": f"*Action Items ({len(tasks)}):*\n{lines}"}})
            return {"text": f"SmartMeet AI ({event}): {title}", "blocks": blocks}

        if provider == "discord":
            fields = [
                {"name": f"[{t.get('priority', 'Med')}] {t.get('owner', 'Team')}", "value": f"{t.get('task')} (Due {t.get('deadline')})", "inline": False}
                for t in tasks[:5]
            ]
            return {
                "username": "SmartMeet AI v4.0",
                "embeds": [{
                    "title": f"🧠 {title}",
                    "description": summary[:1500],
                    "color": 2450411,
                    "fields": fields,
                    "footer": {"text": f"Event: {event}" + (f" • Health: {health}%" if health else "")},
                }],
            }

        if provider == "teams":
            facts = [{"name": t.get("owner", "Team"), "value": f"{t.get('task')} (Due {t.get('deadline')})"} for t in tasks[:6]]
            return {
                "@type": "MessageCard",
                "@context": "http://schema.org/extensions",
                "themeColor": "2563EB",
                "summary": f"SmartMeet AI: {title}",
                "sections": [{
                    "activityTitle": f"SmartMeet AI v4.0 — {title}",
                    "activitySubtitle": f"Event: {event}",
                    "text": summary,
                    "facts": facts,
                }],
            }

        return {"source": "smartmeet-ai-v4", "event": event, "data": data}

    def fire_single(self, webhook: Dict[str, Any], event: str, data: Dict[str, Any]) -> Dict[str, Any]:
        ok, err = self.validate_url(webhook["url"])
        if not ok:
            return database.log_webhook_delivery(
                webhook["id"], webhook["name"], webhook["provider"], event, 0, False, err
            )

        payload = self.build_payload(webhook["provider"], event, data)
        try:
            resp = requests.post(webhook["url"], json=payload, timeout=6)
            success = 200 <= resp.status_code < 300
            return database.log_webhook_delivery(
                webhook["id"], webhook["name"], webhook["provider"], event,
                resp.status_code, success, (resp.text or "OK")[:220],
            )
        except Exception as exc:
            return database.log_webhook_delivery(
                webhook["id"], webhook["name"], webhook["provider"], event,
                0, False, str(exc)[:220],
            )

    def dispatch_event(self, event: str, data: Dict[str, Any]) -> List[Dict[str, Any]]:
        logs = []
        for wh in database.get_webhooks():
            if wh.get("enabled") and event in (wh.get("events") or []):
                logs.append(self.fire_single(wh, event, data))
        return logs
