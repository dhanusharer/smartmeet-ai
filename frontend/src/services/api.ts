import { MeetingResponse, EnrichedTask, DashboardStats, MeetingRecord } from '../types';

const API_BASE = 'http://127.0.0.1:8000/api';

export async function uploadMeeting(title: string, transcript?: string, file?: File): Promise<MeetingResponse> {
  const formData = new FormData();
  formData.append('title', title);
  if (transcript) formData.append('transcript', transcript);
  if (file) formData.append('file', file);

  const res = await fetch(`${API_BASE}/upload-meeting`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) throw new Error('Failed to upload meeting');
  return res.json();
}

export async function runOrchestration(title: string, transcript: string): Promise<MeetingResponse> {
  const res = await fetch(`${API_BASE}/orchestrate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, transcript, mode: 'demo' }),
  });

  if (!res.ok) throw new Error('Failed to run multi-agent pipeline');
  return res.json();
}

export async function approveTasks(meetingId: string, tasks: EnrichedTask[]): Promise<any> {
  const res = await fetch(`${API_BASE}/tasks/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ meeting_id: meetingId, tasks }),
  });

  if (!res.ok) throw new Error('Failed to commit approved tasks');
  return res.json();
}

export async function fetchTasks(): Promise<EnrichedTask[]> {
  const res = await fetch(`${API_BASE}/tasks`);
  if (!res.ok) throw new Error('Failed to fetch tasks');
  return res.json();
}

export async function fetchMeetings(): Promise<MeetingRecord[]> {
  const res = await fetch(`${API_BASE}/meetings`);
  if (!res.ok) throw new Error('Failed to fetch meetings');
  return res.json();
}

export async function updateTaskStatus(taskId: string, status: string): Promise<any> {
  const res = await fetch(`${API_BASE}/tasks/${taskId}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });

  if (!res.ok) throw new Error('Failed to update task status');
  return res.json();
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error('Failed to fetch dashboard stats');
  return res.json();
}
