import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Header } from './components/Header';
import { MeetingUpload } from './components/MeetingUpload';
import { HumanApprovalModal } from './components/HumanApprovalModal';
import { TaskBoard } from './components/TaskBoard';
import { CrossMeetingIntelligence } from './components/CrossMeetingIntelligence';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { MeetingSearchModal } from './components/MeetingSearchModal';
import { AiExecutionCopilot } from './components/AiExecutionCopilot';
import { PreMeetingBriefModal } from './components/PreMeetingBriefModal';
import { SettingsIntegrationsModal } from './components/SettingsIntegrationsModal';
import { ToastContainer } from './components/Toast';

import {
  checkApiHealth,
  fetchTasks,
  fetchMeetings,
  fetchDecisions,
  fetchReminders,
  fetchDashboardStats,
  fetchKnowledgeGraph,
} from './services/api';
import {
  MeetingResponse,
  EnrichedTask,
  MeetingRecord,
  DecisionRecord,
  ReminderRecord,
  DashboardStats,
  KnowledgeGraphData,
  ToastMessage,
} from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('capture');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('smartmeet-theme') as 'light' | 'dark') || 'light';
    }
    return 'light';
  });
  const [apiOnline, setApiOnline] = useState<boolean>(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [tasks, setTasks] = useState<EnrichedTask[]>([]);
  const [meetings, setMeetings] = useState<MeetingRecord[]>([]);
  const [decisions, setDecisions] = useState<DecisionRecord[]>([]);
  const [reminders, setReminders] = useState<ReminderRecord[]>([]);
  const [knowledgeGraph, setKnowledgeGraph] = useState<KnowledgeGraphData | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isCopilotOpen, setIsCopilotOpen] = useState<boolean>(false);
  const [isPreBriefOpen, setIsPreBriefOpen] = useState<boolean>(false);
  const [isStudioOpen, setIsStudioOpen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingMeeting, setPendingMeeting] = useState<MeetingResponse | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('smartmeet-theme', theme);
  }, [theme]);

  const notify = useCallback(
    (type: ToastMessage['type'], title: string, detail?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, detail }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const loadData = useCallback(async () => {
    try {
      const health = await checkApiHealth();
      setApiOnline(health.online);

      const [tData, mData, dData, rData, sData, gData] = await Promise.all([
        fetchTasks(),
        fetchMeetings(),
        fetchDecisions(),
        fetchReminders(),
        fetchDashboardStats(),
        fetchKnowledgeGraph(),
      ]);

      setTasks(tData);
      setMeetings(mData);
      setDecisions(dData);
      setReminders(rData);
      if (sData) setStats(sData);
      if (gData) setKnowledgeGraph(gData);
    } catch (err) {
      console.error('Error refreshing SmartMeet data:', err);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setIsCopilotOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsCopilotOpen(false);
        setIsPreBriefOpen(false);
        setIsStudioOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const availablePeople = useMemo(() => {
    const set = new Set<string>();
    tasks.forEach((t) => t.owner && t.owner !== 'Unassigned' && t.owner !== 'Team' && set.add(t.owner));
    meetings.forEach((m) => (m.speakers || []).forEach((s) => set.add(s)));
    return Array.from(set);
  }, [tasks, meetings]);

  const handlePipelineComplete = async (data: MeetingResponse) => {
    setPendingMeeting(data);
    await loadData();
    setActiveTab('approval');
  };

  const handleApproved = async (approvedTasks?: EnrichedTask[]) => {
    setPendingMeeting(null);
    if (approvedTasks && approvedTasks.length > 0 && !apiOnline) {
      const activeApproved = approvedTasks.map((t) => ({
        ...t,
        status: t.status?.includes('Approval') ? 'Pending' : t.status,
      }));
      setTasks((prev) => [...activeApproved, ...prev]);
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
        apiOnline={apiOnline}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenCopilot={() => setIsCopilotOpen(true)}
        onOpenPreBrief={() => setIsPreBriefOpen(true)}
        onOpenStudio={() => setIsStudioOpen(true)}
      />

      <main style={{ width: '100%', padding: '0 24px' }}>
        {activeTab === 'capture' && (
          <MeetingUpload
            onPipelineComplete={handlePipelineComplete}
            onJumpToApproval={() => setActiveTab('approval')}
            onOpenPreBrief={() => setIsPreBriefOpen(true)}
            onNotify={notify}
          />
        )}

        {activeTab === 'approval' &&
          (pendingMeeting ? (
            <HumanApprovalModal
              meetingId={pendingMeeting.meeting_id}
              meetingTitle={pendingMeeting.title}
              pipelineResult={pendingMeeting.pipeline_result}
              onApproved={handleApproved}
              onNotify={notify}
            />
          ) : (
            <div className="paper-card fade-up" style={{ padding: '48px 32px', textAlign: 'center', maxWidth: '760px', margin: '36px auto' }}>
              <div className="announcement-pill" style={{ marginBottom: '12px' }}>
                <span className="tag">Stage 2</span> Human Approval Portal
              </div>
              <h3 className="heading-md" style={{ marginBottom: '8px' }}>Approval Queue Clear</h3>
              <p className="body-subtext" style={{ fontSize: '15px', marginBottom: '22px' }}>
                All processed meetings have been verified. Capture a live call, drop a transcript file, or launch a scenario to review newly extracted items.
              </p>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button className="btn-primary-dark" onClick={() => setActiveTab('capture')}>
                  🎙️ Go to Capture Studio
                </button>
                <button className="btn-outline-linen" onClick={() => setActiveTab('board')}>
                  📋 View Execution Board ({tasks.length})
                </button>
              </div>
            </div>
          ))}

        {activeTab === 'board' && (
          <TaskBoard tasks={tasks} onTaskUpdated={loadData} onNotify={notify} />
        )}

        {activeTab === 'intelligence' && (
          <CrossMeetingIntelligence
            recap={stats?.cross_meeting_recap || null}
            meetings={meetings}
            decisions={decisions}
            knowledgeGraph={knowledgeGraph}
            onRefresh={loadData}
            onNotify={notify}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsPanel
            stats={stats}
            tasks={tasks}
            reminders={reminders}
            onRefresh={loadData}
            onNotify={notify}
          />
        )}
      </main>

      <MeetingSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        meetings={meetings}
        onNavigateTab={(tab) => setActiveTab(tab)}
      />

      <AiExecutionCopilot
        isOpen={isCopilotOpen}
        onClose={() => setIsCopilotOpen(false)}
        tasks={tasks}
        onDataMutated={loadData}
        onNotify={notify}
      />

      <PreMeetingBriefModal
        isOpen={isPreBriefOpen}
        onClose={() => setIsPreBriefOpen(false)}
        availablePeople={availablePeople}
        onNotify={notify}
      />

      <SettingsIntegrationsModal
        isOpen={isStudioOpen}
        onClose={() => setIsStudioOpen(false)}
        onSettingsChanged={loadData}
        onNotify={notify}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
