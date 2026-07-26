import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { MeetingUpload } from './components/MeetingUpload';
import { HumanApprovalModal } from './components/HumanApprovalModal';
import { TaskBoard } from './components/TaskBoard';
import { CrossMeetingIntelligence } from './components/CrossMeetingIntelligence';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { MeetingSearchModal } from './components/MeetingSearchModal';
import { AiExecutionCopilot } from './components/AiExecutionCopilot';

import { fetchTasks, fetchMeetings, fetchDashboardStats } from './services/api';
import { MeetingResponse, EnrichedTask, MeetingRecord, DashboardStats } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('capture');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const initialTasks: EnrichedTask[] = [
    { id: 't-101', task: 'Develop Authentication & JWT Module', owner: 'Rahul', assigned_by: 'Alex', deadline: '2026-07-31', priority: 'High', confidence: 0.95, status: 'Completed', item_type: 'Action Item', cross_meeting_note: 'Completed during previous sprint.' },
    { id: 't-102', task: 'Design Initial PostgreSQL Database Schema', owner: 'Priya', assigned_by: 'Alex', deadline: '2026-07-28', priority: 'High', confidence: 0.92, status: 'Completed', item_type: 'Action Item', cross_meeting_note: 'Completed and committed to repo.' },
    { id: 't-103', task: 'Improve prompt templates by Friday', owner: 'Kevin', assigned_by: 'Alex', deadline: '2026-07-31', priority: 'High', confidence: 0.96, status: 'Pending', item_type: 'Action Item', context: 'Alex: Kevin, please improve prompt templates by Friday.' },
    { id: 't-104', task: 'Measure page load times and verify disaster recovery', owner: 'Priya', assigned_by: 'Alex', deadline: '2026-07-28', priority: 'High', confidence: 0.94, status: 'In Progress', item_type: 'Action Item', context: 'Priya: Measure page load times and verify disaster recovery before Tuesday.' },
    { id: 't-105', task: 'Configure Redis Celery Worker Pipeline', owner: 'Alex', assigned_by: 'Alex', deadline: '2026-07-29', priority: 'High', confidence: 0.85, status: 'Blocked', item_type: 'Action Item', cross_meeting_note: 'Blocked waiting for infrastructure setup.' },
  ];

  const [tasks, setTasks] = useState<EnrichedTask[]>(initialTasks);
  const [meetings, setMeetings] = useState<MeetingRecord[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isCopilotOpen, setIsCopilotOpen] = useState<boolean>(false);
  
  // Default sample meeting for Human Approval portal so it never opens blank
  const defaultSampleMeeting: MeetingResponse = {
    meeting_id: 'm-sample-default',
    title: 'Sprint 12 Intelligence Sync',
    pipeline_result: {
      transcript: "Alex: Welcome team. Let's review our progress for Sprint 12.\nRahul: The OCR pipeline for receipt processing is performing much better.\nRahul: Dashboard performance should remain our highest priorities.\nPriya: Dashboard redesign completed and YOLOv11 model trained with 95% accuracy.\nBHUVAN: I am testing the speaker diarization and real-time caption pipeline.\nTanushree: Verification of asynchronous processing completed today.\nAlex: Kevin, please improve the prompt templates by Friday.\nPriya: Measure page load times and verify disaster recovery before Tuesday.\nRahul: I'll prepare the comparison report if embedding evaluation is positive.",
      speakers: ['Alex', 'Rahul', 'Priya', 'BHUVAN', 'Tanushree', 'Kevin'],
      summary: "Team completed Sprint 12 progress review. YOLOv11 model achieved 95% accuracy. Key focus areas established: OCR worker queue latency optimization, prompt template refinement, and async document processing verification.",
      decisions: ["Prioritise real-time diarization latency reduction", "Verify async document processing before Friday deployment"],
      risks: ["OCR worker queue CPU bottleneck under high concurrent request volume"],
      completed_work: ["Speaker extraction engine integrated", "YOLOv11 model trained with 95% accuracy"],
      overall_confidence: 0.95,
      validation_status: 'VALID',
      tasks: [
        { id: 't-sample-1', task: 'Improve prompt templates by Friday', owner: 'Kevin', assigned_by: 'Alex', deadline: '2026-07-31', priority: 'High', confidence: 0.96, status: 'Pending Approval', item_type: 'Action Item', context: 'Alex: Kevin, please improve prompt templates by Friday.' },
        { id: 't-sample-2', task: 'Measure page load times and verify disaster recovery', owner: 'Priya', assigned_by: 'Alex', deadline: '2026-07-28', priority: 'High', confidence: 0.94, status: 'Pending Approval', item_type: 'Action Item', context: 'Priya: Measure page load times and verify disaster recovery before Tuesday.' },
        { id: 't-sample-3', task: 'Prepare comparison report for embedding evaluation', owner: 'Rahul', assigned_by: 'Alex', deadline: '2026-07-27', priority: 'Medium', confidence: 0.92, status: 'Pending Approval', item_type: 'Action Item', context: 'Rahul: I\'ll prepare comparison report if embedding evaluation is positive.' }
      ]
    }
  };

  // Current meeting pipeline result waiting for human approval (initialized with default sample)
  const [pendingMeeting, setPendingMeeting] = useState<MeetingResponse | null>(defaultSampleMeeting);

  const loadData = async () => {
    try {
      const [tData, mData, sData] = await Promise.all([
        fetchTasks(),
        fetchMeetings(),
        fetchDashboardStats(),
      ]);
      if (tData && tData.length > 0) {
        setTasks(tData);
      }
      if (mData && mData.length > 0) {
        setMeetings(mData);
      }
      if (sData) {
        setStats(sData);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Keyboard shortcut ⌘K or Ctrl+K for search modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handlePipelineComplete = async (data: MeetingResponse) => {
    setPendingMeeting(data);
    if (data.pipeline_result.tasks) {
      const pendingTasks = data.pipeline_result.tasks;
      setTasks(prev => [...pendingTasks, ...prev.filter(pt => !pendingTasks.some(p => p.id === pt.id))]);
    }
    await loadData();
    setActiveTab('approval');
  };

  const handleApproved = async (approvedTasks?: EnrichedTask[]) => {
    setPendingMeeting(null);
    if (approvedTasks && approvedTasks.length > 0) {
      const activeApproved = approvedTasks.map(t => ({ ...t, status: t.status === 'Pending Approval' ? 'Pending' : t.status }));
      setTasks(prev => {
        const remaining = prev.filter(pt => !activeApproved.some(a => a.id === pt.id));
        return [...activeApproved, ...remaining];
      });
    }
    await loadData();
    setActiveTab('board');
  };

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '64px' }}>
      <Header
        stats={stats}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        pendingCount={pendingMeeting ? pendingMeeting.pipeline_result.tasks.length : 0}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenCopilot={() => setIsCopilotOpen(true)}
      />

      <main style={{ width: '100%', padding: '0 32px' }}>
        {activeTab === 'capture' && (
          <MeetingUpload onPipelineComplete={handlePipelineComplete} />
        )}

        {activeTab === 'approval' && (
          pendingMeeting ? (
            <HumanApprovalModal
              meetingId={pendingMeeting.meeting_id}
              pipelineResult={pendingMeeting.pipeline_result}
              onApproved={handleApproved}
            />
          ) : (
            <div className="paper-card" style={{ padding: '48px 32px', textAlign: 'center', width: '100%', maxWidth: '800px', margin: '40px auto' }}>
              <div className="announcement-pill" style={{ marginBottom: '12px' }}>
                <span className="tag">Stage 5</span> Human Approval Portal
              </div>
              <h3 className="heading-md" style={{ marginBottom: '8px' }}>No Pending Approvals</h3>
              <p className="body-subtext" style={{ fontSize: '15px', marginBottom: '24px' }}>
                Run a live voice capture, microphone stream, or click below to load a sample meeting for instant review.
              </p>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                <button className="btn-primary-dark" onClick={() => setPendingMeeting(defaultSampleMeeting)}>
                  ⚡ Load Sample Meeting for Approval
                </button>
                <button className="btn-outline-linen" onClick={() => setActiveTab('capture')}>
                  🎙️ Go to Meeting Capture Studio
                </button>
              </div>
            </div>
          )
        )}

        {activeTab === 'board' && (
          <TaskBoard tasks={tasks} onTaskUpdated={loadData} />
        )}

        {activeTab === 'intelligence' && (
          <CrossMeetingIntelligence
            recap={stats?.cross_meeting_recap || null}
            meetings={meetings}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsPanel stats={stats} tasks={tasks} />
        )}
      </main>

      {/* RAG Memory Search Modal */}
      <MeetingSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        meetings={meetings}
      />

      {/* AI Execution Copilot Side Panel */}
      <AiExecutionCopilot
        isOpen={isCopilotOpen}
        onClose={() => setIsCopilotOpen(false)}
        tasks={tasks}
      />
    </div>
  );
}
