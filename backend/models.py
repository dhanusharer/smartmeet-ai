from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class SpeakerUtterance(BaseModel):
    speaker: str
    text: str


class SpeakerStat(BaseModel):
    speaker: str
    utterances: int = 0
    word_count: int = 0
    share_percent: float = 0.0
    questions_asked: int = 0
    commitments: int = 0


class HealthBreakdownItem(BaseModel):
    label: str
    impact: int
    status: str = "neutral"  # positive, negative, neutral
    detail: str = ""


class MeetingInput(BaseModel):
    title: Optional[str] = "Project Update & Review Meeting"
    transcript: Optional[str] = None
    speakers: Optional[List[str]] = Field(default_factory=lambda: ["Rahul", "Priya", "Alex"])
    mode: Optional[str] = "upload"  # upload, extension, demo, mic, tab
    human_notes: Optional[str] = None  # Granola-style shorthand steering notes
    hourly_rate: Optional[float] = None
    attendee_count: Optional[int] = None
    currency: Optional[str] = None
    redact_pii: Optional[bool] = None
    use_llm: Optional[bool] = None


class SpeechOutput(BaseModel):
    transcript: str
    speakers: List[str]
    speaker_stats: List[SpeakerStat] = Field(default_factory=list)
    questions: List[str] = Field(default_factory=list)
    estimated_duration_minutes: int = 15
    confidence: float = 0.92


class SummaryOutput(BaseModel):
    summary: str
    decisions: List[str] = Field(default_factory=list)
    risks: List[str] = Field(default_factory=list)
    completed_work: List[str] = Field(default_factory=list)
    questions: List[str] = Field(default_factory=list)
    confidence: float = 0.95


class RawTask(BaseModel):
    task: str
    context: Optional[str] = None
    speaker: Optional[str] = "Meeting"
    condition: Optional[str] = None
    detected_verb: Optional[str] = "execute"
    origin_timestamp: Optional[str] = None
    item_type: str = "Action Item"
    confidence: float = 0.90


class RawTaskList(BaseModel):
    tasks: List[RawTask]


class EnrichedTask(BaseModel):
    id: Optional[str] = None
    meeting_id: Optional[str] = None
    task: str
    context: Optional[str] = None
    owner: Optional[str] = "Unassigned"
    assigned_by: Optional[str] = "Meeting"
    deadline: Optional[str] = "No Deadline"
    priority: Optional[str] = "Medium"
    condition: Optional[str] = None
    depends_on: Optional[str] = None
    estimated_hours: int = 4
    progress_percent: int = 0
    subtasks: List[Dict[str, Any]] = Field(default_factory=list)
    origin_meeting: Optional[str] = None
    origin_timestamp: Optional[str] = None
    origin_transcript_quote: Optional[str] = None
    history: List[Dict[str, Any]] = Field(default_factory=list)
    confidence: float = 0.90
    confidence_level: Optional[str] = "High Confidence"
    ai_reason: Optional[str] = None
    status: str = "Pending Approval"
    item_type: str = "Action Item"
    cross_meeting_note: Optional[str] = None
    created_at: Optional[str] = None
    updated_at: Optional[str] = None


class ValidatedTaskList(BaseModel):
    status: str  # VALID, REVIEW
    overall_confidence: float
    tasks: List[EnrichedTask]


class ApproveTasksRequest(BaseModel):
    meeting_id: str
    tasks: List[EnrichedTask]


class CreateTaskRequest(BaseModel):
    task: str
    owner: str = "Unassigned"
    assigned_by: str = "Manual Entry"
    deadline: str = "No Deadline"
    priority: str = "Medium"
    status: str = "Pending"
    context: Optional[str] = None
    depends_on: Optional[str] = None
    estimated_hours: int = 4
    meeting_id: Optional[str] = None
    item_type: str = "Action Item"
    subtasks: List[Dict[str, Any]] = Field(default_factory=list)


class UpdateTaskRequest(BaseModel):
    task: Optional[str] = None
    owner: Optional[str] = None
    deadline: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    context: Optional[str] = None
    depends_on: Optional[str] = None
    estimated_hours: Optional[int] = None
    progress_percent: Optional[int] = None
    subtasks: Optional[List[Dict[str, Any]]] = None
    actor: str = "User"


class DecisionStatusUpdate(BaseModel):
    status: str  # Proposed, Approved, Implemented, Verified, Changed
    impact: Optional[str] = None


class ReminderCreateRequest(BaseModel):
    task_id: Optional[str] = None
    recipient: str
    channel: str = "Slack + Email"
    message: str
    priority: str = "Medium"
    scheduled_for: Optional[str] = None


class CopilotChatRequest(BaseModel):
    query: str
    meeting_id: Optional[str] = None


class SearchQueryRequest(BaseModel):
    query: str


# ===================== v4.0 NEW MODELS =====================

class PreMeetingBriefRequest(BaseModel):
    topic: str = "Sprint Sync"
    participants: List[str] = Field(default_factory=list)


class WebhookCreateRequest(BaseModel):
    name: str
    provider: str = "slack"  # slack, discord, teams, custom
    url: str
    events: List[str] = Field(default_factory=lambda: ["meeting.completed", "tasks.approved"])
    enabled: bool = True


class WebhookToggleRequest(BaseModel):
    enabled: bool


class EngineSettingsUpdate(BaseModel):
    provider: Optional[str] = None  # local, gemini, openai, ollama
    api_key: Optional[str] = None
    model: Optional[str] = None
    ollama_url: Optional[str] = None
    default_redact_pii: Optional[bool] = None
    default_hourly_rate: Optional[float] = None
    default_currency: Optional[str] = None  # $, ₹, €


class PrivacyPreviewRequest(BaseModel):
    text: str


class GraphNode(BaseModel):
    id: str
    label: str
    type: str  # meeting, person, decision, task, blocker
    meta: Dict[str, Any] = Field(default_factory=dict)


class GraphEdge(BaseModel):
    source: str
    target: str
    relation: str  # OWNED_BY, DECIDED_IN, GENERATED, BLOCKS, SIMILAR_TO, PARTICIPATED_IN
    weight: float = 1.0


class KnowledgeGraphResponse(BaseModel):
    nodes: List[GraphNode] = Field(default_factory=list)
    edges: List[GraphEdge] = Field(default_factory=list)
    stats: Dict[str, int] = Field(default_factory=dict)


class CrossMeetingRecap(BaseModel):
    total_previous_tasks: int
    completed_count: int
    pending_count: int
    blocked_count: int
    overdue_count: int = 0
    execution_rate: float = 0.0
    decision_stability: float = 100.0
    topics_needing_followup: List[str] = Field(default_factory=list)
    repeated_blockers: List[Dict[str, Any]] = Field(default_factory=list)
    overdue_by_owner: List[Dict[str, Any]] = Field(default_factory=list)
    weekly_trends: List[Dict[str, Any]] = Field(default_factory=list)
    memory_matches: List[Dict[str, Any]] = Field(default_factory=list)
    delta_briefing: Dict[str, Any] = Field(default_factory=dict)
    next_meeting_agenda: List[str] = Field(default_factory=list)
    project_dna: Dict[str, Any] = Field(default_factory=dict)
    ai_insights: List[str] = Field(default_factory=list)
    status_recap_text: str
