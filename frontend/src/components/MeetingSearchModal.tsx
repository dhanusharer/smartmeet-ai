import React, { useState, useEffect, useRef } from 'react';
import { MeetingRecord, SearchQueryResponse } from '../types';
import { querySemanticSearch } from '../services/api';

interface MeetingSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  meetings: MeetingRecord[];
  onNavigateTab: (tab: string) => void;
}

export const MeetingSearchModal: React.FC<MeetingSearchModalProps> = ({
  isOpen,
  onClose,
  meetings,
  onNavigateTab,
}) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SearchQueryResponse | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const quickPresets = [
    'high priority',
    'blocked',
    'Redis',
    'failover',
    'Kevin',
    'completed',
  ];

  const runSearch = async (searchText: string) => {
    const cleaned = searchText.trim();
    if (!cleaned) {
      setResult(null);
      return;
    }
    setQuery(cleaned);
    setLoading(true);
    try {
      const res = await querySemanticSearch(cleaned);
      setResult(res);
    } catch {
      const low = cleaned.toLowerCase();
      const matchedM = meetings.filter(
        (m) =>
          m.title.toLowerCase().includes(low) ||
          m.summary.toLowerCase().includes(low) ||
          m.transcript.toLowerCase().includes(low)
      );
      setResult({
        query: cleaned,
        answer: `Found ${matchedM.length} matching meeting(s) locally for "${cleaned}".`,
        tasks: [],
        meetings: matchedM,
        decisions: [],
        total_hits: matchedM.length,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '72px',
        zIndex: 3300,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="paper-card fade-up"
        style={{ width: '92%', maxWidth: '720px', padding: '24px', maxHeight: '80vh', overflowY: 'auto' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div>
            <div className="announcement-pill" style={{ marginBottom: '6px' }}>
              <span className="tag">⌘K Semantic RAG</span> Universal Memory Search
            </div>
            <h3 className="heading-md" style={{ fontSize: '20px' }}>Search Meetings, Tasks & Decisions</h3>
          </div>
          <button onClick={onClose} className="btn-outline-linen" style={{ borderRadius: '100px' }}>✕ Esc</button>
        </div>

        {/* Preset Chips */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
          {quickPresets.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => runSearch(preset)}
              style={{
                padding: '4px 11px',
                borderRadius: '100px',
                fontSize: '12px',
                fontWeight: 600,
                background: query === preset ? '#2563eb' : 'var(--color-surface-subtle)',
                color: query === preset ? '#fff' : 'var(--color-ink-black)',
                border: '1px solid var(--color-soft-linen)',
              }}
            >
              🔍 {preset}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <form onSubmit={(e) => { e.preventDefault(); runSearch(query); }} style={{ display: 'flex', gap: '8px', marginBottom: '18px' }}>
          <input
            ref={inputRef}
            type="text"
            placeholder="Search anything across transcripts, owners, blockers, decisions..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              flex: 1,
              padding: '11px 14px',
              borderRadius: '9px',
              border: '1px solid var(--color-border-strong)',
              background: 'var(--color-surface-subtle)',
              color: 'var(--color-ink-black)',
              fontSize: '14px',
            }}
          />
          <button type="submit" disabled={loading} className="btn-primary-dark">
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>

        {/* Grounded RAG Answer */}
        {result && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ background: 'rgba(37, 99, 235, 0.08)', border: '1px solid rgba(37, 99, 235, 0.3)', borderRadius: '10px', padding: '14px' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', marginBottom: '4px' }}>
                🤖 Grounded RAG Summary ({result.total_hits} total hits)
              </div>
              <div style={{ fontSize: '13.5px', color: 'var(--color-ink-black)', lineHeight: 1.5 }}>{result.answer}</div>
            </div>

            {result.tasks.length > 0 && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <strong style={{ fontSize: '12px', color: 'var(--color-stone)', textTransform: 'uppercase' }}>
                    Matching Tasks ({result.tasks.length})
                  </strong>
                  <button onClick={() => { onNavigateTab('board'); onClose(); }} style={{ background: 'transparent', color: '#2563eb', fontSize: '12px', fontWeight: 700 }}>
                    Open Execution Board →
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {result.tasks.map((t) => (
                    <div key={t.id} style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--color-soft-linen)', background: 'var(--color-surface-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--color-ink-black)' }}>{t.task}</div>
                        <div style={{ fontSize: '11.5px', color: 'var(--color-stone)' }}>👤 {t.owner} • 📅 {t.deadline} • {t.priority}</div>
                      </div>
                      <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '100px', background: 'var(--color-paper-white)', border: '1px solid var(--color-soft-linen)', color: 'var(--color-ink-black)' }}>
                        {t.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.decisions.length > 0 && (
              <div>
                <strong style={{ fontSize: '12px', color: 'var(--color-stone)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                  Matching Decisions ({result.decisions.length})
                </strong>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {result.decisions.map((d) => (
                    <div key={d.id} style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--color-soft-linen)', background: 'var(--color-surface-subtle)', fontSize: '13px', color: 'var(--color-ink-black)' }}>
                      <strong>[{d.status}]</strong> {d.title} <span style={{ color: 'var(--color-stone)', fontSize: '11.5px' }}>({d.meeting_title})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.meetings.length > 0 && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <strong style={{ fontSize: '12px', color: 'var(--color-stone)', textTransform: 'uppercase' }}>
                    Matching Meetings ({result.meetings.length})
                  </strong>
                  <button onClick={() => { onNavigateTab('intelligence'); onClose(); }} style={{ background: 'transparent', color: '#2563eb', fontSize: '12px', fontWeight: 700 }}>
                    Open Memory Hub →
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {result.meetings.map((m) => (
                    <div key={m.id} style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--color-soft-linen)', background: 'var(--color-surface-subtle)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13.5px', fontWeight: 700, color: 'var(--color-ink-black)' }}>
                        <span>{m.title}</span>
                        <span style={{ fontSize: '11.5px', color: 'var(--color-stone)' }}>{m.date}</span>
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--color-stone)', marginTop: '3px' }}>{m.summary}</div>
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
