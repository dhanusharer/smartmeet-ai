import React, { useState, useRef, useEffect } from 'react';
import { EnrichedTask, CopilotAction } from '../types';
import {
  queryCopilot,
  rebalanceWorkload,
  updateTaskFields,
  createReminder,
} from '../services/api';

interface AiExecutionCopilotProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: EnrichedTask[];
  onDataMutated: () => Promise<void> | void;
  onNotify: (type: 'success' | 'info' | 'warning' | 'error', title: string, detail?: string) => void;
}

interface ChatMessage {
  sender: 'user' | 'ai';
  text: string;
  sources?: number;
  actions?: CopilotAction[];
}

export const AiExecutionCopilot: React.FC<AiExecutionCopilotProps> = ({
  isOpen,
  onClose,
  tasks,
  onDataMutated,
  onNotify,
}) => {
  const [query, setQuery] = useState('');
  const [thinking, setThinking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: 'ai',
      text: "👋 I'm your SQLite-grounded AI Execution Copilot. Ask me about sprint health, overloaded teammates, blockers, decisions, specific owners, or next meeting agendas — and trigger 1-click interventions directly.",
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, thinking]);

  if (!isOpen) return null;

  const quickQuestions = [
    'Who is overloaded right now?',
    'Show tasks blocking release',
    'How is our sprint health?',
    'What are our biggest deadline risks?',
    'Generate next meeting agenda',
  ];

  const handleExecuteAction = async (act: CopilotAction) => {
    try {
      let confirmation = '';
      if (act.action_type === 'rebalance') {
        const res = await rebalanceWorkload(act.payload.task_id, act.payload.new_owner);
        confirmation = `✅ ${res.message}`;
      } else if (act.action_type === 'update_status') {
        await updateTaskFields(act.payload.task_id, { status: act.payload.status, actor: 'AI Copilot' });
        confirmation = `✅ Moved task to "${act.payload.status}" in SQLite.`;
      } else if (act.action_type === 'extend_deadline') {
        const target = tasks.find((t) => t.id === act.payload.task_id);
        const base = target?.deadline && /^\d{4}-\d{2}-\d{2}$/.test(target.deadline) ? new Date(target.deadline) : new Date();
        base.setDate(base.getDate() + (act.payload.days || 2));
        const nextDate = base.toISOString().split('T')[0];
        await updateTaskFields(act.payload.task_id, { deadline: nextDate, actor: 'AI Copilot' });
        confirmation = `📅 Extended task deadline to ${nextDate}.`;
      } else if (act.action_type === 'send_reminder') {
        await createReminder({
          task_id: act.payload.task_id,
          recipient: act.payload.recipient,
          channel: 'Slack + Email',
          priority: 'High',
          message: act.payload.message,
        });
        confirmation = `🔔 Scheduled high-priority reminder for ${act.payload.recipient}.`;
      }

      await onDataMutated();
      setMessages((prev) => [...prev, { sender: 'ai', text: confirmation }]);
      onNotify('success', 'Copilot Action Executed', confirmation.replace(/^[^\w]+/, ''));
    } catch (err: any) {
      onNotify('error', 'Action Failed', err?.message);
    }
  };

  const handleAsk = async (userText: string) => {
    if (!userText.trim() || thinking) return;
    setMessages((prev) => [...prev, { sender: 'user', text: userText }]);
    setQuery('');
    setThinking(true);

    try {
      const res = await queryCopilot(userText);
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: res.answer,
          sources: res.sources,
          actions: res.actions,
        },
      ]);
    } catch {
      // Grounded client-side fallback using real tasks prop
      const open = tasks.filter((t) => t.status !== 'Completed');
      const blocked = open.filter((t) => t.status === 'Blocked');
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: `Offline local scan: Tracking ${tasks.length} tasks (${open.length} open, ${blocked.length} blocked). Start the FastAPI server on port 8000 for full RAG search & 1-click SQLite actions.`,
        },
      ]);
    } finally {
      setThinking(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        width: '450px',
        maxWidth: '94vw',
        background: 'var(--color-paper-white)',
        boxShadow: '-10px 0 36px rgba(0, 0, 0, 0.25)',
        zIndex: 3200,
        display: 'flex',
        flexDirection: 'column',
        borderLeft: '1px solid var(--color-soft-linen)',
      }}
    >
      {/* Header */}
      <div style={{ padding: '18px 22px', background: '#0f172a', color: '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '20px' }}>🤖</span>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0 }}>AI Execution Copilot</h3>
            <span style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 600 }}>Live SQLite RAG & Executable Actions</span>
          </div>
        </div>
        <button onClick={onClose} style={{ background: 'transparent', color: '#94a3b8', fontSize: '18px' }}>✕</button>
      </div>

      {/* Quick Prompts */}
      <div style={{ padding: '10px 14px', background: 'var(--color-surface-subtle)', borderBottom: '1px solid var(--color-soft-linen)', display: 'flex', gap: '6px', overflowX: 'auto' }}>
        {quickQuestions.map((q) => (
          <button
            key={q}
            onClick={() => handleAsk(q)}
            style={{
              whiteSpace: 'nowrap',
              padding: '5px 10px',
              borderRadius: '100px',
              fontSize: '11.5px',
              fontWeight: 600,
              background: 'var(--color-paper-white)',
              border: '1px solid var(--color-border-strong)',
              color: 'var(--color-ink-black)',
              flexShrink: 0,
            }}
          >
            💬 {q}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div style={{ flex: 1, padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', background: 'var(--color-warm-parchment)' }}>
        {messages.map((msg, idx) => (
          <div
            key={idx}
            style={{
              alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '90%',
              background: msg.sender === 'user' ? '#2563eb' : 'var(--color-paper-white)',
              color: msg.sender === 'user' ? '#ffffff' : 'var(--color-ink-black)',
              padding: '12px 14px',
              borderRadius: msg.sender === 'user' ? '14px 14px 2px 14px' : '14px 14px 14px 2px',
              border: msg.sender === 'user' ? 'none' : '1px solid var(--color-soft-linen)',
              boxShadow: 'var(--shadow-subtle)',
              fontSize: '13.5px',
              lineHeight: 1.55,
              whiteSpace: 'pre-wrap',
            }}
          >
            {msg.text}
            {typeof msg.sources === 'number' && msg.sources > 0 && (
              <div style={{ marginTop: '6px', fontSize: '10.5px', color: 'var(--color-ash)' }}>
                Grounded in {msg.sources} live SQLite record(s)
              </div>
            )}
            {msg.actions && msg.actions.length > 0 && (
              <div style={{ marginTop: '10px', paddingTop: '9px', borderTop: '1px dashed var(--color-border-strong)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '10.5px', fontWeight: 800, color: '#0284c7', textTransform: 'uppercase' }}>
                  ⚡ 1-Click Live Interventions:
                </span>
                {msg.actions.map((act, aIdx) => (
                  <button
                    key={aIdx}
                    onClick={() => handleExecuteAction(act)}
                    style={{
                      padding: '8px 11px',
                      borderRadius: '7px',
                      background: '#0284c7',
                      color: '#ffffff',
                      fontSize: '12px',
                      fontWeight: 700,
                      textAlign: 'left',
                    }}
                  >
                    {act.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {thinking && (
          <div style={{ alignSelf: 'flex-start', fontSize: '12.5px', color: 'var(--color-stone)', fontStyle: 'italic' }}>
            🤖 Querying live meeting & task database...
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => { e.preventDefault(); handleAsk(query); }}
        style={{ padding: '14px', background: 'var(--color-paper-white)', borderTop: '1px solid var(--color-soft-linen)', display: 'flex', gap: '8px' }}
      >
        <input
          type="text"
          placeholder="Ask about Kevin, blockers, decisions, health..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{
            flex: 1,
            padding: '10px 12px',
            borderRadius: '8px',
            border: '1px solid var(--color-border-strong)',
            background: 'var(--color-surface-subtle)',
            color: 'var(--color-ink-black)',
            fontSize: '13px',
          }}
        />
        <button type="submit" disabled={thinking} className="btn-primary-dark" style={{ padding: '10px 16px' }}>
          Send
        </button>
      </form>
    </div>
  );
};
