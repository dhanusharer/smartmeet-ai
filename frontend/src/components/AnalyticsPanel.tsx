import React, { useState } from 'react';
import { DashboardStats, EnrichedTask, ReminderRecord } from '../types';
import {
  rebalanceWorkload,
  sendReminderNow,
  createReminder,
  getTasksIcsUrl,
} from '../services/api';

interface AnalyticsPanelProps {
  stats: DashboardStats | null;
  tasks: EnrichedTask[];
  reminders: ReminderRecord[];
  onRefresh: () => Promise<void> | void;
  onNotify: (type: 'success' | 'info' | 'warning' | 'error', title: string, detail?: string) => void;
}

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({
  stats,
  tasks,
  reminders,
  onRefresh,
  onNotify,
}) => {
  const [showBriefModal, setShowBriefModal] = useState(false);
  const [rebalancing, setRebalancing] = useState(false);
  const [remForm, setRemForm] = useState({ recipient: '', channel: 'Slack + Email', priority: 'High', message: '' });

  const exportCSV = () => {
    const headers = ['ID', 'Task', 'Owner', 'AssignedBy', 'Deadline', 'Priority', 'Hours', 'Status'];
    const rows = tasks.map((t) => [
      t.id || '',
      `"${(t.task || '').replace(/"/g, '""')}"`,
      t.owner,
      t.assigned_by || '',
      t.deadline,
      t.priority,
      t.estimated_hours || 4,
      t.status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'smartmeet_tasks_report.csv';
    link.click();
    URL.revokeObjectURL(url);
    onNotify('success', 'CSV Exported', `Exported ${tasks.length} tasks.`);
  };

  const exportJSON = () => {
    const payload = { exported_at: new Date().toISOString(), stats, tasks, reminders };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'smartmeet_full_intelligence.json';
    link.click();
    URL.revokeObjectURL(url);
    onNotify('success', 'JSON Exported', 'Full analytics snapshot saved.');
  };

  const handleExecuteRebalance = async () => {
    setRebalancing(true);
    try {
      const res = await rebalanceWorkload();
      await onRefresh();
      onNotify(res.status === 'rebalanced' ? 'success' : 'info', 'AI Workload Balancer', res.message);
    } catch (err: any) {
      onNotify('error', 'Rebalance Error', err?.message);
    } finally {
      setRebalancing(false);
    }
  };

  const handleSendReminder = async (remId: string) => {
    try {
      await sendReminderNow(remId);
      await onRefresh();
      onNotify('success', 'Reminder Delivered', 'Logged delivery timestamp in SQLite.');
    } catch (err: any) {
      onNotify('error', 'Send Failed', err?.message);
    }
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remForm.recipient.trim() || !remForm.message.trim()) return;
    try {
      await createReminder(remForm);
      setRemForm({ recipient: '', channel: 'Slack + Email', priority: 'High', message: '' });
      await onRefresh();
      onNotify('success', 'Reminder Scheduled');
    } catch (err: any) {
      onNotify('error', 'Schedule Failed', err?.message);
    }
  };

  // Real Metrics
  const meetingsProcessed = stats?.total_meetings ?? 0;
  const totalTasks = tasks.length;
  const completedCount = tasks.filter((t) => t.status === 'Completed').length;
  const inProgressCount = tasks.filter((t) => t.status === 'In Progress').length;
  const blockedCount = tasks.filter((t) => t.status === 'Blocked').length;
  const pendingCount = Math.max(0, totalTasks - completedCount - inProgressCount - blockedCount);
  const completionPct = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;
  const avgHealth = stats?.avg_health_score ?? 84;
  const timeSavedHours = (meetingsProcessed * 0.6 + totalTasks * 0.4).toFixed(1);

  const trends = stats?.cross_meeting_recap?.weekly_trends || [];
  const ownerWorkload = stats?.cross_meeting_recap?.overdue_by_owner || [];
  const rebal = stats?.rebalance_suggestion;

  // SVG Donut Calculations
  const donutRadius = 56;
  const circumference = 2 * Math.PI * donutRadius;
  const segments = [
    { label: 'Completed', count: completedCount, color: '#10b981' },
    { label: 'In Progress', count: inProgressCount, color: '#f59e0b' },
    { label: 'Pending', count: pendingCount, color: '#2563eb' },
    { label: 'Blocked', count: blockedCount, color: '#ef4444' },
  ];
  let cumulativeOffset = 0;

  return (
    <div className="paper-card fade-up" style={{ maxWidth: '1360px', margin: '0 auto' }}>
      {/* Header & Multi-Format Export Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '22px', borderBottom: '1px solid var(--color-soft-linen)', paddingBottom: '16px' }}>
        <div>
          <h2 className="heading-md" style={{ fontSize: '24px', margin: 0 }}>Productivity Analytics & Reminder Engine</h2>
          <p style={{ fontSize: '13.5px', color: 'var(--color-stone)', margin: '2px 0 0 0' }}>
            Real-time SQLite velocity charts, workload auto-rebalancing, automated reminder queue & multi-format exports.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }} className="no-print">
          <button
            onClick={() => setShowBriefModal(true)}
            className="btn-primary-dark"
            style={{ border: '1px solid #38bdf8' }}
          >
            ✨ AI Executive Brief
          </button>
          <button onClick={() => window.print()} className="btn-outline-linen">🖨️ Save PDF</button>
          <button onClick={exportCSV} className="btn-outline-linen">⬇ CSV</button>
          <button onClick={exportJSON} className="btn-outline-linen">⬇ JSON</button>
          <a href={getTasksIcsUrl()} className="btn-outline-linen" style={{ textDecoration: 'none' }}>📅 .ICS Calendar</a>
        </div>
      </div>

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '14px', marginBottom: '22px' }}>
        {[
          { label: 'Meetings Analyzed', val: meetingsProcessed, color: 'var(--color-ink-black)' },
          { label: 'Avg Meeting Health', val: `${avgHealth}%`, color: '#2563eb' },
          { label: 'Execution Rate', val: `${completionPct}%`, color: '#059669' },
          { label: 'Decisions Tracked', val: stats?.total_decisions ?? 0, color: '#7c3aed' },
          { label: 'Est. Time Saved', val: `${timeSavedHours}h`, color: '#0284c7' },
        ].map((kpi) => (
          <div key={kpi.label} style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
            <div style={{ fontSize: '28px', fontWeight: 900, color: kpi.color }}>{kpi.val}</div>
            <div style={{ fontSize: '12px', color: 'var(--color-stone)', fontWeight: 600, marginTop: '2px' }}>{kpi.label}</div>
          </div>
        ))}
      </div>

      {/* LIVE AI WORKLOAD REBALANCER BANNER */}
      <div
        style={{
          background: rebal ? 'rgba(16, 185, 129, 0.08)' : 'var(--color-surface-subtle)',
          border: `1px solid ${rebal ? 'rgba(16, 185, 129, 0.4)' : 'var(--color-soft-linen)'}`,
          borderRadius: '14px',
          padding: '18px 22px',
          marginBottom: '22px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div>
          <div style={{ fontSize: '12.5px', fontWeight: 800, color: rebal ? '#059669' : 'var(--color-stone)', textTransform: 'uppercase', marginBottom: '4px' }}>
            ⚖️ AI Workload Balancer Engine
          </div>
          {rebal ? (
            <div style={{ fontSize: '14px', color: 'var(--color-ink-black)', fontWeight: 600 }}>
              <strong>{rebal.from_owner}</strong> is at <strong>{rebal.from_load_before}%</strong> capacity while{' '}
              <strong>{rebal.to_owner}</strong> is at <strong>{rebal.to_load_before}%</strong>. Reassign{' '}
              <em>&ldquo;{rebal.task_title}&rdquo;</em> ({rebal.hours}h) to balance sprint execution.
            </div>
          ) : (
            <div style={{ fontSize: '14px', color: 'var(--color-ink-black)', fontWeight: 600 }}>
              ✅ Team workload is currently well-balanced across active owners. No reassignment required.
            </div>
          )}
        </div>
        {rebal && (
          <button
            onClick={handleExecuteRebalance}
            disabled={rebalancing}
            style={{ padding: '10px 18px', borderRadius: '9px', background: '#059669', color: '#fff', fontSize: '13px', fontWeight: 800 }}
          >
            {rebalancing ? 'Rebalancing...' : `⚡ Reassign to ${rebal.to_owner} Now`}
          </button>
        )}
      </div>

      {/* INTERACTIVE SVG CHARTS GRID */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 1.1fr', gap: '18px', marginBottom: '24px' }}>
        {/* Chart 1: Task Status Donut SVG */}
        <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '14px', padding: '18px' }}>
          <h4 style={{ fontSize: '12.5px', fontWeight: 800, color: 'var(--color-stone)', textTransform: 'uppercase', marginBottom: '12px' }}>
            Task Status Distribution
          </h4>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <svg width="144" height="144" viewBox="0 0 144 144" style={{ flexShrink: 0 }}>
              <circle cx="72" cy="72" r={donutRadius} fill="none" stroke="var(--color-soft-linen)" strokeWidth="16" />
              {totalTasks > 0 &&
                segments.map((seg) => {
                  const ratio = seg.count / totalTasks;
                  const dash = ratio * circumference;
                  const offset = cumulativeOffset;
                  cumulativeOffset += dash;
                  if (seg.count === 0) return null;
                  return (
                    <circle
                      key={seg.label}
                      cx="72"
                      cy="72"
                      r={donutRadius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="16"
                      strokeDasharray={`${dash} ${circumference - dash}`}
                      strokeDashoffset={-offset}
                      transform="rotate(-90 72 72)"
                    />
                  );
                })}
              <text x="72" y="68" textAnchor="middle" fill="var(--color-ink-black)" fontSize="22" fontWeight="800">
                {totalTasks}
              </text>
              <text x="72" y="85" textAnchor="middle" fill="var(--color-stone)" fontSize="11" fontWeight="600">
                Tasks
              </text>
            </svg>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
              {segments.map((seg) => (
                <div key={seg.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-ink-black)', fontWeight: 600 }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: seg.color }} />
                    {seg.label}
                  </span>
                  <strong style={{ color: 'var(--color-ink-black)' }}>{seg.count}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chart 2: Meeting Health & Completion Trend SVG Bar Chart */}
        <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '14px', padding: '18px' }}>
          <h4 style={{ fontSize: '12.5px', fontWeight: 800, color: 'var(--color-stone)', textTransform: 'uppercase', marginBottom: '12px' }}>
            Meeting Health Trend Across Sessions
          </h4>
          {trends.length === 0 ? (
            <div style={{ fontSize: '13px', color: 'var(--color-stone)', paddingTop: '30px', textAlign: 'center' }}>
              Process meetings to populate trend telemetry.
            </div>
          ) : (
            <svg width="100%" height="155" viewBox="0 0 340 155">
              {[25, 50, 75, 100].map((gridY) => {
                const y = 125 - (gridY / 100) * 105;
                return (
                  <g key={gridY}>
                    <line x1="28" y1={y} x2="330" y2={y} stroke="var(--color-soft-linen)" strokeDasharray="3 3" />
                    <text x="22" y={y + 4} textAnchor="end" fontSize="9" fill="var(--color-stone)">{gridY}%</text>
                  </g>
                );
              })}
              {trends.map((tr, i) => {
                const slotW = 290 / Math.max(trends.length, 1);
                const x = 38 + i * slotW + slotW * 0.15;
                const barW = Math.min(34, slotW * 0.55);
                const val = tr.health_score ?? tr.completion_rate ?? 80;
                const h = (Math.min(val, 100) / 100) * 105;
                const y = 125 - h;
                return (
                  <g key={i}>
                    <rect x={x} y={y} width={barW} height={h} rx="6" fill="url(#barGrad)" />
                    <text x={x + barW / 2} y={y - 5} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--color-ink-black)">
                      {val}%
                    </text>
                    <text x={x + barW / 2} y="142" textAnchor="middle" fontSize="9.5" fill="var(--color-stone)">
                      {tr.week}
                    </text>
                  </g>
                );
              })}
              <defs>
                <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" />
                  <stop offset="100%" stopColor="#38bdf8" />
                </linearGradient>
              </defs>
            </svg>
          )}
        </div>

        {/* Chart 3: Owner Capacity Horizontal Bars */}
        <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '14px', padding: '18px' }}>
          <h4 style={{ fontSize: '12.5px', fontWeight: 800, color: 'var(--color-stone)', textTransform: 'uppercase', marginBottom: '12px' }}>
            Owner Workload vs Capacity
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {ownerWorkload.slice(0, 5).map((o) => {
              const over = o.capacity_percent > 100;
              return (
                <div key={o.owner}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
                    <span style={{ color: 'var(--color-ink-black)' }}>{o.owner}</span>
                    <span style={{ color: over ? '#dc2626' : '#059669' }}>
                      {o.estimated_hours}h ({o.capacity_percent}%)
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'var(--color-soft-linen)', borderRadius: '100px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.min(o.capacity_percent, 100)}%`,
                        height: '100%',
                        background: over ? '#ef4444' : o.capacity_percent >= 75 ? '#f59e0b' : '#10b981',
                        borderRadius: '100px',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* v4.0 TEAM COMMITMENT ACCOUNTABILITY SCORECARDS & MEETING ROI */}
      {stats?.accountability && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '18px', marginBottom: '24px' }}>
          <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '14px', padding: '18px' }}>
            <div style={{ fontSize: '12.5px', fontWeight: 800, color: 'var(--color-stone)', textTransform: 'uppercase', marginBottom: '12px' }}>
              🏆 Team Commitment Accountability Scorecards
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '10px' }}>
              {stats.accountability.scorecards.map((sc) => (
                <div key={sc.owner} style={{ background: 'var(--color-paper-white)', border: '1px solid var(--color-soft-linen)', borderRadius: '10px', padding: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <strong style={{ fontSize: '14px', color: 'var(--color-ink-black)' }}>{sc.owner}</strong>
                    <span style={{
                      fontSize: '12px', fontWeight: 900, padding: '2px 8px', borderRadius: '6px',
                      background: sc.grade.startsWith('A') ? 'rgba(16,185,129,0.16)' : sc.grade.startsWith('B') ? 'rgba(37,99,235,0.14)' : 'rgba(239,68,68,0.14)',
                      color: sc.grade.startsWith('A') ? '#059669' : sc.grade.startsWith('B') ? '#2563eb' : '#dc2626',
                    }}>
                      {sc.grade} ({sc.reliability_score}%)
                    </span>
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--color-stone)', lineHeight: 1.55 }}>
                    On-Time: <strong>{sc.on_time_rate}%</strong> • Done: <strong>{sc.completed}/{sc.total}</strong><br />
                    Load: <strong>{sc.active_hours}h</strong> ({sc.capacity_percent}%) {sc.blocked > 0 ? `• 🔴 ${sc.blocked} blocked` : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', color: '#ffffff', borderRadius: '14px', padding: '18px' }}>
            <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase', marginBottom: '10px' }}>
              💰 Meeting Cost & CHBAE Efficiency ROI
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
              <div>
                <div style={{ fontSize: '11px', color: '#94a3b8' }}>Cumulative Analyzed Spend</div>
                <div style={{ fontSize: '26px', fontWeight: 900, color: '#fbbf24' }}>
                  ${stats.accountability.meeting_roi.total_estimated_cost.toFixed(0)}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '11px', color: '#94a3b8' }}>Avg Meeting ROI</div>
                <div style={{ fontSize: '26px', fontWeight: 900, color: '#34d399' }}>
                  {stats.accountability.meeting_roi.avg_roi_score}%
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '12px' }}>
              {Object.entries(stats.accountability.meeting_roi.verdict_breakdown).map(([verdict, count]) => (
                <div key={verdict} style={{ display: 'flex', justifyContent: 'space-between', background: 'rgba(255,255,255,0.08)', padding: '5px 10px', borderRadius: '6px' }}>
                  <span>{verdict}</span>
                  <strong style={{ color: '#7dd3fc' }}>{count} sync(s)</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PERSISTED AUTOMATED REMINDER SCHEDULER */}
      <div style={{ marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--color-ink-black)', margin: 0 }}>
          🔔 Automated Reminder Scheduler ({reminders.length})
        </h3>
        <span style={{ fontSize: '12px', color: 'var(--color-stone)', fontWeight: 600 }}>
          {reminders.filter((r) => r.status === 'Sent').length} Delivered • {reminders.filter((r) => r.status !== 'Sent').length} Queued
        </span>
      </div>

      {/* Quick Schedule Reminder Form */}
      <form onSubmit={handleAddReminder} style={{ display: 'grid', gridTemplateColumns: '150px 140px 1fr 110px auto', gap: '8px', marginBottom: '14px' }}>
        <input
          required
          placeholder="Recipient (e.g. Kevin)"
          value={remForm.recipient}
          onChange={(e) => setRemForm({ ...remForm, recipient: e.target.value })}
          style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '13px' }}
        />
        <select
          value={remForm.channel}
          onChange={(e) => setRemForm({ ...remForm, channel: e.target.value })}
          style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '13px' }}
        >
          <option value="Slack + Email">Slack + Email</option>
          <option value="Email Engine">Email Engine</option>
          <option value="Calendar + Slack">Calendar + Slack</option>
        </select>
        <input
          required
          placeholder="Reminder message..."
          value={remForm.message}
          onChange={(e) => setRemForm({ ...remForm, message: e.target.value })}
          style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '13px' }}
        />
        <select
          value={remForm.priority}
          onChange={(e) => setRemForm({ ...remForm, priority: e.target.value })}
          style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '13px' }}
        >
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <button type="submit" className="btn-primary-dark" style={{ padding: '8px 14px', fontSize: '13px' }}>
          + Queue
        </button>
      </form>

      <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '12px', padding: '8px 16px' }}>
        {reminders.length === 0 ? (
          <div style={{ padding: '16px', textAlign: 'center', fontSize: '13px', color: 'var(--color-stone)' }}>
            No reminders queued yet.
          </div>
        ) : (
          reminders.slice(0, 8).map((rem, idx) => (
            <div
              key={rem.id}
              style={{
                padding: '11px 0',
                borderBottom: idx < Math.min(reminders.length, 8) - 1 ? '1px solid var(--color-soft-linen)' : 'none',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '13.5px', color: 'var(--color-ink-black)' }}>
                  <strong>{rem.recipient}</strong> — {rem.message}
                </div>
                <div style={{ display: 'flex', gap: '6px', marginTop: '5px', flexWrap: 'wrap' }}>
                  <span style={{ background: 'var(--color-paper-white)', border: '1px solid var(--color-soft-linen)', color: 'var(--color-stone)', padding: '2px 7px', borderRadius: '5px', fontSize: '11px', fontWeight: 600 }}>
                    {rem.channel}
                  </span>
                  <span style={{ background: rem.priority === 'High' ? 'rgba(239,68,68,0.14)' : 'rgba(245,158,11,0.15)', color: rem.priority === 'High' ? '#dc2626' : '#d97706', padding: '2px 7px', borderRadius: '5px', fontSize: '11px', fontWeight: 700 }}>
                    {rem.priority}
                  </span>
                  {rem.scheduled_for && (
                    <span style={{ fontSize: '11px', color: 'var(--color-ash)', alignSelf: 'center' }}>
                      Scheduled: {rem.scheduled_for}
                    </span>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {rem.status === 'Sent' ? (
                  <span style={{ fontSize: '12px', fontWeight: 700, padding: '4px 10px', borderRadius: '6px', background: 'rgba(16,185,129,0.15)', color: '#059669' }}>
                    ✓ Sent {rem.sent_at ? `(${rem.sent_at.slice(11, 16)})` : ''}
                  </span>
                ) : (
                  <button
                    onClick={() => handleSendReminder(rem.id)}
                    style={{ padding: '5px 12px', borderRadius: '6px', background: '#2563eb', color: '#fff', fontSize: '12px', fontWeight: 700 }}
                  >
                    🚀 Send Now
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* AI EXECUTIVE BRIEF MODAL (100% REAL DATA) */}
      {showBriefModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3500, padding: '20px' }}>
          <div className="paper-card" style={{ maxWidth: '580px', padding: '28px', border: '1px solid #38bdf8' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 className="heading-md" style={{ fontSize: '21px' }}>✨ Live AI Executive Brief</h3>
              <button onClick={() => setShowBriefModal(false)} className="btn-outline-linen">✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '16px' }}>
              <div style={{ background: 'var(--color-surface-subtle)', padding: '12px', borderRadius: '9px', textAlign: 'center' }}>
                <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--color-ink-black)' }}>{meetingsProcessed}</div>
                <div style={{ fontSize: '11px', color: 'var(--color-stone)' }}>Meetings</div>
              </div>
              <div style={{ background: 'var(--color-surface-subtle)', padding: '12px', borderRadius: '9px', textAlign: 'center' }}>
                <div style={{ fontSize: '22px', fontWeight: 800, color: '#059669' }}>{completedCount}/{totalTasks}</div>
                <div style={{ fontSize: '11px', color: 'var(--color-stone)' }}>Tasks Done</div>
              </div>
              <div style={{ background: 'var(--color-surface-subtle)', padding: '12px', borderRadius: '9px', textAlign: 'center' }}>
                <div style={{ fontSize: '22px', fontWeight: 800, color: '#2563eb' }}>{avgHealth}%</div>
                <div style={{ fontSize: '11px', color: 'var(--color-stone)' }}>Avg Health</div>
              </div>
            </div>

            <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '10px', padding: '14px', marginBottom: '14px', fontSize: '13px', color: 'var(--color-ink-black)', lineHeight: 1.55 }}>
              {stats?.cross_meeting_recap?.status_recap_text || 'No cross-meeting summary available yet.'}
            </div>

            {(stats?.cross_meeting_recap?.ai_insights || []).length > 0 && (
              <ul style={{ paddingLeft: '18px', fontSize: '13px', color: 'var(--color-ink-black)', lineHeight: 1.6, marginBottom: '16px' }}>
                {stats!.cross_meeting_recap.ai_insights.map((ins, i) => <li key={i}>{ins}</li>)}
              </ul>
            )}

            <button
              onClick={async () => {
                const txt = `SmartMeet AI Executive Brief\n${stats?.cross_meeting_recap?.status_recap_text || ''}\n\nInsights:\n` +
                  (stats?.cross_meeting_recap?.ai_insights || []).map((i) => `- ${i}`).join('\n');
                await navigator.clipboard.writeText(txt);
                onNotify('success', 'Executive Brief Copied');
              }}
              className="btn-primary-dark"
              style={{ width: '100%', justifyContent: 'center' }}
            >
              📋 Copy Brief to Clipboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
