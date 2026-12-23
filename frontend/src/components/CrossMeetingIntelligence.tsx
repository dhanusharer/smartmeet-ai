import React, { useState, useEffect } from 'react';
import { CrossMeetingRecap, MeetingRecord, DecisionRecord, KnowledgeGraphData, MeetingCompareData } from '../types';
import {
  updateDecisionStatus,
  reuseDecision,
  rebalanceWorkload,
  getMeetingMarkdownUrl,
  compareMeetings,
} from '../services/api';
import { KnowledgeGraph } from './KnowledgeGraph';

interface CrossMeetingIntelligenceProps {
  recap: CrossMeetingRecap | null;
  meetings: MeetingRecord[];
  decisions: DecisionRecord[];
  knowledgeGraph: KnowledgeGraphData | null;
  onRefresh: () => Promise<void> | void;
  onNotify: (type: 'success' | 'info' | 'warning' | 'error', title: string, detail?: string) => void;
}

export const CrossMeetingIntelligence: React.FC<CrossMeetingIntelligenceProps> = ({
  recap,
  meetings,
  decisions,
  knowledgeGraph,
  onRefresh,
  onNotify,
}) => {
  const [subView, setSubView] = useState<'hub' | 'graph' | 'diff'>('hub');
  const [showChangesSummary, setShowChangesSummary] = useState<boolean>(true);
  const [showAllMeetings, setShowAllMeetings] = useState<boolean>(false);
  const [selectedMeeting, setSelectedMeeting] = useState<MeetingRecord | null>(null);

  // Side-by-Side Meeting Diff State (v4.0)
  const [compareA, setCompareA] = useState<string>('');
  const [compareB, setCompareB] = useState<string>('');
  const [diffResult, setDiffResult] = useState<MeetingCompareData | null>(null);
  const [diffLoading, setDiffLoading] = useState<boolean>(false);

  useEffect(() => {
    if (meetings.length >= 2 && !compareA && !compareB) {
      setCompareA(meetings[1].id);
      setCompareB(meetings[0].id);
    }
  }, [meetings, compareA, compareB]);

  const handleRunCompare = async () => {
    if (!compareA || !compareB || compareA === compareB) {
      onNotify('warning', 'Select Two Different Meetings', 'Choose two distinct meetings to compare.');
      return;
    }
    setDiffLoading(true);
    try {
      const res = await compareMeetings(compareA, compareB);
      setDiffResult(res);
    } catch (err: any) {
      onNotify('error', 'Comparison Failed', err?.message);
    } finally {
      setDiffLoading(false);
    }
  };

  useEffect(() => {
    if (subView === 'diff' && compareA && compareB && compareA !== compareB && !diffResult) {
      handleRunCompare();
    }
  }, [subView, compareA, compareB]);

  const repeatedBlockers = recap?.repeated_blockers || [];
  const ownerStats = recap?.overdue_by_owner || [];
  const memoryMatches = recap?.memory_matches || [];
  const deltaBriefing = recap?.delta_briefing;
  const nextAgenda = recap?.next_meeting_agenda || [];
  const dna = recap?.project_dna;
  const executionRate = recap?.execution_rate ?? 0;
  const decisionStability = recap?.decision_stability ?? 100;

  const handleDecisionStatusChange = async (decId: string, newStatus: string) => {
    try {
      await updateDecisionStatus(decId, newStatus);
      await onRefresh();
      onNotify('success', 'Decision Lifecycle Updated', `Status set to ${newStatus}. Stability recalculated.`);
    } catch (err: any) {
      onNotify('error', 'Update Failed', err?.message);
    }
  };

  const handleReuseDecision = async (decId: string, title: string) => {
    try {
      await reuseDecision(decId);
      await onRefresh();
      onNotify('success', 'Decision Reused', `Logged reuse of "${title}" in Organizational Memory.`);
    } catch (err: any) {
      onNotify('error', 'Reuse Failed', err?.message);
    }
  };

  const handleRebalance = async () => {
    try {
      const res = await rebalanceWorkload();
      await onRefresh();
      onNotify(res.status === 'rebalanced' ? 'success' : 'info', 'Workload Balancer', res.message);
    } catch (err: any) {
      onNotify('error', 'Rebalance Failed', err?.message);
    }
  };

  const handleCopyAgenda = async () => {
    const text = `Next Sync Auto-Generated Agenda:\n` + nextAgenda.map((a, i) => `${i + 1}. ${a}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      onNotify('success', 'Agenda Copied', 'Ready to paste into your Google Calendar invite.');
    } catch {
      onNotify('warning', 'Copy Failed');
    }
  };

  const statusBadgeColor: Record<string, { bg: string; color: string }> = {
    Proposed: { bg: 'rgba(100,116,139,0.16)', color: '#64748b' },
    Approved: { bg: 'rgba(37,99,235,0.14)', color: '#2563eb' },
    Implemented: { bg: 'rgba(124,58,237,0.14)', color: '#7c3aed' },
    Verified: { bg: 'rgba(16,185,129,0.15)', color: '#059669' },
    Changed: { bg: 'rgba(245,158,11,0.18)', color: '#d97706' },
  };

  return (
    <div className="paper-card fade-up" style={{ maxWidth: '1360px', margin: '0 auto' }}>
      {/* 1. DYNAMIC PROJECT DNA BAR */}
      <div style={{ background: '#0f172a', borderRadius: '12px', padding: '12px 18px', color: '#ffffff', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', fontSize: '12.5px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>🧬</span>
          <strong style={{ color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.6px' }}>Project DNA:</strong>
        </div>
        <div>🎯 <strong>Latest:</strong> {dna?.focus || meetings[0]?.title || 'Active Sprint'}</div>
        <div>🔥 <strong>Top Risk:</strong> {dna?.top_risk || 'None'}</div>
        <div>👤 <strong>Heaviest Load:</strong> {dna?.heaviest_owner || 'Balanced'}</div>
        <div>⚖️ <strong>Stability:</strong> {decisionStability}%</div>
        <div style={{ background: 'rgba(56, 189, 248, 0.16)', color: '#7dd3fc', padding: '3px 10px', borderRadius: '100px', fontWeight: 700, border: '1px solid rgba(56,189,248,0.4)' }}>
          📊 {dna?.meetings_indexed ?? meetings.length} Meetings Indexed ({dna?.linked_entities ?? 0} Linked Entities)
        </div>
      </div>

      {/* v4.0 SUB-VIEW SWITCHER: HUB vs INTERACTIVE KNOWLEDGE GRAPH vs MEETING DIFF */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '18px' }}>
        <div style={{ display: 'flex', gap: '6px', background: 'var(--color-surface-subtle)', padding: '4px', borderRadius: '10px', border: '1px solid var(--color-soft-linen)' }}>
          {[
            { id: 'hub', label: '🧠 Memory & Decision Hub' },
            { id: 'graph', label: `🕸️ Knowledge Graph (${knowledgeGraph?.stats?.total_nodes ?? 0})` },
            { id: 'diff', label: '⚖️ Compare 2 Meetings (Diff)' },
          ].map((v) => (
            <button
              key={v.id}
              onClick={() => setSubView(v.id as any)}
              style={{
                padding: '7px 14px', borderRadius: '7px', fontSize: '13px', fontWeight: 700,
                background: subView === v.id ? '#2563eb' : 'transparent',
                color: subView === v.id ? '#ffffff' : 'var(--color-ink-black)',
              }}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* KNOWLEDGE GRAPH VIEW (v4.0) */}
      {subView === 'graph' && (
        <KnowledgeGraph graph={knowledgeGraph} onRefresh={onRefresh} />
      )}

      {/* SIDE-BY-SIDE MEETING DIFF VIEW (v4.0) */}
      {subView === 'diff' && (
        <div className="fade-up">
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '18px', background: 'var(--color-surface-subtle)', padding: '14px', borderRadius: '12px', border: '1px solid var(--color-soft-linen)' }}>
            <select value={compareA} onChange={(e) => { setCompareA(e.target.value); setDiffResult(null); }} style={{ flex: 1, minWidth: '220px', padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '13px', fontWeight: 600 }}>
              {meetings.map((m) => <option key={m.id} value={m.id}>Baseline (A): {m.title} ({m.date})</option>)}
            </select>
            <span style={{ fontWeight: 800, color: '#2563eb' }}>VS</span>
            <select value={compareB} onChange={(e) => { setCompareB(e.target.value); setDiffResult(null); }} style={{ flex: 1, minWidth: '220px', padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '13px', fontWeight: 600 }}>
              {meetings.map((m) => <option key={m.id} value={m.id}>Target (B): {m.title} ({m.date})</option>)}
            </select>
            <button onClick={handleRunCompare} disabled={diffLoading} className="btn-primary-dark">
              {diffLoading ? 'Comparing...' : '⚖️ Compare'}
            </button>
          </div>

          {diffResult && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
                <div style={{ background: 'var(--color-surface-subtle)', padding: '14px', borderRadius: '10px', border: '1px solid var(--color-soft-linen)', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: 'var(--color-stone)', fontWeight: 700 }}>Health Score Delta</div>
                  <div style={{ fontSize: '24px', fontWeight: 900, color: diffResult.diff.health_delta >= 0 ? '#059669' : '#dc2626' }}>
                    {diffResult.diff.health_delta >= 0 ? `+${diffResult.diff.health_delta}%` : `${diffResult.diff.health_delta}%`}
                  </div>
                </div>
                <div style={{ background: 'var(--color-surface-subtle)', padding: '14px', borderRadius: '10px', border: '1px solid var(--color-soft-linen)', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: 'var(--color-stone)', fontWeight: 700 }}>Semantic Overlap</div>
                  <div style={{ fontSize: '24px', fontWeight: 900, color: '#2563eb' }}>{diffResult.diff.similarity_percent}%</div>
                </div>
                <div style={{ background: 'var(--color-surface-subtle)', padding: '14px', borderRadius: '10px', border: '1px solid var(--color-soft-linen)', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: 'var(--color-stone)', fontWeight: 700 }}>Risks Resolved</div>
                  <div style={{ fontSize: '24px', fontWeight: 900, color: '#059669' }}>{diffResult.diff.resolved_risks.length}</div>
                </div>
                <div style={{ background: 'var(--color-surface-subtle)', padding: '14px', borderRadius: '10px', border: '1px solid var(--color-soft-linen)', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: 'var(--color-stone)', fontWeight: 700 }}>Persistent / New Risks</div>
                  <div style={{ fontSize: '24px', fontWeight: 900, color: '#d97706' }}>{diffResult.diff.persistent_risks.length} / {diffResult.diff.new_risks.length}</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                {[diffResult.meeting_a, diffResult.meeting_b].map((m, idx) => (
                  <div key={m.id} style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '12px', padding: '16px' }}>
                    <div style={{ fontSize: '11px', fontWeight: 800, color: idx === 0 ? '#64748b' : '#2563eb', textTransform: 'uppercase' }}>
                      {idx === 0 ? 'Baseline Meeting (A)' : 'Comparison Meeting (B)'} • {m.date}
                    </div>
                    <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--color-ink-black)', margin: '4px 0 8px 0' }}>{m.title}</div>
                    <div style={{ fontSize: '12px', color: 'var(--color-stone)', marginBottom: '10px' }}>
                      Health: <strong>{m.health_score}%</strong> • Tone: <strong>{m.sentiment}</strong> • Tasks: <strong>{m.tasks_count}</strong> • ROI: <strong>{m.roi_score}%</strong>
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#2563eb', marginBottom: '4px' }}>Decisions ({m.decisions.length})</div>
                    <ul style={{ paddingLeft: '16px', fontSize: '12.5px', color: 'var(--color-ink-black)', marginBottom: '10px' }}>
                      {(m.decisions.length ? m.decisions : ['None']).map((d, i) => <li key={i}>{d}</li>)}
                    </ul>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#dc2626', marginBottom: '4px' }}>Risks ({m.risks.length})</div>
                    <ul style={{ paddingLeft: '16px', fontSize: '12.5px', color: 'var(--color-ink-black)' }}>
                      {(m.risks.length ? m.risks : ['None']).map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subView === 'hub' && (<>
      {/* 2. REAL SEMANTIC MEMORY RECALL & KNOWLEDGE REUSE */}
      {memoryMatches.length > 0 && (
        <div style={{ background: 'rgba(2, 132, 199, 0.08)', border: '1px solid rgba(56, 189, 248, 0.45)', borderRadius: '14px', padding: '18px 22px', marginBottom: '22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
            <h4 style={{ fontSize: '14px', fontWeight: 800, color: '#0284c7', margin: 0, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              ⚡ Live Cross-Meeting Semantic Recall & Decision Reuse
            </h4>
            <span style={{ fontSize: '11px', background: 'rgba(2,132,199,0.14)', color: '#0284c7', padding: '3px 10px', borderRadius: '100px', fontWeight: 700 }}>
              Token Similarity Engine
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(memoryMatches.length, 2)}, 1fr)`, gap: '14px' }}>
            {memoryMatches.slice(0, 2).map((mm) => (
              <div key={mm.meeting_id} style={{ background: 'var(--color-paper-white)', border: '1px solid var(--color-soft-linen)', padding: '14px 16px', borderRadius: '11px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '10px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                    <span style={{ background: '#2563eb', color: '#fff', padding: '2px 8px', borderRadius: '5px', fontSize: '11px', fontWeight: 800 }}>
                      {mm.similarity_percent}% Match
                    </span>
                    <strong style={{ fontSize: '14px', color: 'var(--color-ink-black)' }}>{mm.meeting_title}</strong>
                    <span style={{ fontSize: '11px', color: 'var(--color-stone)' }}>({mm.date})</span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--color-stone)', marginBottom: '6px' }}>
                    Shared topics: <strong>{mm.shared_topics.join(', ')}</strong>
                  </div>
                  {mm.reusable_decision && (
                    <div style={{ fontSize: '12.5px', color: 'var(--color-ink-black)', background: 'var(--color-surface-subtle)', padding: '8px 10px', borderRadius: '7px', border: '1px solid var(--color-soft-linen)' }}>
                      💡 Reusable Decision: <em>&ldquo;{mm.reusable_decision}&rdquo;</em>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <button
                    onClick={() => {
                      const found = meetings.find((m) => m.id === mm.meeting_id);
                      if (found) setSelectedMeeting(found);
                    }}
                    className="btn-outline-linen"
                    style={{ fontSize: '12px', padding: '6px 12px' }}
                  >
                    Inspect Meeting
                  </button>
                  {mm.reusable_decision_id && mm.reusable_decision && (
                    <button
                      onClick={() => handleReuseDecision(mm.reusable_decision_id!, mm.reusable_decision!)}
                      style={{ padding: '6px 12px', borderRadius: '7px', background: '#0284c7', color: '#fff', fontSize: '12px', fontWeight: 700 }}
                    >
                      ✓ Reuse Decision ({mm.reused_count || 0}x)
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. HEADER & DELTA BRIEFING TOGGLE */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 className="heading-md" style={{ fontSize: '22px', margin: 0 }}>Cross-Meeting Memory & Decision Lifecycle</h3>
          <p style={{ fontSize: '13.5px', color: 'var(--color-stone)', margin: '2px 0 0 0' }}>
            {recap?.status_recap_text || 'Organizational memory synced directly from SQLite.'}
          </p>
        </div>

        <button onClick={() => setShowChangesSummary((s) => !s)} className="btn-outline-linen" style={{ borderRadius: '100px' }}>
          📅 {showChangesSummary ? 'Hide Delta Briefing' : 'What Changed Since Last Meeting?'}
        </button>
      </div>

      {/* Real Delta Briefing */}
      {showChangesSummary && deltaBriefing && (
        <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '12px', padding: '14px 18px', marginBottom: '20px' }}>
          <div style={{ fontSize: '12.5px', fontWeight: 800, color: 'var(--color-ink-black)', marginBottom: '10px' }}>
            📌 Delta Briefing: {deltaBriefing.from_meeting} ➔ {deltaBriefing.to_meeting}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
            {(deltaBriefing.items || []).map((item, idx) => (
              <div key={idx} style={{ background: 'var(--color-paper-white)', padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--color-soft-linen)', fontSize: '12.5px', color: 'var(--color-ink-black)', fontWeight: 600 }}>
                {item}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. REAL KPI CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px', marginBottom: '22px' }}>
        <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', padding: '16px 18px', borderRadius: '12px' }}>
          <div style={{ fontSize: '11px', color: 'var(--color-stone)', fontWeight: 700 }}>⚖️ Decision Stability</div>
          <div style={{ fontSize: '26px', fontWeight: 900, color: '#2563eb' }}>{decisionStability}%</div>
          <div style={{ fontSize: '11.5px', color: 'var(--color-stone)' }}>
            {decisions.filter((d) => d.status !== 'Changed').length} stable • {decisions.filter((d) => d.status === 'Changed').length} changed
          </div>
        </div>
        <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', padding: '16px 18px', borderRadius: '12px' }}>
          <div style={{ fontSize: '11px', color: 'var(--color-stone)', fontWeight: 700 }}>📈 Execution Completion</div>
          <div style={{ fontSize: '26px', fontWeight: 900, color: '#059669' }}>{executionRate}%</div>
          <div style={{ fontSize: '11.5px', color: 'var(--color-stone)' }}>
            {recap?.completed_count ?? 0} completed / {recap?.total_previous_tasks ?? 0} total tasks
          </div>
        </div>
        <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', padding: '16px 18px', borderRadius: '12px' }}>
          <div style={{ fontSize: '11px', color: 'var(--color-stone)', fontWeight: 700 }}>⚠️ Recurring Risks</div>
          <div style={{ fontSize: '26px', fontWeight: 900, color: '#dc2626' }}>{repeatedBlockers.length}</div>
          <div style={{ fontSize: '11.5px', color: 'var(--color-stone)' }}>
            {recap?.blocked_count ?? 0} blocked task(s) active
          </div>
        </div>
        <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', padding: '16px 18px', borderRadius: '12px' }}>
          <div style={{ fontSize: '11px', color: 'var(--color-stone)', fontWeight: 700 }}>🔥 Overdue Items</div>
          <div style={{ fontSize: '26px', fontWeight: 900, color: '#d97706' }}>{recap?.overdue_count ?? 0}</div>
          <div style={{ fontSize: '11.5px', color: 'var(--color-stone)' }}>Across {meetings.length} indexed meetings</div>
        </div>
      </div>

      {/* 5. INTERACTIVE DECISION LIFECYCLE + NEXT MEETING AUTO-AGENDA */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: '18px', marginBottom: '22px' }}>
        {/* Decision Lifecycle Tracker */}
        <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '14px', padding: '18px' }}>
          <div style={{ fontSize: '12.5px', fontWeight: 800, color: 'var(--color-ink-black)', textTransform: 'uppercase', marginBottom: '12px' }}>
            ⚖️ Decision Lifecycle Registry ({decisions.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', maxHeight: '290px', overflowY: 'auto' }}>
            {decisions.map((d) => {
              const badge = statusBadgeColor[d.status] || statusBadgeColor.Approved;
              return (
                <div key={d.id} style={{ background: 'var(--color-paper-white)', border: '1px solid var(--color-soft-linen)', borderRadius: '10px', padding: '11px 13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--color-ink-black)' }}>{d.title}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--color-stone)', marginTop: '2px' }}>
                      {d.meeting_title} ({d.created_at}) • Reused {d.reused_count}x • {d.impact}
                    </div>
                  </div>
                  <select
                    value={d.status}
                    onChange={(e) => handleDecisionStatusChange(d.id, e.target.value)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: '7px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      background: badge.bg,
                      color: badge.color,
                      border: '1px solid var(--color-soft-linen)',
                    }}
                  >
                    {['Proposed', 'Approved', 'Implemented', 'Verified', 'Changed'].map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
        </div>

        {/* Auto-Generated Next Meeting Agenda */}
        <div style={{ background: 'rgba(37, 99, 235, 0.06)', border: '1px solid rgba(37, 99, 235, 0.3)', borderRadius: '14px', padding: '18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#2563eb', textTransform: 'uppercase' }}>
                📝 AI Next Sync Agenda
              </div>
              <button onClick={handleCopyAgenda} className="btn-outline-linen" style={{ padding: '4px 10px', fontSize: '11.5px' }}>
                📋 Copy Agenda
              </button>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--color-stone)', marginBottom: '12px' }}>
              Automatically synthesized from blocked deliverables, imminent deadlines, recurring risks & unanswered questions:
            </p>
            <ol style={{ paddingLeft: '18px', fontSize: '13px', color: 'var(--color-ink-black)', lineHeight: 1.65 }}>
              {nextAgenda.map((item, idx) => (
                <li key={idx} style={{ marginBottom: '5px', fontWeight: 500 }}>{item}</li>
              ))}
            </ol>
          </div>
          {recap?.ai_insights && recap.ai_insights.length > 0 && (
            <div style={{ marginTop: '12px', background: 'var(--color-paper-white)', border: '1px solid var(--color-soft-linen)', borderRadius: '9px', padding: '10px 12px', fontSize: '12px', color: 'var(--color-ink-black)' }}>
              <strong>🤖 Chief of Staff Insight:</strong> {recap.ai_insights[0]}
            </div>
          )}
        </div>
      </div>

      {/* 6. RECURRING BLOCKERS & OWNER WORKLOAD */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px', marginBottom: '24px' }}>
        <div style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.28)', borderRadius: '14px', padding: '18px' }}>
          <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#dc2626', textTransform: 'uppercase', marginBottom: '10px' }}>
            ⚠️ Recurring Blockers Mined Across Meetings
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
            {repeatedBlockers.length === 0 ? (
              <div style={{ fontSize: '13px', color: 'var(--color-stone)' }}>Zero recurring blockers detected.</div>
            ) : (
              repeatedBlockers.map((b, idx) => (
                <div key={idx} style={{ background: 'var(--color-paper-white)', border: '1px solid var(--color-soft-linen)', borderRadius: '9px', padding: '10px 13px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--color-ink-black)' }}>{b.topic}</span>
                    <span style={{ fontSize: '11px', fontWeight: 800, color: b.severity === 'High' ? '#dc2626' : '#d97706', background: b.severity === 'High' ? 'rgba(239,68,68,0.14)' : 'rgba(245,158,11,0.15)', padding: '2px 8px', borderRadius: '100px' }}>
                      {b.count}x • {b.severity}
                    </span>
                  </div>
                  {b.timeline && (
                    <div style={{ fontSize: '11.5px', color: 'var(--color-stone)', marginTop: '4px' }}>
                      Timeline: {b.timeline}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div style={{ background: 'rgba(245,158,11,0.07)', border: '1px solid rgba(245,158,11,0.32)', borderRadius: '14px', padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#d97706', textTransform: 'uppercase' }}>
              👤 Owner Workload & Risk Intelligence
            </div>
            {ownerStats.some((o) => o.capacity_percent > 100) && (
              <button onClick={handleRebalance} style={{ padding: '4px 10px', borderRadius: '6px', background: '#dc2626', color: '#fff', fontSize: '11px', fontWeight: 700 }}>
                ⚡ Auto-Rebalance
              </button>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
            {ownerStats.map((o) => (
              <div key={o.owner} style={{ background: 'var(--color-paper-white)', border: '1px solid var(--color-soft-linen)', borderRadius: '9px', padding: '10px 13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--color-ink-black)' }}>
                    {o.owner} ({o.open} open / {o.total} total)
                  </div>
                  <div style={{ fontSize: '11.5px', color: o.capacity_percent > 100 ? '#dc2626' : '#059669', fontWeight: 600 }}>
                    {o.estimated_hours}h / {o.available_hours}h ({o.capacity_percent}%) • {o.overdue > 0 ? `${o.overdue} overdue` : o.status}
                  </div>
                </div>
                <span style={{ fontSize: '11px', fontWeight: 800, padding: '3px 9px', borderRadius: '100px', background: o.capacity_percent > 100 ? 'rgba(239,68,68,0.14)' : 'rgba(16,185,129,0.14)', color: o.capacity_percent > 100 ? '#dc2626' : '#059669' }}>
                  {o.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 7. CLICKABLE MEETING ARCHIVE */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
        <h3 className="heading-md" style={{ fontSize: '19px', margin: 0 }}>
          Indexed Meeting Archive ({meetings.length})
        </h3>
        {meetings.length > 3 && (
          <button onClick={() => setShowAllMeetings((s) => !s)} className="btn-outline-linen" style={{ borderRadius: '100px' }}>
            {showAllMeetings ? '▲ Show Recent 3' : `▼ View All ${meetings.length} Meetings`}
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
        {(showAllMeetings ? meetings : meetings.slice(0, 3)).map((m) => (
          <div
            key={m.id}
            onClick={() => setSelectedMeeting(m)}
            className="task-card-hover"
            style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '6px' }}>
              <div style={{ fontSize: '14.5px', fontWeight: 800, color: 'var(--color-ink-black)' }}>{m.title}</div>
              <span style={{ fontSize: '11px', color: 'var(--color-stone)', whiteSpace: 'nowrap' }}>{m.date}</span>
            </div>
            <div style={{ display: 'flex', gap: '8px', fontSize: '11px', color: 'var(--color-stone)', marginBottom: '8px', fontWeight: 600 }}>
              <span>👥 {m.speakers?.length || 0}</span> • <span>⏱ {m.duration_minutes || 20}m</span> •{' '}
              <span style={{ color: '#059669', fontWeight: 700 }}>Health: {m.health_score ?? 82}%</span>
            </div>
            <p style={{ fontSize: '12.5px', color: 'var(--color-stone)', lineHeight: 1.45, marginBottom: '10px' }}>
              {m.summary.length > 105 ? m.summary.slice(0, 102) + '...' : m.summary}
            </p>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <span style={{ background: 'rgba(37,99,235,0.12)', color: '#2563eb', padding: '2px 7px', borderRadius: '4px', fontSize: '10.5px', fontWeight: 700 }}>
                {m.decisions?.length || 0} Decisions
              </span>
              <span style={{ background: 'rgba(245,158,11,0.14)', color: '#d97706', padding: '2px 7px', borderRadius: '4px', fontSize: '10.5px', fontWeight: 700 }}>
                {m.risks?.length || 0} Risks
              </span>
              <span style={{ marginLeft: 'auto', fontSize: '11px', color: '#2563eb', fontWeight: 700 }}>
                Inspect →
              </span>
            </div>
          </div>
        ))}
      </div>
      </>)}

      {/* MEETING DETAIL MODAL */}
      {selectedMeeting && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3500, padding: '20px' }}>
          <div className="paper-card" style={{ maxWidth: '760px', maxHeight: '86vh', overflowY: 'auto', padding: '26px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '14px', borderBottom: '1px solid var(--color-soft-linen)', paddingBottom: '12px' }}>
              <div>
                <div style={{ fontSize: '11.5px', color: '#2563eb', fontWeight: 700 }}>
                  {selectedMeeting.date} • Health {selectedMeeting.health_score ?? 82}% • Tone: {selectedMeeting.sentiment_label || 'Constructive'}
                </div>
                <h3 className="heading-md" style={{ fontSize: '21px', marginTop: '3px' }}>{selectedMeeting.title}</h3>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <a href={getMeetingMarkdownUrl(selectedMeeting.id)} target="_blank" rel="noreferrer" className="btn-outline-linen" style={{ textDecoration: 'none' }}>
                  ⬇ Export .MD
                </a>
                <button onClick={() => setSelectedMeeting(null)} className="btn-outline-linen">✕</button>
              </div>
            </div>

            <p style={{ fontSize: '14px', color: 'var(--color-ink-black)', lineHeight: 1.55, marginBottom: '16px' }}>
              {selectedMeeting.summary}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
              <div style={{ background: 'var(--color-surface-subtle)', padding: '12px', borderRadius: '10px', border: '1px solid var(--color-soft-linen)' }}>
                <div style={{ fontSize: '12px', fontWeight: 800, color: '#2563eb', marginBottom: '6px' }}>🔵 Decisions</div>
                <ul style={{ paddingLeft: '16px', fontSize: '12.5px', color: 'var(--color-ink-black)', lineHeight: 1.5 }}>
                  {(selectedMeeting.decisions || []).map((d, i) => <li key={i}>{d}</li>)}
                </ul>
              </div>
              <div style={{ background: 'var(--color-surface-subtle)', padding: '12px', borderRadius: '10px', border: '1px solid var(--color-soft-linen)' }}>
                <div style={{ fontSize: '12px', fontWeight: 800, color: '#d97706', marginBottom: '6px' }}>🟡 Risks</div>
                <ul style={{ paddingLeft: '16px', fontSize: '12.5px', color: 'var(--color-ink-black)', lineHeight: 1.5 }}>
                  {(selectedMeeting.risks && selectedMeeting.risks.length > 0 ? selectedMeeting.risks : ['No risks recorded']).map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
            </div>

            <div style={{ background: 'var(--color-surface-subtle)', padding: '14px', borderRadius: '10px', border: '1px solid var(--color-soft-linen)' }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--color-stone)', marginBottom: '8px', textTransform: 'uppercase' }}>
                📜 Verbatim Transcript
              </div>
              <pre style={{ fontSize: '12.5px', color: 'var(--color-ink-black)', whiteSpace: 'pre-wrap', fontFamily: 'ui-monospace, monospace', lineHeight: 1.55, maxHeight: '240px', overflowY: 'auto' }}>
                {selectedMeeting.transcript}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
