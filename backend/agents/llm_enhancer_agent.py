import os
import json
import requests
from typing import Dict, Any, Optional


class EngineSettingsStore:
    """Runtime settings for Hybrid LLM Mode, Privacy Guard, and Meeting Cost/ROI defaults.
    Keys stay strictly in-memory or environment variables (never written to tracked files).
    """

    def __init__(self):
        self.provider: str = "local"  # local, gemini, openai, ollama
        self.api_key: str = ""
        self.model: str = ""
        self.ollama_url: str = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434")
        self.default_redact_pii: bool = False
        self.default_hourly_rate: float = 85.0
        self.default_currency: str = "$"  # $, ₹, €

        if os.getenv("GEMINI_API_KEY"):
            self.provider = "gemini"
            self.api_key = os.getenv("GEMINI_API_KEY", "")
            self.model = "gemini-2.0-flash"
        elif os.getenv("OPENAI_API_KEY"):
            self.provider = "openai"
            self.api_key = os.getenv("OPENAI_API_KEY", "")
            self.model = "gpt-4o-mini"

    def update(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        if payload.get("provider") in {"local", "gemini", "openai", "ollama"}:
            self.provider = payload["provider"]
        if "api_key" in payload and payload["api_key"] is not None:
            # Allow empty string to clear runtime key, ignore masked placeholder
            if not str(payload["api_key"]).startswith("••••"):
                self.api_key = str(payload["api_key"]).strip()
        if payload.get("model") is not None:
            self.model = str(payload["model"]).strip()
        if payload.get("ollama_url"):
            self.ollama_url = str(payload["ollama_url"]).strip().rstrip("/")
        if payload.get("default_redact_pii") is not None:
            self.default_redact_pii = bool(payload["default_redact_pii"])
        if payload.get("default_hourly_rate") is not None:
            self.default_hourly_rate = max(1.0, float(payload["default_hourly_rate"]))
        if payload.get("default_currency") in {"$", "₹", "€"}:
            self.default_currency = payload["default_currency"]
        return self.public_view()

    def public_view(self) -> Dict[str, Any]:
        masked_key = f"••••{self.api_key[-4:]}" if len(self.api_key) >= 4 else ""
        return {
            "provider": self.provider,
            "has_api_key": bool(self.api_key),
            "api_key_preview": masked_key,
            "model": self.model or self.default_model_for(self.provider),
            "ollama_url": self.ollama_url,
            "default_redact_pii": self.default_redact_pii,
            "default_hourly_rate": self.default_hourly_rate,
            "default_currency": self.default_currency,
            "engine_label": self.active_engine_label(),
        }

    def default_model_for(self, provider: str) -> str:
        return {
            "gemini": "gemini-2.0-flash",
            "openai": "gpt-4o-mini",
            "ollama": "llama3.2",
            "local": "deterministic-11-agent-v4",
        }.get(provider, "deterministic-11-agent-v4")

    def active_engine_label(self) -> str:
        if self.provider == "local":
            return "Local 11-Agent Engine"
        if self.provider == "ollama":
            return f"Hybrid Ollama ({self.model or 'llama3.2'})"
        if self.api_key:
            return f"Hybrid {self.provider.title()} ({self.model or self.default_model_for(self.provider)})"
        return "Local 11-Agent Engine (No API Key)"


engine_settings = EngineSettingsStore()


class LLMEnhancerAgent:
    """Optional Hybrid LLM Refinement Agent.
    Safely enhances the deterministic 11-agent summary & Granola human-note synthesis
    using Gemini, OpenAI, or Local Ollama — gracefully falling back on any error.
    """

    def enhance(
        self,
        title: str,
        transcript: str,
        baseline_summary: str,
        human_notes: Optional[str] = None,
        force_llm: Optional[bool] = None,
    ) -> Dict[str, Any]:
        provider = engine_settings.provider
        should_run = (provider != "local") if force_llm is None else (force_llm and provider != "local")
        if not should_run:
            return {"enhanced": False, "summary": baseline_summary, "engine_used": "Local 11-Agent Engine"}

        if provider in {"gemini", "openai"} and not engine_settings.api_key:
            return {"enhanced": False, "summary": baseline_summary, "engine_used": "Local 11-Agent Engine (Fallback)"}

        prompt = (
            f"You are an AI Chief of Staff. Write a concise, 3-sentence executive summary for meeting '{title}'.\n"
            f"Baseline structured summary: {baseline_summary}\n"
        )
        if human_notes and human_notes.strip():
            prompt += f"Prioritize these private human shorthand notes from the attendee:\n{human_notes.strip()}\n"
        prompt += f"Transcript excerpt:\n{transcript[:2500]}\nReturn ONLY the crisp 3-sentence executive summary text."

        try:
            text = None
            if provider == "gemini":
                model = engine_settings.model or "gemini-2.0-flash"
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={engine_settings.api_key}"
                resp = requests.post(
                    url,
                    json={"contents": [{"parts": [{"text": prompt}]}]},
                    timeout=12,
                )
                if resp.ok:
                    data = resp.json()
                    text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
            elif provider == "openai":
                model = engine_settings.model or "gpt-4o-mini"
                resp = requests.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {engine_settings.api_key}", "Content-Type": "application/json"},
                    json={"model": model, "messages": [{"role": "user", "content": prompt}], "temperature": 0.2},
                    timeout=12,
                )
                if resp.ok:
                    text = resp.json()["choices"][0]["message"]["content"].strip()
            elif provider == "ollama":
                model = engine_settings.model or "llama3.2"
                resp = requests.post(
                    f"{engine_settings.ollama_url}/api/generate",
                    json={"model": model, "prompt": prompt, "stream": False},
                    timeout=15,
                )
                if resp.ok:
                    text = resp.json().get("response", "").strip()

            if text and len(text) >= 20:
                return {"enhanced": True, "summary": text, "engine_used": engine_settings.active_engine_label()}
        except Exception:
            pass

        return {"enhanced": False, "summary": baseline_summary, "engine_used": "Local 11-Agent Engine (Fallback)"}
