import React from 'react';
import { DashboardStats } from '../types';

interface HeaderProps {
  stats: DashboardStats | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  pendingCount: number;
  apiOnline: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  onOpenCopilot?: () => void;
  onOpenPreBrief?: () => void;
  onOpenStudio?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  stats,
  activeTab,
  setActiveTab,
  pendingCount,
  apiOnline,
  theme,
  onToggleTheme,
  onOpenSearch,
  onOpenCopilot,
  onOpenPreBrief,
  onOpenStudio,
}) => {
  const openTasks = stats ? stats.pending_tasks + stats.blocked_tasks : 0;

  return (
    <nav className="floating-nav-pill">
      {/* Brand Logo & Live API Pill */}
      <div
        style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
        onClick={() => setActiveTab('capture')}
      >
        <div
          style={{
            width: '30px',
            height: '30px',
            borderRadius: '9px',
            background: 'linear-gradient(135deg, #2563eb 0%, #0f172a 100%)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 900,
            fontSize: '14px',
          }}
        >
          S
        </div>
        <span style={{ fontSize: '16.5px', fontWeight: 800, color: 'var(--color-ink-black)', letterSpacing: '-0.5px' }}>
          SmartMeet AI
        </span>
        <span
          style={{
            fontSize: '11px',
            background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
            color: '#ffffff',
            padding: '2px 8px',
            borderRadius: '100px',
            fontWeight: 700,
          }}
        >
          v4.0
        </span>
        <span
          title={apiOnline ? `Connected (${stats?.engine_label || 'Local 11-Agent Engine'})` : 'Offline fallback'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '11px',
            fontWeight: 700,
            padding: '2px 8px',
            borderRadius: '100px',
            background: apiOnline ? 'rgba(16, 185, 129, 0.14)' : 'rgba(245, 158, 11, 0.16)',
            color: apiOnline ? '#059669' : '#d97706',
          }}
        >
          <span
            style={{
              width: '7px',
              height: '7px',
              borderRadius: '50%',
              background: apiOnline ? '#10b981' : '#f59e0b',
              animation: apiOnline ? 'pulse 2s infinite' : 'none',
            }}
          />
          {apiOnline ? 'Live DB' : 'Offline'}
        </span>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
        {[
          { id: 'capture', label: '1. Capture' },
          { id: 'approval', label: `2. Approval${pendingCount > 0 ? ` (${pendingCount})` : ''}` },
          { id: 'board', label: `3. Board${openTasks > 0 ? ` (${openTasks})` : ''}` },
          { id: 'intelligence', label: '4. Memory & Graph' },
          { id: 'analytics', label: '5. Analytics' },
        ].map((tab, idx) => {
          const isActive = activeTab === tab.id;
          const isDone =
            (activeTab === 'approval' && idx === 0) ||
            (activeTab === 'board' && idx <= 1) ||
            (activeTab === 'intelligence' && idx <= 2) ||
            (activeTab === 'analytics' && idx <= 3);

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '7px 13px',
                borderRadius: '100px',
                fontSize: '13px',
                fontWeight: isActive ? 700 : 500,
                color: isActive ? '#ffffff' : isDone ? '#10b981' : 'var(--color-ink-black)',
                background: isActive
                  ? (theme === 'dark' ? '#2563eb' : '#0f172a')
                  : isDone
                  ? 'rgba(16, 185, 129, 0.12)'
                  : 'transparent',
                border: isDone && !isActive ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid transparent',
                whiteSpace: 'nowrap',
              }}
            >
              {isDone && !isActive ? `✓ ${tab.label.split('. ')[1]}` : tab.label}
            </button>
          );
        })}
      </div>

      {/* Right Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        {onOpenPreBrief && (
          <button
            onClick={onOpenPreBrief}
            className="btn-outline-linen"
            title="Pre-Meeting Intelligence Dossier"
            style={{ padding: '6px 11px', borderRadius: '100px', fontSize: '12.5px' }}
          >
            📋 Prep
          </button>
        )}

        {onOpenStudio && (
          <button
            onClick={onOpenStudio}
            className="btn-outline-linen"
            title="Hybrid LLM, Privacy Guard, Cost & Webhooks Studio"
            style={{ padding: '6px 11px', borderRadius: '100px', fontSize: '12.5px' }}
          >
            ⚙️ Studio
          </button>
        )}

        <button
          onClick={onToggleTheme}
          className="btn-outline-linen"
          title="Switch Light / Dark Studio Theme"
          style={{ padding: '6px 10px', borderRadius: '100px', fontSize: '13px' }}
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>

        {onOpenCopilot && (
          <button
            onClick={onOpenCopilot}
            className="btn-primary-dark"
            title="Open AI Execution Copilot (Ctrl+J)"
            style={{
              padding: '7px 13px',
              borderRadius: '100px',
              fontSize: '12.5px',
              fontWeight: 700,
              background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
              color: '#ffffff',
              border: '1px solid #38bdf8',
            }}
          >
            🤖 Copilot <span style={{ opacity: 0.7, fontSize: '11px' }}>⌘J</span>
          </button>
        )}

        <button
          onClick={onOpenSearch}
          className="btn-outline-linen"
          title="Search Meetings, Decisions & Tasks (Ctrl+K)"
          style={{ padding: '6px 11px', borderRadius: '100px', fontSize: '12.5px' }}
        >
          🔍 <span style={{ opacity: 0.75, fontSize: '11px' }}>⌘K</span>
        </button>
      </div>
    </nav>
  );
};
