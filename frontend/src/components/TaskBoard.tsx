import React, { useState, useMemo } from 'react';
import { EnrichedTask, SubTask } from '../types';
import {
  updateTaskStatus,
  updateTaskFields,
  createTask,
  deleteTask,
  rebalanceWorkload,
  createReminder,
  getTasksIcsUrl,
} from '../services/api';

interface TaskBoardProps {
  tasks: EnrichedTask[];
  onTaskUpdated: () => Promise<void> | void;
  onNotify: (type: 'success' | 'info' | 'warning' | 'error', title: string, detail?: string) => void;
}

export const TaskBoard: React.FC<TaskBoardProps> = ({ tasks, onTaskUpdated, onNotify }) => {
  const [viewMode, setViewMode] = useState<'kanban' | 'timeline'>('kanban');
  const [filterOwner, setFilterOwner] = useState<string>('All');
  const [filterPriority, setFilterPriority] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [showScoreModal, setShowScoreModal] = useState<boolean>(false);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState<string>('');
  const [rebalancing, setRebalancing] = useState<boolean>(false);

  // Create Task Modal Form
  const [newTaskForm, setNewTaskForm] = useState({
    task: '',
    owner: 'Rahul',
    deadline: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
    priority: 'Medium' as 'High' | 'Medium' | 'Low',
    estimated_hours: 4,
    depends_on: '',
    context: '',
  });

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) || null,
    [tasks, selectedTaskId]
  );

  const todayStr = new Date().toISOString().split('T')[0];

  const isOverdue = (t: EnrichedTask) => {
    if (t.status === 'Completed' || !t.deadline || t.deadline === 'No Deadline') return false;
    return t.deadline < todayStr;
  };

  const owners = useMemo(
    () => ['All', ...Array.from(new Set(tasks.map((t) => t.owner).filter(Boolean)))],
    [tasks]
  );

  const filteredTasks = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return tasks.filter((t) => {
      const normalizedStatus = t.status?.includes('Approval') ? 'Pending' : t.status || 'Pending';
      const matchesOwner = filterOwner === 'All' || t.owner === filterOwner;
      const matchesPriority = filterPriority === 'All' || t.priority === filterPriority;
      const matchesStatus = filterStatus === 'All' || normalizedStatus === filterStatus;
      const matchesQuery =
        !q ||
        t.task.toLowerCase().includes(q) ||
        t.owner.toLowerCase().includes(q) ||
        (t.context && t.context.toLowerCase().includes(q)) ||
        (t.depends_on && t.depends_on.toLowerCase().includes(q));
      return matchesOwner && matchesPriority && matchesStatus && matchesQuery;
    });
  }, [tasks, filterOwner, filterPriority, filterStatus, searchQuery]);

  // Real Metrics
  const openTasks = tasks.filter((t) => t.status !== 'Completed').length;
  const blockedTasks = tasks.filter((t) => t.status === 'Blocked').length;
  const highPriorityTasks = tasks.filter((t) => t.priority === 'High' && t.status !== 'Completed').length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const overdueTasks = tasks.filter(isOverdue).length;
  const dueTodayTasks = tasks.filter((t) => t.status !== 'Completed' && t.deadline === todayStr).length;

  // Real Owner Workload (16 hr sprint threshold)
  const ownerWorkload = useMemo(() => {
    return owners
      .filter((o) => o !== 'All')
      .map((o) => {
        const active = tasks.filter((t) => t.owner === o && t.status !== 'Completed');
        const estimatedHours = active.reduce((sum, t) => sum + (t.estimated_hours || 4), 0);
        const availableHours = 16;
        const overloadedHours = Math.max(estimatedHours - availableHours, 0);
        return { owner: o, openCount: active.length, estimatedHours, availableHours, overloadedHours };
      })
      .sort((a, b) => b.estimatedHours - a.estimatedHours);
  }, [owners, tasks]);

  const overloadedOwners = ownerWorkload.filter((o) => o.overloadedHours > 0);

  // Real Explainable Execution Score Breakdown
  const scoreBreakdown = useMemo(() => {
    const base = 70;
    const items: { label: string; delta: number; tone: 'good' | 'warn' | 'bad' }[] = [];
    const compRatio = tasks.length > 0 ? completedTasks / tasks.length : 0.5;
    const compPts = Math.round(compRatio * 28);
    items.push({ label: `Task Completion Progress (${completedTasks}/${tasks.length})`, delta: compPts, tone: 'good' });

    if (blockedTasks > 0) {
      items.push({ label: `Blocked Tasks Penalty (${blockedTasks})`, delta: -(blockedTasks * 8), tone: 'bad' });
    } else {
      items.push({ label: 'Zero Blocked Tasks Bonus', delta: 6, tone: 'good' });
    }

    if (overdueTasks > 0) {
      items.push({ label: `Overdue Commitments (${overdueTasks})`, delta: -(overdueTasks * 7), tone: 'bad' });
    }

    if (overloadedOwners.length > 0) {
      items.push({
        label: `Capacity Overload (${overloadedOwners.map((o) => o.owner).join(', ')})`,
        delta: -(overloadedOwners.length * 6),
        tone: 'warn',
      });
    } else {
      items.push({ label: 'Balanced Team Capacity Bonus', delta: 5, tone: 'good' });
    }

    const total = Math.max(25, Math.min(99, base + items.reduce((s, i) => s + i.delta, 0)));
    return { total, items };
  }, [tasks.length, completedTasks, blockedTasks, overdueTasks, overloadedOwners]);

  // Real Timeline Bucketing
  const timelineGroups = useMemo(() => {
    const open = filteredTasks.filter((t) => t.status !== 'Completed');
    const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const weekEndStr = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

    return [
      { id: 'overdue', title: '🔥 Overdue', accent: '#dc2626', tasks: open.filter((t) => t.deadline && t.deadline < todayStr) },
      { id: 'today', title: '📅 Due Today', accent: '#d97706', tasks: open.filter((t) => t.deadline === todayStr) },
      { id: 'tomorrow', title: '⏰ Due Tomorrow', accent: '#2563eb', tasks: open.filter((t) => t.deadline === tomorrowStr) },
      { id: 'week', title: '📆 Due This Week', accent: '#059669', tasks: open.filter((t) => t.deadline > tomorrowStr && t.deadline <= weekEndStr) },
      { id: 'later', title: '🗓️ Later / Unscheduled', accent: '#64748b', tasks: open.filter((t) => !t.deadline || t.deadline === 'No Deadline' || t.deadline > weekEndStr) },
    ];
  }, [filteredTasks, todayStr]);

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      await updateTaskStatus(taskId, newStatus);
      await onTaskUpdated();
      onNotify('success', 'Status Updated', `Task moved to ${newStatus}.`);
    } catch (err: any) {
      onNotify('error', 'Update Failed', err?.message);
    }
  };

  const handleDropOnColumn = async (targetCol: string) => {
    setDragOverCol(null);
    if (!draggedTaskId) return;
    const task = tasks.find((t) => t.id === draggedTaskId);
    setDraggedTaskId(null);
    if (!task) return;
    const curNorm = task.status?.includes('Approval') ? 'Pending' : task.status;
    if (curNorm === targetCol) return;
    await handleStatusChange(draggedTaskId, targetCol);
  };

  const handleToggleSubtask = async (task: EnrichedTask, subtaskId: string) => {
    if (!task.id) return;
    const current = task.subtasks || [];
    const updated: SubTask[] = current.map((s) =>
      s.id === subtaskId ? { ...s, completed: !s.completed } : s
    );
    try {
      await updateTaskFields(task.id, { subtasks: updated });
      await onTaskUpdated();
    } catch (err: any) {
      onNotify('error', 'Checklist Update Failed', err?.message);
    }
  };

  const handleAddSubtask = async (task: EnrichedTask) => {
    if (!task.id || !newSubtaskTitle.trim()) return;
    const updated: SubTask[] = [
      ...(task.subtasks || []),
      { id: `st-${Date.now()}`, title: newSubtaskTitle.trim(), completed: false },
    ];
    try {
      await updateTaskFields(task.id, { subtasks: updated });
      setNewSubtaskTitle('');
      await onTaskUpdated();
      onNotify('success', 'Subtask Added');
    } catch (err: any) {
      onNotify('error', 'Could not add subtask', err?.message);
    }
  };

  const handleUpdateSelectedField = async (field: string, value: any) => {
    if (!selectedTask?.id) return;
    try {
      await updateTaskFields(selectedTask.id, { [field]: value });
      await onTaskUpdated();
      onNotify('info', 'Task Saved', `Updated ${field}.`);
    } catch (err: any) {
      onNotify('error', 'Save Failed', err?.message);
    }
  };

  const handleDeleteTask = async (task: EnrichedTask) => {
    if (!task.id) return;
    try {
      await deleteTask(task.id);
      setSelectedTaskId(null);
      await onTaskUpdated();
      onNotify('info', 'Task Deleted', `Removed "${task.task}".`);
    } catch (err: any) {
      onNotify('error', 'Delete Failed', err?.message);
    }
  };

  const handleCreateTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskForm.task.trim()) return;
    try {
      await createTask({
        ...newTaskForm,
        status: 'Pending',
        depends_on: newTaskForm.depends_on.trim() || undefined,
        context: newTaskForm.context.trim() || undefined,
      });
      setShowCreateModal(false);
      setNewTaskForm({
        task: '',
        owner: owners[1] || 'Rahul',
        deadline: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
        priority: 'Medium',
        estimated_hours: 4,
        depends_on: '',
        context: '',
      });
      await onTaskUpdated();
      onNotify('success', 'Task Created', 'Saved directly to SQLite Execution Board.');
    } catch (err: any) {
      onNotify('error', 'Create Failed', err?.message);
    }
  };

  const handleRebalance = async () => {
    setRebalancing(true);
    try {
      const res = await rebalanceWorkload();
      await onTaskUpdated();
      onNotify(
        res.status === 'rebalanced' ? 'success' : 'info',
        res.status === 'rebalanced' ? 'AI Workload Rebalanced' : 'Team Already Balanced',
        res.message
      );
    } catch (err: any) {
      onNotify('error', 'Rebalance Failed', err?.message);
    } finally {
      setRebalancing(false);
    }
  };

  const handleSendTaskReminder = async (task: EnrichedTask) => {
    try {
      await createReminder({
        task_id: task.id,
        recipient: task.owner,
        channel: 'Slack + Email',
        priority: task.priority,
        message: `Action Required: '${task.task}' (Due ${task.deadline})`,
      });
      await onTaskUpdated();
      onNotify('success', 'Reminder Scheduled', `Queued Slack + Email reminder for ${task.owner}.`);
    } catch (err: any) {
      onNotify('error', 'Reminder Error', err?.message);
    }
  };

  const columns = [
    { id: 'Pending', label: '🟢 Pending / To-Do', accent: '#2563eb' },
    { id: 'In Progress', label: '🟡 In Progress', accent: '#d97706' },
    { id: 'Blocked', label: '🔴 Blocked', accent: '#dc2626' },
    { id: 'Completed', label: '✅ Completed', accent: '#059669' },
  ];

  return (
    <div className="paper-card fade-up" style={{ maxWidth: '1400px', margin: '0 auto' }}>
      {/* 1. Hero Header & Dynamic Execution Score */}
      <div style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', borderRadius: '16px', padding: '22px 26px', color: '#ffffff', marginBottom: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '18px' }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '4px' }}>
              Real-Time AI Execution OS • Drag-and-Drop SQLite Board
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '28px', fontWeight: 900 }}>Execution Score {scoreBreakdown.total}%</span>
              <button
                onClick={() => setShowScoreModal(true)}
                style={{ background: 'rgba(56, 189, 248, 0.2)', border: '1px solid #38bdf8', color: '#7dd3fc', padding: '4px 12px', borderRadius: '100px', fontSize: '12px', fontWeight: 700 }}
              >
                📊 Why {scoreBreakdown.total}%?
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setShowCreateModal(true)}
              style={{ background: '#2563eb', color: '#fff', padding: '9px 16px', borderRadius: '9px', fontSize: '13px', fontWeight: 700 }}
            >
              + New Task
            </button>
            <a
              href={getTasksIcsUrl()}
              style={{
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#ffffff',
                padding: '9px 14px',
                borderRadius: '9px',
                fontSize: '13px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              📅 Export Calendar (.ics)
            </a>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '12px', background: 'rgba(255,255,255,0.06)', padding: '14px 18px', borderRadius: '12px' }}>
          {[
            { label: 'Open Tasks', val: openTasks, color: '#ffffff' },
            { label: '🔴 Blocked', val: blockedTasks, color: '#f87171' },
            { label: '🔥 Overdue', val: overdueTasks, color: '#fb923c' },
            { label: '⚡ High Priority', val: highPriorityTasks, color: '#facc15' },
            { label: '📅 Due Today', val: dueTodayTasks, color: '#4ade80' },
            { label: '✅ Completed', val: completedTasks, color: '#22c55e' },
          ].map((m) => (
            <div key={m.label}>
              <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600 }}>{m.label}</div>
              <div style={{ fontSize: '22px', fontWeight: 800, color: m.color }}>{m.val}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Team Capacity & 1-Click AI Workload Rebalancer */}
      <div style={{ marginBottom: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
          <h4 style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-stone)', textTransform: 'uppercase', letterSpacing: '0.5px', margin: 0 }}>
            👥 Team Capacity & Workload Balancer (16h Sprint Limit)
          </h4>
          {overloadedOwners.length > 0 && (
            <button
              onClick={handleRebalance}
              disabled={rebalancing}
              style={{ padding: '6px 14px', borderRadius: '8px', background: '#dc2626', color: '#ffffff', fontSize: '12px', fontWeight: 700 }}
            >
              {rebalancing ? 'Rebalancing...' : `⚡ Auto-Rebalance ${overloadedOwners[0].owner}'s Overload`}
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(Math.max(ownerWorkload.length, 1), 5)}, 1fr)`, gap: '12px' }}>
          {ownerWorkload.map((ow) => {
            const isOver = ow.overloadedHours > 0;
            const pct = Math.min(Math.round((ow.estimatedHours / ow.availableHours) * 100), 100);
            return (
              <div
                key={ow.owner}
                onClick={() => setFilterOwner(filterOwner === ow.owner ? 'All' : ow.owner)}
                style={{
                  background: isOver ? 'rgba(239, 68, 68, 0.08)' : 'var(--color-surface-subtle)',
                  border: filterOwner === ow.owner ? '2px solid #2563eb' : isOver ? '1px solid rgba(239, 68, 68, 0.45)' : '1px solid var(--color-soft-linen)',
                  borderRadius: '12px',
                  padding: '12px 14px',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <strong style={{ fontSize: '14px', color: 'var(--color-ink-black)' }}>{ow.owner}</strong>
                  <span style={{ fontSize: '12px', fontWeight: 800, color: isOver ? '#dc2626' : '#059669' }}>
                    {ow.estimatedHours}h / {ow.availableHours}h
                  </span>
                </div>
                <div style={{ width: '100%', height: '6px', background: 'var(--color-soft-linen)', borderRadius: '100px', overflow: 'hidden', marginBottom: '6px' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: isOver ? '#ef4444' : '#10b981', borderRadius: '100px' }} />
                </div>
                <div style={{ fontSize: '11.5px', color: isOver ? '#dc2626' : 'var(--color-stone)', fontWeight: 600 }}>
                  {isOver ? `⚠️ Overloaded by ${ow.overloadedHours}h (${ow.openCount} open)` : `${ow.openCount} active task(s)`}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Filter & View Switcher Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px', borderTop: '1px solid var(--color-soft-linen)', borderBottom: '1px solid var(--color-soft-linen)', padding: '14px 0' }}>
        <div style={{ display: 'flex', gap: '6px', background: 'var(--color-surface-subtle)', padding: '4px', borderRadius: '9px', border: '1px solid var(--color-soft-linen)' }}>
          <button
            onClick={() => setViewMode('kanban')}
            style={{
              padding: '6px 14px',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: 700,
              background: viewMode === 'kanban' ? '#2563eb' : 'transparent',
              color: viewMode === 'kanban' ? '#ffffff' : 'var(--color-ink-black)',
            }}
          >
            📋 Drag-and-Drop Kanban
          </button>
          <button
            onClick={() => setViewMode('timeline')}
            style={{
              padding: '6px 14px',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: 700,
              background: viewMode === 'timeline' ? '#2563eb' : 'transparent',
              color: viewMode === 'timeline' ? '#ffffff' : 'var(--color-ink-black)',
            }}
          >
            📅 Deadline Timeline
          </button>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="Search tasks, owner, dependency..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '13px', width: '210px' }}
          />
          <select value={filterOwner} onChange={(e) => setFilterOwner(e.target.value)} style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '13px', fontWeight: 600 }}>
            {owners.map((o) => <option key={o} value={o}>Owner: {o}</option>)}
          </select>
          <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '13px', fontWeight: 600 }}>
            {['All', 'High', 'Medium', 'Low'].map((p) => <option key={p} value={p}>Priority: {p}</option>)}
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '13px', fontWeight: 600 }}>
            {['All', 'Pending', 'In Progress', 'Blocked', 'Completed'].map((s) => <option key={s} value={s}>Status: {s}</option>)}
          </select>
        </div>
      </div>

      {/* 4. DRAG-AND-DROP 4-COLUMN KANBAN VIEW */}
      {viewMode === 'kanban' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', minHeight: '420px' }}>
          {columns.map((col) => {
            const colTasks = filteredTasks.filter((t) => {
              const norm = t.status?.includes('Approval') ? 'Pending' : t.status || 'Pending';
              return norm === col.id;
            });

            return (
              <div
                key={col.id}
                onDragOver={(e) => { e.preventDefault(); setDragOverCol(col.id); }}
                onDragLeave={() => setDragOverCol((prev) => (prev === col.id ? null : prev))}
                onDrop={() => handleDropOnColumn(col.id)}
                className={dragOverCol === col.id ? 'kanban-drop-active' : ''}
                style={{
                  background: 'var(--color-surface-subtle)',
                  border: '1px solid var(--color-soft-linen)',
                  borderRadius: '14px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '8px', borderBottom: `2px solid ${col.accent}` }}>
                  <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-ink-black)' }}>{col.label}</span>
                  <span style={{ background: 'var(--color-paper-white)', border: '1px solid var(--color-soft-linen)', borderRadius: '100px', padding: '1px 8px', fontSize: '12px', fontWeight: 700, color: 'var(--color-ink-black)' }}>
                    {colTasks.length}
                  </span>
                </div>

                {colTasks.length === 0 && (
                  <div style={{ background: 'var(--color-paper-white)', border: '1px dashed var(--color-border-strong)', borderRadius: '10px', padding: '22px 12px', textAlign: 'center', color: 'var(--color-stone)', fontSize: '12px' }}>
                    Drop a task card here
                  </div>
                )}

                {colTasks.map((task) => {
                  const isBlocked = task.status === 'Blocked';
                  const isHigh = task.priority === 'High';
                  const overdue = isOverdue(task);
                  const subtasks = task.subtasks || [];
                  const doneSub = subtasks.filter((s) => s.completed).length;
                  const pct = subtasks.length > 0 ? Math.round((doneSub / subtasks.length) * 100) : task.progress_percent || (task.status === 'Completed' ? 100 : 0);

                  return (
                    <div
                      key={task.id || task.task}
                      draggable
                      onDragStart={() => task.id && setDraggedTaskId(task.id)}
                      onDragEnd={() => { setDraggedTaskId(null); setDragOverCol(null); }}
                      onClick={() => task.id && setSelectedTaskId(task.id)}
                      className="task-card-hover"
                      style={{
                        background: 'var(--color-paper-white)',
                        border: isBlocked ? '1px solid #ef4444' : '1px solid var(--color-soft-linen)',
                        borderLeft: `4px solid ${isBlocked ? '#dc2626' : isHigh ? '#f97316' : col.accent}`,
                        borderRadius: '11px',
                        padding: '13px',
                        cursor: 'grab',
                        boxShadow: 'var(--shadow-subtle)',
                        opacity: task.status === 'Completed' ? 0.85 : 1,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '7px', gap: '4px' }}>
                        <span
                          style={{
                            fontSize: '10.5px',
                            fontWeight: 800,
                            padding: '2px 7px',
                            borderRadius: '100px',
                            background: isBlocked ? 'rgba(239,68,68,0.15)' : isHigh ? 'rgba(249,115,22,0.15)' : 'rgba(37,99,235,0.12)',
                            color: isBlocked ? '#dc2626' : isHigh ? '#ea580c' : '#2563eb',
                          }}
                        >
                          {isBlocked ? '🔴 BLOCKER' : isHigh ? '🔥 HIGH' : task.priority.toUpperCase()}
                        </span>
                        <span style={{ fontSize: '10.5px', color: 'var(--color-stone)', fontWeight: 600 }}>
                          {task.estimated_hours || 4}h • {Math.round((task.confidence || 0.92) * 100)}%
                        </span>
                      </div>

                      <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-ink-black)', marginBottom: '8px', lineHeight: 1.35, textDecoration: task.status === 'Completed' ? 'line-through' : 'none' }}>
                        {task.task}
                      </div>

                      {task.depends_on && (
                        <div style={{ fontSize: '11px', color: '#0284c7', background: 'rgba(2,132,199,0.1)', padding: '3px 7px', borderRadius: '5px', fontWeight: 600, marginBottom: '8px' }}>
                          🔗 Depends on: {task.depends_on}
                        </div>
                      )}

                      {/* Real Persisted Subtasks Checklist */}
                      {subtasks.length > 0 && (
                        <div style={{ background: 'var(--color-surface-subtle)', borderRadius: '8px', padding: '7px 9px', marginBottom: '9px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', fontWeight: 700, color: 'var(--color-stone)', marginBottom: '5px' }}>
                            <span>Checklist</span>
                            <span>{doneSub}/{subtasks.length} ({pct}%)</span>
                          </div>
                          <div style={{ width: '100%', height: '4px', background: 'var(--color-soft-linen)', borderRadius: '100px', overflow: 'hidden', marginBottom: '6px' }}>
                            <div style={{ width: `${pct}%`, height: '100%', background: pct === 100 ? '#10b981' : '#2563eb' }} />
                          </div>
                          {subtasks.slice(0, 2).map((st) => (
                            <label
                              key={st.id}
                              onClick={(e) => e.stopPropagation()}
                              style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', color: st.completed ? 'var(--color-ash)' : 'var(--color-ink-black)', textDecoration: st.completed ? 'line-through' : 'none', cursor: 'pointer', marginBottom: '2px' }}
                            >
                              <input type="checkbox" checked={st.completed} onChange={() => handleToggleSubtask(task, st.id)} />
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{st.title}</span>
                            </label>
                          ))}
                        </div>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px', marginBottom: '8px' }}>
                        <span style={{ color: 'var(--color-ink-black)', fontWeight: 700 }}>👤 {task.owner}</span>
                        <span style={{ color: overdue ? '#dc2626' : 'var(--color-stone)', fontWeight: 700 }}>
                          {overdue ? '🔥 ' : '📅 '}{task.deadline}
                        </span>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                        <span style={{ fontSize: '10.5px', color: 'var(--color-ash)' }}>
                          {task.origin_meeting ? task.origin_meeting.slice(0, 18) : 'Direct'}
                        </span>
                        <select
                          value={task.status?.includes('Approval') ? 'Pending' : task.status}
                          onChange={(e) => task.id && handleStatusChange(task.id, e.target.value)}
                          style={{
                            background: 'var(--color-surface-subtle)',
                            color: 'var(--color-ink-black)',
                            border: '1px solid var(--color-soft-linen)',
                            borderRadius: '6px',
                            fontSize: '11px',
                            padding: '2px 6px',
                            fontWeight: 700,
                          }}
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Blocked">Blocked</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* 5. REAL DATE-BUCKETED TIMELINE VIEW */}
      {viewMode === 'timeline' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {timelineGroups.map((group) => (
            <div key={group.id} style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderLeft: `4px solid ${group.accent}`, borderRadius: '12px', padding: '16px 20px' }}>
              <h4 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--color-ink-black)', marginBottom: '12px' }}>
                {group.title} ({group.tasks.length})
              </h4>
              {group.tasks.length === 0 ? (
                <div style={{ fontSize: '13px', color: 'var(--color-stone)' }}>No open tasks in this window.</div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '12px' }}>
                  {group.tasks.map((task) => (
                    <div
                      key={task.id || task.task}
                      onClick={() => task.id && setSelectedTaskId(task.id)}
                      className="task-card-hover"
                      style={{ background: 'var(--color-paper-white)', border: '1px solid var(--color-soft-linen)', borderRadius: '10px', padding: '13px', cursor: 'pointer' }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 700, marginBottom: '5px' }}>
                        <span style={{ color: group.accent }}>{task.priority} Priority</span>
                        <span style={{ color: 'var(--color-stone)' }}>{task.status}</span>
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-ink-black)', marginBottom: '6px' }}>{task.task}</div>
                      <div style={{ fontSize: '12px', color: 'var(--color-stone)' }}>
                        👤 {task.owner} • 📅 {task.deadline} • ⏱ {task.estimated_hours || 4}h
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 6. EXPLAINABLE AI & FULL TASK DETAIL SLIDE-OVER DRAWER */}
      {selectedTask && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            right: 0,
            bottom: 0,
            width: '470px',
            maxWidth: '94vw',
            background: 'var(--color-paper-white)',
            boxShadow: '-10px 0 36px rgba(0, 0, 0, 0.28)',
            zIndex: 3000,
            display: 'flex',
            flexDirection: 'column',
            borderLeft: '1px solid var(--color-soft-linen)',
            overflowY: 'auto',
          }}
        >
          <div style={{ padding: '20px 22px', background: '#0f172a', color: '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
            <div>
              <div style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 700, textTransform: 'uppercase' }}>
                💡 Task Traceability & Editor
              </div>
              <h3 style={{ fontSize: '17px', fontWeight: 800, margin: '4px 0 0 0' }}>{selectedTask.task}</h3>
            </div>
            <button onClick={() => setSelectedTaskId(null)} style={{ background: 'transparent', color: '#94a3b8', fontSize: '18px' }}>
              ✕
            </button>
          </div>

          <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Quick Inline Edit Controls */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-stone)' }}>Owner</label>
                <input
                  type="text"
                  defaultValue={selectedTask.owner}
                  key={`owner-${selectedTask.id}-${selectedTask.owner}`}
                  onBlur={(e) => e.target.value !== selectedTask.owner && handleUpdateSelectedField('owner', e.target.value)}
                  style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'var(--color-ink-black)', fontSize: '13px', fontWeight: 600 }}
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-stone)' }}>Deadline</label>
                <input
                  type="date"
                  value={selectedTask.deadline}
                  onChange={(e) => handleUpdateSelectedField('deadline', e.target.value)}
                  style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'var(--color-ink-black)', fontSize: '13px', fontWeight: 600 }}
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-stone)' }}>Status</label>
                <select
                  value={selectedTask.status?.includes('Approval') ? 'Pending' : selectedTask.status}
                  onChange={(e) => handleUpdateSelectedField('status', e.target.value)}
                  style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'var(--color-ink-black)', fontSize: '13px', fontWeight: 700 }}
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Blocked">Blocked</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-stone)' }}>Priority</label>
                <select
                  value={selectedTask.priority}
                  onChange={(e) => handleUpdateSelectedField('priority', e.target.value)}
                  style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'var(--color-ink-black)', fontSize: '13px', fontWeight: 700 }}
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            {/* Interactive Subtasks Editor */}
            <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '12px', padding: '14px' }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--color-ink-black)', marginBottom: '10px', textTransform: 'uppercase' }}>
                ✓ Subtasks ({(selectedTask.subtasks || []).filter((s) => s.completed).length}/{(selectedTask.subtasks || []).length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', marginBottom: '10px' }}>
                {(selectedTask.subtasks || []).map((st) => (
                  <label key={st.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: st.completed ? 'var(--color-ash)' : 'var(--color-ink-black)', textDecoration: st.completed ? 'line-through' : 'none', cursor: 'pointer' }}>
                    <input type="checkbox" checked={st.completed} onChange={() => handleToggleSubtask(selectedTask, st.id)} />
                    <span>{st.title}</span>
                  </label>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  type="text"
                  placeholder="Add new checklist step..."
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddSubtask(selectedTask); } }}
                  style={{ flex: 1, padding: '6px 10px', borderRadius: '7px', border: '1px solid var(--color-border-strong)', background: 'var(--color-paper-white)', color: 'var(--color-ink-black)', fontSize: '12.5px' }}
                />
                <button onClick={() => handleAddSubtask(selectedTask)} className="btn-primary-dark" style={{ padding: '6px 12px', fontSize: '12px' }}>
                  + Add
                </button>
              </div>
            </div>

            {/* Verbatim Source Traceability */}
            <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '12px', padding: '14px' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', marginBottom: '5px' }}>
                🎙️ Verbatim Meeting Quote
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--color-stone)', marginBottom: '6px' }}>
                {selectedTask.origin_meeting || 'Meeting Capture'} {selectedTask.origin_timestamp ? `• ${selectedTask.origin_timestamp}` : ''} • Assigned by {selectedTask.assigned_by || 'Meeting'}
              </div>
              <blockquote style={{ fontSize: '13px', color: 'var(--color-ink-black)', fontStyle: 'italic', background: 'var(--color-paper-white)', padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--color-soft-linen)', margin: 0 }}>
                &ldquo;{selectedTask.origin_transcript_quote || selectedTask.context || selectedTask.task}&rdquo;
              </blockquote>
              {selectedTask.ai_reason && (
                <div style={{ fontSize: '12px', color: 'var(--color-stone)', marginTop: '8px' }}>
                  <strong>AI Reason:</strong> {selectedTask.ai_reason}
                </div>
              )}
              {selectedTask.cross_meeting_note && (
                <div style={{ fontSize: '12px', color: '#7c3aed', marginTop: '4px', fontWeight: 600 }}>
                  <strong>Memory Note:</strong> {selectedTask.cross_meeting_note}
                </div>
              )}
            </div>

            {/* Immutable Audit History */}
            {selectedTask.history && selectedTask.history.length > 0 && (
              <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '12px', padding: '14px' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--color-stone)', textTransform: 'uppercase', marginBottom: '8px' }}>
                  🧾 Immutable Audit Trail ({selectedTask.history.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '140px', overflowY: 'auto' }}>
                  {selectedTask.history.slice().reverse().map((h, i) => (
                    <div key={i} style={{ fontSize: '12px', color: 'var(--color-ink-black)', borderLeft: '2px solid #2563eb', paddingLeft: '8px' }}>
                      <div><strong>{h.author}:</strong> {h.action}</div>
                      <div style={{ fontSize: '10.5px', color: 'var(--color-ash)' }}>{h.timestamp}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={() => handleSendTaskReminder(selectedTask)} className="btn-primary-dark" style={{ flex: 1, justifyContent: 'center' }}>
                🔔 Schedule Reminder for {selectedTask.owner}
              </button>
              <button
                onClick={() => handleDeleteTask(selectedTask)}
                style={{ padding: '10px 14px', borderRadius: '8px', background: 'rgba(239,68,68,0.12)', color: '#dc2626', border: '1px solid rgba(239,68,68,0.4)', fontSize: '13px', fontWeight: 700 }}
              >
                🗑 Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. CREATE TASK MODAL */}
      {showCreateModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3500 }}>
          <form onSubmit={handleCreateTaskSubmit} className="paper-card" style={{ maxWidth: '500px', padding: '26px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 className="heading-md" style={{ fontSize: '20px' }}>+ Create Execution Task</h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="btn-outline-linen">✕</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input
                required
                placeholder="Task title (e.g. Run production load test)"
                value={newTaskForm.task}
                onChange={(e) => setNewTaskForm({ ...newTaskForm, task: e.target.value })}
                style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'var(--color-ink-black)', fontSize: '14px' }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input
                  required
                  placeholder="Owner"
                  value={newTaskForm.owner}
                  onChange={(e) => setNewTaskForm({ ...newTaskForm, owner: e.target.value })}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'var(--color-ink-black)', fontSize: '13px' }}
                />
                <input
                  type="date"
                  value={newTaskForm.deadline}
                  onChange={(e) => setNewTaskForm({ ...newTaskForm, deadline: e.target.value })}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'var(--color-ink-black)', fontSize: '13px' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <select
                  value={newTaskForm.priority}
                  onChange={(e) => setNewTaskForm({ ...newTaskForm, priority: e.target.value as any })}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'var(--color-ink-black)', fontSize: '13px' }}
                >
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="Low">Low Priority</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={newTaskForm.estimated_hours}
                  onChange={(e) => setNewTaskForm({ ...newTaskForm, estimated_hours: Number(e.target.value) || 4 })}
                  placeholder="Est. Hours"
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'var(--color-ink-black)', fontSize: '13px' }}
                />
              </div>
              <input
                placeholder="Depends on (optional)"
                value={newTaskForm.depends_on}
                onChange={(e) => setNewTaskForm({ ...newTaskForm, depends_on: e.target.value })}
                style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'var(--color-ink-black)', fontSize: '13px' }}
              />
              <button type="submit" className="btn-primary-dark" style={{ justifyContent: 'center', padding: '12px' }}>
                Create & Save to SQLite
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 8. EXPLAINABLE EXECUTION SCORE BREAKDOWN MODAL */}
      {showScoreModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3500 }}>
          <div className="paper-card" style={{ maxWidth: '500px', padding: '26px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 className="heading-md" style={{ fontSize: '20px' }}>📊 Execution Score Breakdown ({scoreBreakdown.total}%)</h3>
              <button onClick={() => setShowScoreModal(false)} className="btn-outline-linen">✕</button>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--color-stone)', marginBottom: '14px' }}>
              Computed dynamically from your live SQLite tasks (Baseline: 70 pts):
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '18px' }}>
              {scoreBreakdown.items.map((it, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: 600,
                    background: it.tone === 'good' ? 'rgba(16,185,129,0.12)' : it.tone === 'bad' ? 'rgba(239,68,68,0.12)' : 'rgba(245,158,11,0.14)',
                    color: it.tone === 'good' ? '#059669' : it.tone === 'bad' ? '#dc2626' : '#d97706',
                  }}
                >
                  <span>{it.label}</span>
                  <span>{it.delta >= 0 ? `+${it.delta}` : it.delta} pts</span>
                </div>
              ))}
            </div>
            <button onClick={() => setShowScoreModal(false)} className="btn-primary-dark" style={{ width: '100%', justifyContent: 'center' }}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
