import {
  MeetingResponse,
  EnrichedTask,
  DashboardStats,
  MeetingRecord,
  DecisionRecord,
  ReminderRecord,
  CopilotChatResponse,
  SearchQueryResponse,
  KnowledgeGraphData,
  PreMeetingBrief,
  MeetingCompareData,
  EngineSettings,
  WebhookRecord,
  WebhookLogRecord,
} from '../types';

const isLocal =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const API_BASE = isLocal
  ? 'http://127.0.0.1:8000/api'
  : 'https://smartmeet-ai-4ths.onrender.com/api';

export function getLiveMeetingWsUrl(): string {
  if (isLocal) return 'ws://127.0.0.1:8000/ws/live-meeting';
  return 'wss://smartmeet-ai-4ths.onrender.com/ws/live-meeting';
}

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

export async function uploadMeeting(
  title: string,
  transcript?: string,
  file?: File,
  humanNotes?: string,
  redactPii?: boolean
): Promise<MeetingResponse> {
  const formData = new FormData();
  formData.append('title', title);
  if (transcript) formData.append('transcript', transcript);
  if (humanNotes) formData.append('human_notes', humanNotes);
  if (redactPii !== undefined) formData.append('redact_pii', String(redactPii));
  if (file) formData.append('file', file);

  const res = await fetchWithTimeout(`${API_BASE}/upload-meeting`, { method: 'POST', body: formData }, 20000);
  if (!res.ok) throw new Error('Failed to upload meeting');
  return res.json();
}

export async function runOrchestration(
  title: string,
  transcript: string,
  mode = 'demo',
  options?: { human_notes?: string; redact_pii?: boolean; hourly_rate?: number; attendee_count?: number; currency?: string }
): Promise<MeetingResponse> {
  const res = await fetchWithTimeout(
    `${API_BASE}/orchestrate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, transcript, mode, ...(options || {}) }),
    },
    20000
  );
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
    return res.ok ? res.json() : [];
  } catch {
    return [];
  }
}

export async function createTask(payload: {
  task: string; owner: string; deadline: string; priority: string;
  status?: string; context?: string; depends_on?: string; estimated_hours?: number;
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
    return res.ok ? res.json() : [];
  } catch {
    return [];
  }
}

export async function fetchDecisions(): Promise<DecisionRecord[]> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/decisions`, {}, 3500);
    return res.ok ? res.json() : [];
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
    return res.ok ? res.json() : [];
  } catch {
    return [];
  }
}

export async function createReminder(payload: {
  task_id?: string; recipient: string; channel: string; message: string; priority: string; scheduled_for?: string;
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
    return res.ok ? res.json() : null;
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

// ===================== v4.0 API CLIENT HELPERS =====================

export async function fetchKnowledgeGraph(): Promise<KnowledgeGraphData | null> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/memory/graph`, {}, 4000);
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}

export async function generatePreMeetingBrief(topic: string, participants: string[]): Promise<PreMeetingBrief> {
  const res = await fetchWithTimeout(`${API_BASE}/briefing/pre-meeting`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, participants }),
  });
  if (!res.ok) throw new Error('Failed to generate pre-meeting brief');
  return res.json();
}

export async function compareMeetings(aId: string, bId: string): Promise<MeetingCompareData> {
  const res = await fetchWithTimeout(`${API_BASE}/meetings/compare?a=${encodeURIComponent(aId)}&b=${encodeURIComponent(bId)}`);
  if (!res.ok) throw new Error('Failed to compare meetings');
  return res.json();
}

export async function fetchEngineSettings(): Promise<EngineSettings | null> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/settings/engine`, {}, 3000);
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}

export async function updateEngineSettings(payload: Record<string, any>): Promise<EngineSettings> {
  const res = await fetchWithTimeout(`${API_BASE}/settings/engine`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to update engine settings');
  return res.json();
}

export async function previewPiiRedaction(text: string): Promise<{ redacted_text: string; counts: Record<string, number>; total_redactions: number }> {
  const res = await fetchWithTimeout(`${API_BASE}/privacy/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error('Privacy preview failed');
  return res.json();
}

export async function fetchWebhooks(): Promise<{ webhooks: WebhookRecord[]; logs: WebhookLogRecord[] }> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/webhooks`, {}, 3500);
    return res.ok ? res.json() : { webhooks: [], logs: [] };
  } catch {
    return { webhooks: [], logs: [] };
  }
}

export async function createWebhook(payload: { name: string; provider: string; url: string; events: string[] }): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE}/webhooks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to create webhook');
  }
  return res.json();
}

export async function toggleWebhook(webhookId: string, enabled: boolean): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE}/webhooks/${webhookId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled }),
  });
  if (!res.ok) throw new Error('Failed to toggle webhook');
  return res.json();
}

export async function deleteWebhook(webhookId: string): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE}/webhooks/${webhookId}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete webhook');
  return res.json();
}

export async function testWebhook(webhookId: string): Promise<{ status: string; log: WebhookLogRecord }> {
  const res = await fetchWithTimeout(`${API_BASE}/webhooks/${webhookId}/test`, { method: 'POST' }, 8000);
  if (!res.ok) throw new Error('Webhook test failed');
  return res.json();
}

export async function fetchWebhookPreview(provider: string): Promise<{ provider: string; payload: any }> {
  const res = await fetchWithTimeout(`${API_BASE}/webhooks/preview/${provider}`);
  if (!res.ok) throw new Error('Preview failed');
  return res.json();
}

export function getMeetingMarkdownUrl(meetingId: string): string {
  return `${API_BASE}/meetings/${meetingId}/export/markdown`;
}

export function getTasksIcsUrl(): string {
  return `${API_BASE}/tasks/export/ics`;
}
