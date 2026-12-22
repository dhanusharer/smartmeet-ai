import {
  MeetingResponse,
  EnrichedTask,
  DashboardStats,
  MeetingRecord,
  DecisionRecord,
  ReminderRecord,
  CopilotChatResponse,
  SearchQueryResponse,
} from '../types';

const isLocal =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const API_BASE = isLocal
  ? 'http://127.0.0.1:8000/api'
  : 'https://smartmeet-ai-4ths.onrender.com/api';

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function checkApiHealth(): Promise<{ online: boolean; version?: string; engine?: string }> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/health`, {}, 2500);
    if (!res.ok) return { online: false };
    const data = await res.json();
    return { online: true, version: data.version, engine: data.engine };
  } catch {
    return { online: false };
  }
}

export async function fetchLiveCaptions(): Promise<{ new_lines: string[]; count: number }> {
  const res = await fetchWithTimeout(`${API_BASE}/live-captions`, {}, 2000);
  if (!res.ok) throw new Error('Failed to poll live captions');
  return res.json();
}

export async function uploadMeeting(title: string, transcript?: string, file?: File): Promise<MeetingResponse> {
  const formData = new FormData();
  formData.append('title', title);
  if (transcript) formData.append('transcript', transcript);
  if (file) formData.append('file', file);

  const res = await fetchWithTimeout(`${API_BASE}/upload-meeting`, {
    method: 'POST',
    body: formData,
  }, 15000);

  if (!res.ok) throw new Error('Failed to upload meeting');
  return res.json();
}

export async function runOrchestration(title: string, transcript: string, mode = 'demo'): Promise<MeetingResponse> {
  const res = await fetchWithTimeout(`${API_BASE}/orchestrate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, transcript, mode }),
  }, 15000);

  if (!res.ok) throw new Error('Failed to run multi-agent pipeline');
  return res.json();
}

export async function approveTasks(meetingId: string, tasks: EnrichedTask[]): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE}/tasks/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ meeting_id: meetingId, tasks }),
  });
  if (!res.ok) throw new Error('Failed to commit approved tasks');
  return res.json();
}

export async function fetchTasks(): Promise<EnrichedTask[]> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/tasks`, {}, 3500);
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function createTask(payload: {
  task: string;
  owner: string;
  deadline: string;
  priority: string;
  status?: string;
  context?: string;
  depends_on?: string;
  estimated_hours?: number;
}): Promise<{ status: string; task: EnrichedTask }> {
  const res = await fetchWithTimeout(`${API_BASE}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to create task');
  return res.json();
}

export async function updateTaskFields(taskId: string, updates: Record<string, any>): Promise<{ status: string; task: EnrichedTask }> {
  const res = await fetchWithTimeout(`${API_BASE}/tasks/${taskId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  if (!res.ok) throw new Error('Failed to update task');
  return res.json();
}

export async function updateTaskStatus(taskId: string, status: string): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE}/tasks/${taskId}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error('Failed to update task status');
  return res.json();
}

export async function deleteTask(taskId: string): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE}/tasks/${taskId}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete task');
  return res.json();
}

export async function rebalanceWorkload(taskId?: string, newOwner?: string): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE}/tasks/rebalance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(taskId && newOwner ? { task_id: taskId, new_owner: newOwner } : {}),
  });
  if (!res.ok) throw new Error('Failed to rebalance workload');
  return res.json();
}

export async function fetchMeetings(): Promise<MeetingRecord[]> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/meetings`, {}, 3500);
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function fetchDecisions(): Promise<DecisionRecord[]> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/decisions`, {}, 3500);
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function updateDecisionStatus(decisionId: string, status: string, impact?: string): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE}/decisions/${decisionId}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, impact }),
  });
  if (!res.ok) throw new Error('Failed to update decision');
  return res.json();
}

export async function reuseDecision(decisionId: string): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE}/decisions/${decisionId}/reuse`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to reuse decision');
  return res.json();
}

export async function fetchReminders(): Promise<ReminderRecord[]> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/reminders`, {}, 3500);
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function createReminder(payload: {
  task_id?: string;
  recipient: string;
  channel: string;
  message: string;
  priority: string;
  scheduled_for?: string;
}): Promise<{ status: string; reminder: ReminderRecord }> {
  const res = await fetchWithTimeout(`${API_BASE}/reminders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to create reminder');
  return res.json();
}

export async function sendReminderNow(reminderId: string): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE}/reminders/${reminderId}/send`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to send reminder');
  return res.json();
}

export async function fetchDashboardStats(): Promise<DashboardStats | null> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/dashboard/stats`, {}, 3500);
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function queryCopilot(query: string): Promise<CopilotChatResponse> {
  const res = await fetchWithTimeout(`${API_BASE}/copilot/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) throw new Error('Copilot request failed');
  return res.json();
}

export async function querySemanticSearch(query: string): Promise<SearchQueryResponse> {
  const res = await fetchWithTimeout(`${API_BASE}/search/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) throw new Error('Search request failed');
  return res.json();
}

export function getMeetingMarkdownUrl(meetingId: string): string {
  return `${API_BASE}/meetings/${meetingId}/export/markdown`;
}

export function getTasksIcsUrl(): string {
  return `${API_BASE}/tasks/export/ics`;
}
