import React, { useState, useEffect, useRef } from 'react';
import { PipelineResult, EnrichedTask } from '../types';
import { approveTasks, getMeetingMarkdownUrl } from '../services/api';

interface HumanApprovalModalProps {
  meetingId: string;
  meetingTitle?: string;
  pipelineResult: PipelineResult;
  onApproved: (approvedTasks?: EnrichedTask[]) => void;
  onNotify: (type: 'success' | 'info' | 'warning' | 'error', title: string, detail?: string) => void;
}

export const HumanApprovalModal: React.FC<HumanApprovalModalProps> = ({
  meetingId,
  meetingTitle,
  pipelineResult,
  onApproved,
  onNotify,
}) => {
  const [tasks, setTasks] = useState<EnrichedTask[]>(pipelineResult?.tasks || []);
  const [submitting, setSubmitting] = useState(false);
  const [highlightedTaskIdx, setHighlightedTaskIdx] = useState<number | null>(null);
  const [showDigestPreview, setShowDigestPreview] = useState(false);
  const [showHealthBreakdown, setShowHealthBreakdown] = useState(false);
  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Keep tasks synced when a new meeting is processed
  useEffect(() => {
    setTasks(pipelineResult?.tasks || []);
    setHighlightedTaskIdx(null);
  }, [meetingId, pipelineResult]);

  const handleTaskChange = (index: number, field: keyof EnrichedTask, value: any) => {
    setTasks((prev) => prev.map((t, i) => (i === index ? { ...t, [field]: value } : t)));
  };

  const handleReject = (index: number) => {
    const removed = tasks[index];
    setTasks((prev) => prev.filter((_, i) => i !== index));
    onNotify('info', 'Task Rejected', `Removed "${removed.task.slice(0, 48)}" from approval queue.`);
  };

  const handleApproveAll = async () => {
    if (tasks.length === 0) {
      onNotify('warning', 'No Tasks Selected', 'Add at least one action item before committing to the Execution Board.');
      return;
    }
    setSubmitting(true);
    try {
      await approveTasks(meetingId, tasks);
      onNotify('success', 'Committed to Execution Board', `${tasks.length} verified task(s) saved to SQLite & reminders scheduled.`);
      onApproved(tasks);
    } catch (err: any) {
      onNotify('warning', 'Committed Locally', 'Backend unreachable — tasks added to active session board.');
      onApproved(tasks);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddTask = () => {
    const newTask: EnrichedTask = {
      id: `t-manual-${Date.now()}`,
      task: 'New Follow-Up Action Item',
      owner: (pipelineResult?.speakers && pipelineResult.speakers[0]) || 'Unassigned',
      assigned_by: 'Human Approver',
      deadline: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
      priority: 'Medium',
      estimated_hours: 4,
      confidence: 1.0,
      confidence_level: 'Human Verified',
      ai_reason: 'Manually added during human-in-the-loop verification.',
      status: 'Pending Approval',
      item_type: 'Action Item',
      context: 'Manually added by reviewer',
    };
    setTasks((prev) => [...prev, newTask]);
  };

  const copyDigest = async () => {
    const digest =
      pipelineResult?.followup_digest ||
      `${meetingTitle || 'Meeting Brief'}\n\nSummary: ${pipelineResult.summary}\n\nAction Items:\n` +
        tasks.map((t) => `- [${t.priority}] ${t.task} (@${t.owner}, due ${t.deadline})`).join('\n');
    try {
      await navigator.clipboard.writeText(digest);
      onNotify('success', 'Copied to Clipboard', 'Ready to paste directly into Slack, Teams, or Email.');
    } catch {
      onNotify('error', 'Clipboard Blocked', 'Open Digest Preview to copy manually.');
      setShowDigestPreview(true);
    }
  };

  const decisions = pipelineResult?.decisions || [];
  const risks = pipelineResult?.risks || [];
  const completedWork = pipelineResult?.completed_work || [];
  const questions = pipelineResult?.questions || [];
  const speakerStats = pipelineResult?.speaker_stats || [];
  const healthScore = pipelineResult?.health_score ?? 84;
  const healthBreakdown = pipelineResult?.health_breakdown || [];
  const sentimentLabel = pipelineResult?.sentiment_label || 'Constructive';
  const followupAgenda = pipelineResult?.followup_agenda || [];
  const transcriptLines = (pipelineResult?.transcript || '').split('\n').filter((l) => l.trim().length > 0);

  const findMatchingLineIndex = (task: EnrichedTask): number => {
    const probe = (task.context || task.task || '').toLowerCase().slice(0, 28);
    if (!probe) return -1;
    return transcriptLines.findIndex(
      (line) =>
        line.toLowerCase().includes(probe) ||
        line.toLowerCase().includes(task.task.toLowerCase().slice(0, 20))
    );
  };

  const handleSelectTaskCard = (idx: number) => {
    setHighlightedTaskIdx(idx);
    const lineIdx = findMatchingLineIndex(tasks[idx]);
    if (lineIdx >= 0 && lineRefs.current[lineIdx]) {
      lineRefs.current[lineIdx]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const sentimentColor =
    sentimentLabel === 'Aligned'
      ? '#34d399'
      : sentimentLabel === 'At Risk'
      ? '#f87171'
      : sentimentLabel === 'Urgent'
      ? '#fbbf24'
      : '#38bdf8';

  const ownerNames = Array.from(new Set(tasks.map((t) => t.owner).filter(Boolean)));

  return (
    <div className="paper-card fade-up" style={{ maxWidth: '1320px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '22px', borderBottom: '1px solid var(--color-soft-linen)', paddingBottom: '16px' }}>
        <div>
          <div className="announcement-pill" style={{ marginBottom: '8px' }}>
            <span className="tag">Stage 2</span> Human-in-the-Loop Verification Portal
          </div>
          <h2 className="heading-md" style={{ fontSize: '25px' }}>
            {meetingTitle || 'Meeting Intelligence Breakdown & Verification'}
          </h2>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <span
            className="badge-pill"
            style={{
              background: 'rgba(16, 185, 129, 0.14)',
              color: '#059669',
              borderColor: 'rgba(16, 185, 129, 0.35)',
              fontWeight: 700,
            }}
          >
            ✓ {pipelineResult?.validation_status || 'VALID'} ({Math.round((pipelineResult?.overall_confidence || 0.94) * 100)}% Confidence)
          </span>
          <button onClick={copyDigest} className="btn-outline-linen no-print">
            📋 Copy Slack / Email Digest
          </button>
          <button onClick={() => window.print()} className="btn-outline-linen no-print">
            🖨️ Save PDF
          </button>
          {meetingId && !meetingId.startsWith('m-sample') && (
            <a
              href={getMeetingMarkdownUrl(meetingId)}
              target="_blank"
              rel="noreferrer"
              className="btn-outline-linen no-print"
              style={{ textDecoration: 'none' }}
            >
              ⬇ Export .MD
            </a>
          )}
        </div>
      </div>

      {/* Dynamic Executive Meeting Health Score Card */}
      <div
        style={{
          background: 'linear-gradient(135deg, #064e3b 0%, #0f172a 100%)',
          borderRadius: '16px',
          padding: '22px 26px',
          color: '#ffffff',
          marginBottom: '22px',
          boxShadow: '0 6px 20px rgba(6, 78, 59, 0.25)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '16px' }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#a7f3d0', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
              Dynamic Explainable Meeting Health Score
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '30px', fontWeight: 900 }}>{healthScore}%</span>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  padding: '3px 10px',
                  borderRadius: '100px',
                  background: 'rgba(255,255,255,0.12)',
                  color: sentimentColor,
                  border: `1px solid ${sentimentColor}`,
                }}
              >
                Tone: {sentimentLabel}
              </span>
              {pipelineResult?.estimated_duration_minutes && (
                <span style={{ fontSize: '12px', color: '#cbd5e1' }}>
                  ⏱ ~{pipelineResult.estimated_duration_minutes} min • 👥 {pipelineResult.speakers?.length || 0} speakers
                </span>
              )}
              {typeof pipelineResult?.roi_score === 'number' && (
                <span style={{ fontSize: '11.5px', fontWeight: 700, padding: '3px 10px', borderRadius: '100px', background: 'rgba(16,185,129,0.2)', color: '#6ee7b7', border: '1px solid rgba(52,211,153,0.45)' }}>
                  💰 ROI {pipelineResult.roi_score}% • {pipelineResult.chbae_verdict} ({pipelineResult.currency || '$'}{pipelineResult.estimated_cost ?? 0})
                </span>
              )}
              {(pipelineResult?.pii_redacted_count || 0) > 0 && (
                <span style={{ fontSize: '11.5px', fontWeight: 700, padding: '3px 10px', borderRadius: '100px', background: 'rgba(245,158,11,0.22)', color: '#fde68a', border: '1px solid rgba(251,191,36,0.5)' }}>
                  🛡️ {pipelineResult.pii_redacted_count} PII Masked
                </span>
              )}
              {pipelineResult?.engine_used && (
                <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                  ⚡ {pipelineResult.engine_used}
                </span>
              )}
              {healthBreakdown.length > 0 && (
                <button
                  onClick={() => setShowHealthBreakdown((prev) => !prev)}
                  style={{
                    background: 'rgba(56, 189, 248, 0.2)',
                    color: '#7dd3fc',
                    border: '1px solid rgba(56, 189, 248, 0.5)',
                    borderRadius: '100px',
                    padding: '3px 11px',
                    fontSize: '11px',
                    fontWeight: 700,
                  }}
                >
                  {showHealthBreakdown ? 'Hide Score Factors ▲' : `Why ${healthScore}%? ▼`}
                </button>
              )}
            </div>
          </div>

          <div style={{ width: '220px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#a7f3d0', fontWeight: 600, marginBottom: '6px' }}>
              <span>Readiness Index</span>
              <span>{healthScore}%</span>
            </div>
            <div style={{ width: '100%', height: '9px', background: 'rgba(255,255,255,0.2)', borderRadius: '100px', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${healthScore}%`,
                  height: '100%',
                  background: healthScore >= 80 ? '#34d399' : healthScore >= 65 ? '#fbbf24' : '#f87171',
                  borderRadius: '100px',
                }}
              />
            </div>
          </div>
        </div>

        {/* Explainable Health Factors */}
        {showHealthBreakdown && healthBreakdown.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px', marginBottom: '16px' }}>
            {healthBreakdown.map((hb, idx) => (
              <div
                key={idx}
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  border: `1px solid ${hb.status === 'positive' ? 'rgba(52,211,153,0.4)' : hb.status === 'negative' ? 'rgba(248,113,113,0.4)' : 'rgba(255,255,255,0.15)'}`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700 }}>
                  <span>{hb.label}</span>
                  <span style={{ color: hb.impact >= 0 ? '#34d399' : '#f87171' }}>
                    {hb.impact >= 0 ? `+${hb.impact}` : hb.impact}
                  </span>
                </div>
                <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '3px' }}>{hb.detail}</div>
              </div>
            ))}
          </div>
        )}

        {/* Executive KPI Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '10px', background: 'rgba(0,0,0,0.22)', padding: '12px 16px', borderRadius: '12px' }}>
          {[
            { label: 'Action Items', value: tasks.length },
            { label: 'Decisions', value: decisions.length },
            { label: 'Risks', value: risks.length },
            { label: 'Completed', value: completedWork.length },
            { label: 'Open Questions', value: questions.length },
            { label: 'Total Effort', value: `${tasks.reduce((acc, t) => acc + (t.estimated_hours || 4), 0)}h` },
          ].map((kpi) => (
            <div key={kpi.label}>
              <div style={{ fontSize: '11px', color: '#a7f3d0', fontWeight: 600 }}>{kpi.label}</div>
              <div style={{ fontSize: '20px', fontWeight: 800 }}>{kpi.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Dynamic AI Chief of Staff Brief (100% grounded in real pipelineResult!) */}
      <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '14px', padding: '20px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
          <h4 style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-ink-black)', textTransform: 'uppercase', letterSpacing: '0.6px', margin: 0 }}>
            🧠 AI Chief of Staff Executive Brief
          </h4>
          <button onClick={() => setShowDigestPreview((p) => !p)} className="btn-outline-linen" style={{ padding: '4px 10px', fontSize: '12px' }}>
            {showDigestPreview ? 'Hide Digest & Next Agenda' : '✉ Preview Slack Digest & Follow-Up Agenda'}
          </button>
        </div>

        <p style={{ fontSize: '14px', color: 'var(--color-ink-black)', lineHeight: 1.55, marginBottom: '14px', fontWeight: 500 }}>
          {pipelineResult.summary}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', fontSize: '13px' }}>
          <div style={{ background: 'var(--color-paper-white)', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--color-soft-linen)' }}>
            <span style={{ fontWeight: 800, color: '#059669' }}>🚀 Progress & Completed Milestones ({completedWork.length})</span>
            <p style={{ margin: '5px 0 0 0', color: 'var(--color-stone)', lineHeight: 1.5 }}>
              {completedWork.length > 0 ? completedWork.join(' • ') : 'No completed milestones explicitly stated in this meeting.'}
            </p>
          </div>
          <div style={{ background: 'var(--color-paper-white)', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--color-soft-linen)' }}>
            <span style={{ fontWeight: 800, color: '#dc2626' }}>⚠️ Strategic Risks Flagged ({risks.length})</span>
            <p style={{ margin: '5px 0 0 0', color: 'var(--color-stone)', lineHeight: 1.5 }}>
              {risks.length > 0 ? risks.join(' • ') : 'Zero technical or schedule risks flagged during this session.'}
            </p>
          </div>
          <div style={{ background: 'var(--color-paper-white)', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--color-soft-linen)' }}>
            <span style={{ fontWeight: 800, color: '#2563eb' }}>⚖️ Key Decisions Logged ({decisions.length})</span>
            <p style={{ margin: '5px 0 0 0', color: 'var(--color-stone)', lineHeight: 1.5 }}>
              {decisions.length > 0 ? decisions.join(' • ') : 'No formal policy or architecture decisions recorded.'}
            </p>
          </div>
          <div style={{ background: 'var(--color-paper-white)', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--color-soft-linen)' }}>
            <span style={{ fontWeight: 800, color: '#7c3aed' }}>🎯 Action Plan & Ownership</span>
            <p style={{ margin: '5px 0 0 0', color: 'var(--color-stone)', lineHeight: 1.5 }}>
              {tasks.length} extracted item(s) across {ownerNames.length > 0 ? ownerNames.join(', ') : 'the team'} ({tasks.filter((t) => t.priority === 'High').length} High Priority).
            </p>
          </div>
        </div>

        {/* Optional Follow-Up Digest & Auto-Generated Agenda Drawer */}
        {showDigestPreview && (
          <div style={{ marginTop: '14px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div style={{ background: '#0f172a', color: '#e2e8f0', padding: '14px', borderRadius: '10px', fontSize: '12px', fontFamily: 'ui-monospace, monospace', whiteSpace: 'pre-wrap', maxHeight: '210px', overflowY: 'auto' }}>
              {pipelineResult.followup_digest || pipelineResult.summary}
            </div>
            <div style={{ background: 'var(--color-paper-white)', border: '1px solid var(--color-soft-linen)', padding: '14px', borderRadius: '10px' }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#2563eb', marginBottom: '8px', textTransform: 'uppercase' }}>
                📅 Auto-Generated Next Sync Agenda
              </div>
              <ol style={{ paddingLeft: '18px', fontSize: '13px', color: 'var(--color-ink-black)', lineHeight: 1.6 }}>
                {(followupAgenda.length > 0 ? followupAgenda : ['Review open action items and unblock critical risks']).map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </div>

      {/* NEW: Speaker Participation & Talk-Time Analytics Bar */}
      {speakerStats.length > 0 && (
        <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '14px', padding: '16px 20px', marginBottom: '22px' }}>
          <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--color-stone)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '12px' }}>
            🗣️ Speaker Talk-Time & Participation Equity
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(speakerStats.length, 4)}, 1fr)`, gap: '12px' }}>
            {speakerStats.map((st) => (
              <div key={st.speaker} style={{ background: 'var(--color-paper-white)', border: '1px solid var(--color-soft-linen)', borderRadius: '10px', padding: '10px 12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 700, color: 'var(--color-ink-black)', marginBottom: '5px' }}>
                  <span>{st.speaker}</span>
                  <span style={{ color: '#2563eb' }}>{st.share_percent}%</span>
                </div>
                <div style={{ width: '100%', height: '6px', background: 'var(--color-soft-linen)', borderRadius: '100px', overflow: 'hidden', marginBottom: '6px' }}>
                  <div style={{ width: `${Math.min(st.share_percent, 100)}%`, height: '100%', background: 'linear-gradient(90deg, #2563eb, #38bdf8)', borderRadius: '100px' }} />
                </div>
                <div style={{ fontSize: '11px', color: 'var(--color-stone)', display: 'flex', justifyContent: 'space-between' }}>
                  <span>{st.utterances} turns • {st.word_count}w</span>
                  <span>{st.commitments} tasks • {st.questions_asked} Q</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Split-Screen Verification Portal: Source Transcript (Left) vs Editable Tasks (Right) */}
      <div style={{ display: 'grid', gridTemplateColumns: '42% 58%', gap: '20px', marginBottom: '24px' }}>
        {/* Left: Interactive Source Transcript */}
        <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '14px', padding: '18px', maxHeight: '580px', overflowY: 'auto' }}>
          <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--color-ink-black)', marginBottom: '12px', textTransform: 'uppercase', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>📜 Source Transcript ({transcriptLines.length} lines)</span>
            <span style={{ fontSize: '11px', color: '#059669', background: 'rgba(16,185,129,0.14)', padding: '2px 8px', borderRadius: '100px' }}>
              Click task to trace
            </span>
          </div>

          {transcriptLines.map((line, idx) => {
            const matchedIdx = tasks.findIndex(
              (t) =>
                line.toLowerCase().includes(t.task.toLowerCase().slice(0, 18)) ||
                (t.context && line.toLowerCase().includes(t.context.toLowerCase().slice(0, 24)))
            );
            const matchedTask = matchedIdx >= 0 ? tasks[matchedIdx] : null;
            const isHighlighted = highlightedTaskIdx !== null && matchedIdx === highlightedTaskIdx;
            const isDecisionLine = decisions.some((d) => line.toLowerCase().includes(d.toLowerCase().slice(0, 18)));
            const isRiskLine = risks.some((r) => line.toLowerCase().includes(r.toLowerCase().slice(0, 18)));

            return (
              <div
                key={idx}
                ref={(el) => { lineRefs.current[idx] = el; }}
                onClick={() => matchedIdx >= 0 && setHighlightedTaskIdx(matchedIdx)}
                style={{
                  marginBottom: '8px',
                  padding: '10px 12px',
                  borderRadius: '9px',
                  cursor: matchedIdx >= 0 ? 'pointer' : 'default',
                  background: isHighlighted
                    ? 'rgba(37, 99, 235, 0.14)'
                    : matchedTask
                    ? 'rgba(16, 185, 129, 0.08)'
                    : isDecisionLine
                    ? 'rgba(37, 99, 235, 0.07)'
                    : isRiskLine
                    ? 'rgba(245, 158, 11, 0.1)'
                    : 'var(--color-paper-white)',
                  border: `1px solid ${
                    isHighlighted
                      ? '#2563eb'
                      : matchedTask
                      ? 'rgba(16, 185, 129, 0.4)'
                      : isDecisionLine
                      ? 'rgba(37, 99, 235, 0.3)'
                      : isRiskLine
                      ? 'rgba(245, 158, 11, 0.4)'
                      : 'var(--color-soft-linen)'
                  }`,
                  fontSize: '13px',
                  lineHeight: 1.5,
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ color: 'var(--color-ink-black)' }}>{line}</div>
                {matchedTask && (
                  <div style={{ marginTop: '5px', fontSize: '11px', color: '#059669', fontWeight: 700 }}>
                    🎯 Action → {matchedTask.task.slice(0, 44)} ({matchedTask.owner})
                  </div>
                )}
                {isDecisionLine && (
                  <div style={{ marginTop: '4px', fontSize: '11px', color: '#2563eb', fontWeight: 700 }}>
                    🔵 Key Decision
                  </div>
                )}
                {isRiskLine && (
                  <div style={{ marginTop: '4px', fontSize: '11px', color: '#d97706', fontWeight: 700 }}>
                    🟡 Risk Flagged
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right: Editable Action Items */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--color-ink-black)', margin: 0 }}>
              Extracted Action Items ({tasks.length})
            </h3>
            <button onClick={handleAddTask} className="btn-outline-linen" style={{ color: '#2563eb', borderColor: 'rgba(37,99,235,0.4)' }}>
              + Add Custom Task
            </button>
          </div>

          {tasks.length === 0 ? (
            <div style={{ padding: '32px', textAlign: 'center', background: 'var(--color-surface-subtle)', borderRadius: '12px', border: '1px dashed var(--color-border-strong)', color: 'var(--color-stone)', fontSize: '14px' }}>
              No tasks remaining in queue. Click <strong>+ Add Custom Task</strong> to create one.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '535px', overflowY: 'auto', paddingRight: '4px' }}>
              {tasks.map((task, idx) => {
                const isSelected = highlightedTaskIdx === idx;
                return (
                  <div
                    key={task.id || idx}
                    onClick={() => handleSelectTaskCard(idx)}
                    style={{
                      background: 'var(--color-paper-white)',
                      border: isSelected ? '2px solid #2563eb' : '1px solid var(--color-soft-linen)',
                      borderRadius: '12px',
                      padding: '16px',
                      boxShadow: 'var(--shadow-subtle)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', marginBottom: '8px' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px', flexWrap: 'wrap' }}>
                          <span style={{ background: 'rgba(16,185,129,0.14)', color: '#059669', padding: '2px 8px', borderRadius: '100px', fontSize: '11px', fontWeight: 700 }}>
                            🟢 {task.item_type || 'Action Item'}
                          </span>
                          {task.assigned_by && task.assigned_by !== 'Meeting' && (
                            <span style={{ fontSize: '11px', color: 'var(--color-stone)', background: 'var(--color-surface-subtle)', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>
                              By: {task.assigned_by}
                            </span>
                          )}
                          {task.condition && (
                            <span style={{ fontSize: '11px', color: '#d97706', background: 'rgba(245,158,11,0.14)', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>
                              ⚡ {task.condition}
                            </span>
                          )}
                          {task.subtasks && task.subtasks.length > 0 && (
                            <span style={{ fontSize: '11px', color: '#2563eb', background: 'rgba(37,99,235,0.1)', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>
                              ✓ {task.subtasks.length} subtasks
                            </span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={task.task}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleTaskChange(idx, 'task', e.target.value)}
                          style={{
                            width: '100%',
                            background: 'transparent',
                            border: 'none',
                            borderBottom: '1px solid var(--color-border-strong)',
                            color: 'var(--color-ink-black)',
                            fontWeight: 700,
                            fontSize: '15px',
                            paddingBottom: '4px',
                          }}
                        />
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 800,
                            color: task.confidence >= 0.88 ? '#059669' : '#d97706',
                            background: task.confidence >= 0.88 ? 'rgba(16,185,129,0.14)' : 'rgba(245,158,11,0.15)',
                            padding: '3px 8px',
                            borderRadius: '6px',
                          }}
                        >
                          {Math.round((task.confidence || 0.92) * 100)}%
                        </span>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleReject(idx); }}
                          style={{
                            border: '1px solid rgba(239,68,68,0.4)',
                            background: 'rgba(239,68,68,0.1)',
                            color: '#ef4444',
                            borderRadius: '6px',
                            padding: '3px 9px',
                            fontSize: '11px',
                            fontWeight: 700,
                          }}
                        >
                          ✕ Reject
                        </button>
                      </div>
                    </div>

                    {/* Explainable AI Trace */}
                    <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '8px', padding: '7px 10px', marginBottom: '10px', fontSize: '11.5px', color: 'var(--color-stone)' }}>
                      <strong style={{ color: '#2563eb' }}>🧠 AI Reasoning: </strong>
                      {task.ai_reason || `Extracted from "${task.context || task.task}"`}
                      {task.cross_meeting_note && (
                        <div style={{ marginTop: '3px', color: '#7c3aed', fontWeight: 600 }}>
                          🌐 Memory: {task.cross_meeting_note}
                        </div>
                      )}
                    </div>

                    {/* Editable Fields */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 78px', gap: '8px' }} onClick={(e) => e.stopPropagation()}>
                      <div>
                        <label style={{ display: 'block', fontSize: '10px', color: 'var(--color-stone)', fontWeight: 700, marginBottom: '3px' }}>Owner</label>
                        <input
                          type="text"
                          value={task.owner}
                          onChange={(e) => handleTaskChange(idx, 'owner', e.target.value)}
                          style={{ width: '100%', padding: '6px 8px', background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '6px', color: 'var(--color-ink-black)', fontSize: '12.5px', fontWeight: 600 }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '10px', color: 'var(--color-stone)', fontWeight: 700, marginBottom: '3px' }}>Deadline</label>
                        <input
                          type="date"
                          value={task.deadline}
                          onChange={(e) => handleTaskChange(idx, 'deadline', e.target.value)}
                          style={{ width: '100%', padding: '6px 8px', background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '6px', color: 'var(--color-ink-black)', fontSize: '12.5px', fontWeight: 600 }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '10px', color: 'var(--color-stone)', fontWeight: 700, marginBottom: '3px' }}>Priority</label>
                        <select
                          value={task.priority}
                          onChange={(e) => handleTaskChange(idx, 'priority', e.target.value as any)}
                          style={{
                            width: '100%',
                            padding: '6px 8px',
                            borderRadius: '6px',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            background: 'var(--color-surface-subtle)',
                            color: task.priority === 'High' ? '#dc2626' : task.priority === 'Medium' ? '#d97706' : '#2563eb',
                            border: '1px solid var(--color-soft-linen)',
                          }}
                        >
                          <option value="High">🔥 High</option>
                          <option value="Medium">⚡ Medium</option>
                          <option value="Low">🔹 Low</option>
                        </select>
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '10px', color: 'var(--color-stone)', fontWeight: 700, marginBottom: '3px' }}>Est. Hrs</label>
                        <input
                          type="number"
                          min={1}
                          max={40}
                          value={task.estimated_hours ?? 4}
                          onChange={(e) => handleTaskChange(idx, 'estimated_hours', Number(e.target.value) || 4)}
                          style={{ width: '100%', padding: '6px 8px', background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '6px', color: 'var(--color-ink-black)', fontSize: '12.5px', fontWeight: 600 }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Commit Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', paddingTop: '16px', borderTop: '1px solid var(--color-soft-linen)' }}>
        <div style={{ fontSize: '13px', color: 'var(--color-stone)' }}>
          🛡️ <strong>Human Verification Gate:</strong> Approving persists verified tasks to SQLite, logs audit history, and schedules automated reminders.
        </div>
        <button
          onClick={handleApproveAll}
          disabled={submitting || tasks.length === 0}
          style={{
            padding: '13px 28px',
            borderRadius: '10px',
            fontSize: '15px',
            fontWeight: 800,
            background: '#059669',
            color: '#ffffff',
            boxShadow: '0 4px 16px rgba(5, 150, 105, 0.35)',
          }}
        >
          {submitting ? 'Committing to SQLite...' : `✓ Verify & Commit ${tasks.length} Action Items to Execution Board →`}
        </button>
      </div>
    </div>
  );
};
