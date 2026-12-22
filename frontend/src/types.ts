export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskHistoryItem {
  timestamp: string;
  action: string;
  author: string;
}

export interface SpeakerStat {
  speaker: string;
  utterances: number;
  word_count: number;
  share_percent: number;
  questions_asked: number;
  commitments: number;
}

export interface HealthBreakdownItem {
  label: string;
  impact: number;
  status: 'positive' | 'negative' | 'neutral';
  detail: string;
}

export interface MemoryMatch {
  meeting_id: string;
  meeting_title: string;
  date: string;
  similarity_percent: number;
  shared_topics: string[];
  reusable_decision_id?: string | null;
  reusable_decision?: string | null;
  reused_count?: number;
}

export interface EnrichedTask {
  id?: string;
  meeting_id?: string;
  task: string;
  context?: string;
  owner: string;
  assigned_by?: string;
  deadline: string;
  priority: 'High' | 'Medium' | 'Low';
  condition?: string;
  depends_on?: string;
  estimated_hours?: number;
  progress_percent?: number;
  subtasks?: SubTask[];
  origin_meeting?: string;
  origin_timestamp?: string;
  origin_transcript_quote?: string;
  history?: TaskHistoryItem[];
  confidence: number;
  confidence_level?: string;
  ai_reason?: string;
  status: string;
  item_type?: 'Action Item' | 'Decision' | 'Risk' | 'Completed Work' | 'Follow-up';
  cross_meeting_note?: string;
  created_at?: string;
  updated_at?: string;
}

export interface PipelineResult {
  transcript: string;
  speakers: string[];
  speaker_stats?: SpeakerStat[];
  estimated_duration_minutes?: number;
  summary: string;
  decisions: string[];
  risks?: string[];
  completed_work?: string[];
  questions?: string[];
  health_score?: number;
  health_breakdown?: HealthBreakdownItem[];
  sentiment_label?: string;
  sentiment_score?: number;
  followup_agenda?: string[];
  followup_digest?: string;
  memory_matches?: MemoryMatch[];
  validation_status: 'VALID' | 'REVIEW';
  overall_confidence: number;
  tasks: EnrichedTask[];
}

export interface MeetingResponse {
  meeting_id: string;
  title: string;
  date?: string;
  pipeline_result: PipelineResult;
}

export interface MeetingRecord {
  id: string;
  title: string;
  date: string;
  transcript: string;
  summary: string;
  decisions: string[];
  risks?: string[];
  completed_work?: string[];
  speakers?: string[];
  speaker_stats?: SpeakerStat[];
  questions?: string[];
  health_score?: number;
  health_breakdown?: HealthBreakdownItem[];
  sentiment_label?: string;
  sentiment_score?: number;
  duration_minutes?: number;
  overall_confidence?: number;
  followup_agenda?: string[];
  followup_digest?: string;
}

export interface DecisionRecord {
  id: string;
  meeting_id: string;
  meeting_title: string;
  title: string;
  status: 'Proposed' | 'Approved' | 'Implemented' | 'Verified' | 'Changed';
  owner: string;
  impact: string;
  reused_count: number;
  created_at: string;
  updated_at: string;
}

export interface ReminderRecord {
  id: string;
  task_id?: string;
  recipient: string;
  channel: string;
  priority: string;
  message: string;
  status: string;
  scheduled_for?: string;
  sent_at?: string | null;
}

export interface OwnerWorkloadStat {
  owner: string;
  total: number;
  open: number;
  completed: number;
  overdue: number;
  blocked: number;
  estimated_hours: number;
  available_hours: number;
  capacity_percent: number;
  status: string;
}

export interface RebalanceSuggestion {
  task_id: string;
  task_title: string;
  from_owner: string;
  to_owner: string;
  hours: number;
  from_load_before: number;
  to_load_before: number;
}

export interface CrossMeetingRecap {
  total_previous_tasks: number;
  completed_count: number;
  pending_count: number;
  blocked_count: number;
  overdue_count?: number;
  execution_rate: number;
  decision_stability: number;
  topics_needing_followup: string[];
  repeated_blockers: { topic: string; count: number; severity?: string; timeline?: string; meetings?: string[] }[];
  overdue_by_owner: OwnerWorkloadStat[];
  weekly_trends: { week: string; label?: string; tasks: number; completed?: number; completion_rate: number; health_score?: number }[];
  memory_matches?: MemoryMatch[];
  delta_briefing?: {
    from_meeting?: string;
    from_date?: string;
    to_meeting?: string;
    to_date?: string;
    health_delta?: number;
    items?: string[];
  };
  next_meeting_agenda?: string[];
  project_dna?: {
    focus: string;
    meetings_indexed: number;
    linked_entities: number;
    top_risk: string;
    heaviest_owner: string;
    decision_stability: number;
    open_blockers: number;
  };
  ai_insights: string[];
  status_recap_text: string;
}

export interface DashboardStats {
  total_meetings: number;
  total_tasks: number;
  completed_tasks: number;
  pending_tasks: number;
  blocked_tasks: number;
  total_decisions?: number;
  total_reminders?: number;
  sent_reminders?: number;
  avg_health_score?: number;
  rebalance_suggestion?: RebalanceSuggestion | null;
  cross_meeting_recap: CrossMeetingRecap;
}

export interface CopilotAction {
  label: string;
  action_type: 'rebalance' | 'update_status' | 'extend_deadline' | 'send_reminder';
  payload: Record<string, any>;
}

export interface CopilotChatResponse {
  answer: string;
  actions: CopilotAction[];
  sources: number;
}

export interface SearchQueryResponse {
  query: string;
  answer: string;
  tasks: EnrichedTask[];
  meetings: MeetingRecord[];
  decisions: DecisionRecord[];
  total_hits: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  detail?: string;
}
