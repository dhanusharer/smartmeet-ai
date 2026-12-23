import React, { useState, useEffect } from 'react';
import { EngineSettings, WebhookRecord, WebhookLogRecord } from '../types';
import {
  fetchEngineSettings,
  updateEngineSettings,
  previewPiiRedaction,
  fetchWebhooks,
  createWebhook,
  toggleWebhook,
  deleteWebhook,
  testWebhook,
  fetchWebhookPreview,
} from '../services/api';

interface SettingsIntegrationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSettingsChanged: () => void;
  onNotify: (type: 'success' | 'info' | 'warning' | 'error', title: string, detail?: string) => void;
}

export const SettingsIntegrationsModal: React.FC<SettingsIntegrationsModalProps> = ({
  isOpen,
  onClose,
  onSettingsChanged,
  onNotify,
}) => {
  const [tab, setTab] = useState<'engine' | 'roi' | 'webhooks'>('engine');
  const [settings, setSettings] = useState<EngineSettings | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [piiSample, setPiiSample] = useState('Contact alex@acme.com or 415-555-8291 using key sk-demo1234567890abcd.');
  const [piiPreview, setPiiPreview] = useState<{ redacted_text: string; total_redactions: number } | null>(null);

  const [webhooks, setWebhooks] = useState<WebhookRecord[]>([]);
  const [logs, setLogs] = useState<WebhookLogRecord[]>([]);
  const [whForm, setWhForm] = useState({ name: '', provider: 'slack', url: '' });
  const [payloadPreview, setPayloadPreview] = useState<string>('');

  const loadAll = async () => {
    const [s, wh] = await Promise.all([fetchEngineSettings(), fetchWebhooks()]);
    if (s) setSettings(s);
    setWebhooks(wh.webhooks);
    setLogs(wh.logs);
  };

  useEffect(() => {
    if (isOpen) {
      loadAll();
      setApiKeyInput('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    try {
      const payload: Record<string, any> = {
        provider: settings.provider,
        model: settings.model,
        ollama_url: settings.ollama_url,
        default_redact_pii: settings.default_redact_pii,
        default_hourly_rate: settings.default_hourly_rate,
        default_currency: settings.default_currency,
      };
      if (apiKeyInput.trim()) payload.api_key = apiKeyInput.trim();
      const updated = await updateEngineSettings(payload);
      setSettings(updated);
      setApiKeyInput('');
      onSettingsChanged();
      onNotify('success', 'Engine Settings Saved', `Active engine: ${updated.engine_label}`);
    } catch (err: any) {
      onNotify('error', 'Save Failed', err?.message);
    }
  };

  const handleTestPii = async () => {
    try {
      const res = await previewPiiRedaction(piiSample);
      setPiiPreview(res);
    } catch (err: any) {
      onNotify('error', 'Privacy Preview Error', err?.message);
    }
  };

  const handleAddWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whForm.name.trim() || !whForm.url.trim()) return;
    try {
      await createWebhook({ ...whForm, events: ['meeting.completed', 'tasks.approved'] });
      setWhForm({ name: '', provider: 'slack', url: '' });
      await loadAll();
      onNotify('success', 'Webhook Added', 'Configured for meeting.completed & tasks.approved events.');
    } catch (err: any) {
      onNotify('error', 'Webhook Rejected', err?.message);
    }
  };

  const handleTestWebhook = async (id: string) => {
    try {
      const res = await testWebhook(id);
      await loadAll();
      onNotify(
        res.log.success ? 'success' : 'warning',
        res.log.success ? 'Webhook Delivered' : 'Webhook Delivery Returned Error',
        `Status ${res.log.status_code || 'Network'}: ${res.log.response_preview.slice(0, 70)}`
      );
    } catch (err: any) {
      onNotify('error', 'Test Fire Failed', err?.message);
    }
  };

  const handlePreviewPayload = async (provider: string) => {
    try {
      const res = await fetchWebhookPreview(provider);
      setPayloadPreview(JSON.stringify(res.payload, null, 2));
    } catch {}
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3500, padding: '20px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="paper-card fade-up"
        style={{ width: '100%', maxWidth: '820px', maxHeight: '86vh', overflowY: 'auto', padding: '26px' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid var(--color-soft-linen)', paddingBottom: '12px' }}>
          <div>
            <div className="announcement-pill" style={{ marginBottom: '6px' }}>
              <span className="tag">v4.0 Studio</span> Hybrid AI Engine, Privacy & Outbound Webhooks
            </div>
            <h3 className="heading-md" style={{ fontSize: '21px' }}>SmartMeet Platform Configuration</h3>
          </div>
          <button onClick={onClose} className="btn-outline-linen" style={{ borderRadius: '100px' }}>✕ Esc</button>
        </div>

        {/* Tab Bar */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '18px' }}>
          {[
            { id: 'engine', label: '🧠 Hybrid AI & Privacy Guard' },
            { id: 'roi', label: '💰 Meeting Cost & Currency' },
            { id: 'webhooks', label: `🔗 Outbound Webhooks (${webhooks.length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              style={{
                padding: '8px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 700,
                background: tab === t.id ? '#2563eb' : 'var(--color-surface-subtle)',
                color: tab === t.id ? '#fff' : 'var(--color-ink-black)',
                border: '1px solid var(--color-soft-linen)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: HYBRID LLM & PRIVACY GUARD */}
        {tab === 'engine' && settings && (
          <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '12px', padding: '16px' }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', marginBottom: '10px' }}>
                Intelligence Engine Mode (Active: {settings.engine_label})
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '12px' }}>
                {[
                  { id: 'local', title: 'Local 11-Agent', sub: '$0 • Sub-120ms' },
                  { id: 'gemini', title: 'Hybrid Gemini', sub: 'gemini-2.0-flash' },
                  { id: 'openai', title: 'Hybrid OpenAI', sub: 'gpt-4o-mini' },
                  { id: 'ollama', title: 'Local Ollama', sub: 'llama3.2 / local' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSettings({ ...settings, provider: opt.id as any })}
                    style={{
                      padding: '10px', borderRadius: '9px', textAlign: 'left',
                      background: settings.provider === opt.id ? 'rgba(37,99,235,0.14)' : 'var(--color-paper-white)',
                      border: settings.provider === opt.id ? '2px solid #2563eb' : '1px solid var(--color-soft-linen)',
                      color: 'var(--color-ink-black)',
                    }}
                  >
                    <div style={{ fontSize: '13px', fontWeight: 800 }}>{opt.title}</div>
                    <div style={{ fontSize: '11px', color: 'var(--color-stone)' }}>{opt.sub}</div>
                  </button>
                ))}
              </div>

              {settings.provider !== 'local' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  {settings.provider !== 'ollama' ? (
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-stone)' }}>
                        Runtime API Key {settings.has_api_key ? `(Saved: ${settings.api_key_preview})` : '(In-memory only, never committed)'}
                      </label>
                      <input
                        type="password"
                        value={apiKeyInput}
                        onChange={(e) => setApiKeyInput(e.target.value)}
                        placeholder="Paste key or leave blank to keep current"
                        style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '13px' }}
                      />
                    </div>
                  ) : (
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-stone)' }}>Ollama Base URL</label>
                      <input
                        type="text"
                        value={settings.ollama_url}
                        onChange={(e) => setSettings({ ...settings, ollama_url: e.target.value })}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '13px' }}
                      />
                    </div>
                  )}
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-stone)' }}>Model Name</label>
                    <input
                      type="text"
                      value={settings.model}
                      onChange={(e) => setSettings({ ...settings, model: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '13px' }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Privacy Guard Section */}
            <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '12px', padding: '16px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', fontWeight: 700, color: 'var(--color-ink-black)', cursor: 'pointer', marginBottom: '10px' }}>
                <input
                  type="checkbox"
                  checked={settings.default_redact_pii}
                  onChange={(e) => setSettings({ ...settings, default_redact_pii: e.target.checked })}
                />
                🛡️ Enable Enterprise PII & Secret Redaction Guard by default (masks Emails, Phones, API Keys, Cards & SSNs)
              </label>

              <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                <input
                  type="text"
                  value={piiSample}
                  onChange={(e) => setPiiSample(e.target.value)}
                  style={{ flex: 1, padding: '8px 10px', borderRadius: '7px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '12.5px' }}
                />
                <button type="button" onClick={handleTestPii} className="btn-outline-linen">Test Redaction</button>
              </div>
              {piiPreview && (
                <div style={{ background: '#0f172a', color: '#34d399', padding: '10px 12px', borderRadius: '8px', fontSize: '12px', fontFamily: 'ui-monospace, monospace' }}>
                  [{piiPreview.total_redactions} masked] {piiPreview.redacted_text}
                </div>
              )}
            </div>

            <button type="submit" className="btn-primary-dark" style={{ justifyContent: 'center', padding: '11px' }}>
              ✓ Save Engine & Privacy Settings
            </button>
          </form>
        )}

        {/* TAB 2: COST & ROI DEFAULTS */}
        {tab === 'roi' && settings && (
          <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '12px', padding: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--color-stone)', marginBottom: '6px' }}>
                  Display Currency
                </label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {(['$', '₹', '€'] as const).map((cur) => (
                    <button
                      key={cur}
                      type="button"
                      onClick={() => setSettings({ ...settings, default_currency: cur })}
                      style={{
                        flex: 1, padding: '10px', borderRadius: '8px', fontSize: '16px', fontWeight: 800,
                        background: settings.default_currency === cur ? '#2563eb' : 'var(--color-paper-white)',
                        color: settings.default_currency === cur ? '#fff' : 'var(--color-ink-black)',
                        border: '1px solid var(--color-border-strong)',
                      }}
                    >
                      {cur}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--color-stone)', marginBottom: '6px' }}>
                  Avg Loaded Hourly Rate per Attendee ({settings.default_currency}/hr)
                </label>
                <input
                  type="number"
                  min={1}
                  max={50000}
                  value={settings.default_hourly_rate}
                  onChange={(e) => setSettings({ ...settings, default_hourly_rate: Number(e.target.value) || 85 })}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '15px', fontWeight: 700 }}
                />
              </div>
            </div>
            <button type="submit" className="btn-primary-dark" style={{ justifyContent: 'center', padding: '11px' }}>
              ✓ Save Burn-Rate & ROI Defaults
            </button>
          </form>
        )}

        {/* TAB 3: OUTBOUND WEBHOOKS */}
        {tab === 'webhooks' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <form onSubmit={handleAddWebhook} style={{ display: 'grid', gridTemplateColumns: '140px 110px 1fr auto', gap: '8px' }}>
              <input
                required
                placeholder="Label (e.g. #sprint-ops)"
                value={whForm.name}
                onChange={(e) => setWhForm({ ...whForm, name: e.target.value })}
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '13px' }}
              />
              <select
                value={whForm.provider}
                onChange={(e) => setWhForm({ ...whForm, provider: e.target.value })}
                style={{ padding: '8px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '13px', fontWeight: 600 }}
              >
                <option value="slack">Slack</option>
                <option value="discord">Discord</option>
                <option value="teams">MS Teams</option>
                <option value="custom">Custom JSON</option>
              </select>
              <input
                required
                type="url"
                placeholder="https://hooks.slack.com/services/..."
                value={whForm.url}
                onChange={(e) => setWhForm({ ...whForm, url: e.target.value })}
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '13px' }}
              />
              <button type="submit" className="btn-primary-dark" style={{ padding: '8px 14px' }}>+ Add</button>
            </form>

            {webhooks.length === 0 ? (
              <div style={{ padding: '18px', textAlign: 'center', background: 'var(--color-surface-subtle)', borderRadius: '10px', color: 'var(--color-stone)', fontSize: '13px' }}>
                No outbound webhooks registered yet. Add a Slack, Discord, Teams, or custom endpoint above — or preview native payloads below.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {webhooks.map((wh) => (
                  <div key={wh.id} style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '10px', padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--color-ink-black)' }}>
                        {wh.name} <span style={{ fontSize: '11px', color: '#2563eb', textTransform: 'uppercase' }}>[{wh.provider}]</span>
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--color-stone)' }}>
                        {wh.url.slice(0, 56)} • Last: {wh.last_status}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button onClick={() => handleTestWebhook(wh.id)} className="btn-primary-dark" style={{ padding: '5px 10px', fontSize: '11.5px' }}>
                        🚀 Test
                      </button>
                      <button
                        onClick={async () => { await toggleWebhook(wh.id, !wh.enabled); await loadAll(); }}
                        className="btn-outline-linen"
                        style={{ padding: '5px 10px', fontSize: '11.5px' }}
                      >
                        {wh.enabled ? 'Pause' : 'Enable'}
                      </button>
                      <button
                        onClick={async () => { await deleteWebhook(wh.id); await loadAll(); }}
                        style={{ padding: '5px 9px', borderRadius: '7px', background: 'rgba(239,68,68,0.12)', color: '#dc2626', fontSize: '11.5px', fontWeight: 700 }}
                      >
                        🗑
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Native Payload Preview Buttons */}
            <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '10px', padding: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
                <strong style={{ fontSize: '12px', color: 'var(--color-stone)', textTransform: 'uppercase' }}>
                  Native Provider Payload Inspector
                </strong>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {['slack', 'discord', 'teams', 'custom'].map((p) => (
                    <button key={p} onClick={() => handlePreviewPayload(p)} className="btn-outline-linen" style={{ padding: '3px 9px', fontSize: '11px', textTransform: 'capitalize' }}>
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              {payloadPreview && (
                <pre style={{ background: '#0f172a', color: '#7dd3fc', padding: '10px', borderRadius: '8px', fontSize: '11px', maxHeight: '170px', overflow: 'auto' }}>
                  {payloadPreview}
                </pre>
              )}
            </div>

            {logs.length > 0 && (
              <div>
                <strong style={{ fontSize: '12px', color: 'var(--color-stone)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                  Recent Delivery Logs ({logs.length})
                </strong>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', maxHeight: '130px', overflowY: 'auto' }}>
                  {logs.slice(0, 6).map((l) => (
                    <div key={l.id} style={{ fontSize: '11.5px', padding: '6px 10px', borderRadius: '7px', background: 'var(--color-surface-subtle)', color: 'var(--color-ink-black)', display: 'flex', justifyContent: 'space-between' }}>
                      <span><strong>{l.webhook_name}</strong> ({l.event}) — {l.response_preview.slice(0, 50)}</span>
                      <span style={{ color: l.success ? '#059669' : '#dc2626', fontWeight: 700 }}>{l.success ? `HTTP ${l.status_code}` : 'Failed'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
