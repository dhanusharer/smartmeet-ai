import React, { useState, useEffect } from 'react';
import { PreMeetingBrief } from '../types';
import { generatePreMeetingBrief } from '../services/api';

interface PreMeetingBriefModalProps {
  isOpen: boolean;
  onClose: () => void;
  availablePeople: string[];
  onNotify: (type: 'success' | 'info' | 'warning' | 'error', title: string, detail?: string) => void;
}

export const PreMeetingBriefModal: React.FC<PreMeetingBriefModalProps> = ({
  isOpen,
  onClose,
  availablePeople,
  onNotify,
}) => {
  const [topic, setTopic] = useState('Sprint Readiness, OCR & Failover Review');
  const [selectedPeople, setSelectedPeople] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [brief, setBrief] = useState<PreMeetingBrief | null>(null);

  const peoplePool = availablePeople.length > 0 ? availablePeople : ['Alex', 'Kevin', 'Priya', 'Rahul'];

  useEffect(() => {
    if (isOpen && selectedPeople.length === 0) {
      setSelectedPeople(peoplePool.slice(0, 4));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const togglePerson = (p: string) => {
    setSelectedPeople((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    try {
      const res = await generatePreMeetingBrief(topic || 'Upcoming Team Sync', selectedPeople);
      setBrief(res);
    } catch (err: any) {
      onNotify('error', 'Brief Generation Failed', err?.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!brief) return;
    await navigator.clipboard.writeText(brief.brief_text);
    onNotify('success', 'Pre-Meeting Brief Copied', 'Ready to paste into Calendar or Slack.');
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3400, padding: '20px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="paper-card fade-up"
        style={{ width: '100%', maxWidth: '840px', maxHeight: '86vh', overflowY: 'auto', padding: '26px' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid var(--color-soft-linen)', paddingBottom: '12px' }}>
          <div>
            <div className="announcement-pill" style={{ marginBottom: '6px' }}>
              <span className="tag">Pre-Meeting Prep</span> Grounded Intelligence Dossier
            </div>
            <h3 className="heading-md" style={{ fontSize: '21px' }}>Prepare Before You Join the Call</h3>
          </div>
          <button onClick={onClose} className="btn-outline-linen" style={{ borderRadius: '100px' }}>✕ Esc</button>
        </div>

        <form onSubmit={handleGenerate} style={{ marginBottom: '18px' }}>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Upcoming meeting topic (e.g. OCR Scaling, Q3 Launch)..."
              style={{ flex: 1, padding: '10px 14px', borderRadius: '9px', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'var(--color-ink-black)', fontSize: '14px', fontWeight: 600 }}
            />
            <button type="submit" disabled={loading} className="btn-primary-dark">
              {loading ? 'Assembling...' : '⚡ Generate Dossier'}
            </button>
          </div>
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-stone)' }}>Attendees:</span>
            {peoplePool.map((p) => {
              const active = selectedPeople.includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePerson(p)}
                  style={{
                    padding: '4px 11px', borderRadius: '100px', fontSize: '12px', fontWeight: 700,
                    background: active ? '#2563eb' : 'var(--color-surface-subtle)',
                    color: active ? '#fff' : 'var(--color-ink-black)',
                    border: '1px solid var(--color-soft-linen)',
                  }}
                >
                  {active ? '✓ ' : '+ '}{p}
                </button>
              );
            })}
          </div>
        </form>

        {brief && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Recommended Talking Points */}
            <div style={{ background: 'rgba(37,99,235,0.08)', border: '1px solid rgba(37,99,235,0.32)', borderRadius: '12px', padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <strong style={{ fontSize: '12.5px', color: '#2563eb', textTransform: 'uppercase' }}>
                  🎯 AI-Recommended Talking Points
                </strong>
                <button onClick={handleCopy} className="btn-outline-linen" style={{ padding: '4px 10px', fontSize: '11.5px' }}>
                  📋 Copy Dossier
                </button>
              </div>
              <ul style={{ paddingLeft: '18px', fontSize: '13.5px', color: 'var(--color-ink-black)', lineHeight: 1.6 }}>
                {brief.talking_points.map((tp, i) => <li key={i} style={{ marginBottom: '4px', fontWeight: 500 }}>{tp}</li>)}
              </ul>
            </div>

            {/* Attendee Readiness Cards */}
            <div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--color-stone)', textTransform: 'uppercase', marginBottom: '8px' }}>
                👥 Attendee Open Commitments & Capacity Snapshot
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '10px' }}>
                {brief.attendee_dossiers.map((ad) => (
                  <div key={ad.name} style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '10px', padding: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <strong style={{ fontSize: '14px', color: 'var(--color-ink-black)' }}>{ad.name}</strong>
                      <span style={{
                        fontSize: '11px', fontWeight: 800, padding: '2px 8px', borderRadius: '100px',
                        background: ad.capacity_percent > 100 ? 'rgba(239,68,68,0.14)' : 'rgba(16,185,129,0.14)',
                        color: ad.capacity_percent > 100 ? '#dc2626' : '#059669',
                      }}>
                        {ad.capacity_percent}% ({ad.estimated_hours}h)
                      </span>
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--color-stone)', marginBottom: '6px' }}>
                      {ad.open_count} open • {ad.blocked_count} blocked • {ad.overdue_count} overdue
                    </div>
                    {ad.top_items.map((it) => (
                      <div key={it.id} style={{ fontSize: '11.5px', color: 'var(--color-ink-black)', background: 'var(--color-paper-white)', padding: '5px 8px', borderRadius: '6px', border: '1px solid var(--color-soft-linen)', marginBottom: '4px' }}>
                        <strong>[{it.status}]</strong> {it.task.slice(0, 44)}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Prior Decisions & Open Questions */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '10px', padding: '12px' }}>
                <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#7c3aed', textTransform: 'uppercase', marginBottom: '6px' }}>
                  ⚖️ Relevant Prior Decisions
                </div>
                {brief.related_decisions.map((d) => (
                  <div key={d.id} style={{ fontSize: '12.5px', color: 'var(--color-ink-black)', marginBottom: '5px' }}>
                    • <strong>[{d.status}]</strong> {d.title}
                  </div>
                ))}
              </div>
              <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '10px', padding: '12px' }}>
                <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#d97706', textTransform: 'uppercase', marginBottom: '6px' }}>
                  ❓ Open Questions & Recurring Risks
                </div>
                {brief.open_questions.map((q, i) => (
                  <div key={i} style={{ fontSize: '12.5px', color: 'var(--color-ink-black)', marginBottom: '5px' }}>• {q}</div>
                ))}
                {brief.recurring_blockers.slice(0, 2).map((b, i) => (
                  <div key={`b-${i}`} style={{ fontSize: '12.5px', color: '#dc2626', marginBottom: '4px' }}>
                    • ⚠️ {b.topic} ({b.count}x)
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
