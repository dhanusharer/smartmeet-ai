import React from 'react';
import { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  const palette: Record<ToastMessage['type'], { bg: string; border: string; icon: string; accent: string }> = {
    success: { bg: '#052e16', border: '#10b981', icon: '✓', accent: '#34d399' },
    info: { bg: '#0f172a', border: '#38bdf8', icon: '⚡', accent: '#38bdf8' },
    warning: { bg: '#451a03', border: '#f59e0b', icon: '⚠', accent: '#fbbf24' },
    error: { bg: '#450a0a', border: '#ef4444', icon: '✕', accent: '#f87171' },
  };

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        maxWidth: '380px',
        width: 'calc(100vw - 48px)',
      }}
    >
      {toasts.map((t) => {
        const style = palette[t.type];
        return (
          <div
            key={t.id}
            style={{
              background: style.bg,
              color: '#ffffff',
              border: `1px solid ${style.border}`,
              borderRadius: '12px',
              padding: '14px 16px',
              boxShadow: '0 12px 30px rgba(0, 0, 0, 0.32)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '12px',
              animation: 'slideInRight 0.25s ease',
            }}
          >
            <span
              style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.12)',
                color: style.accent,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '13px',
                flexShrink: 0,
              }}
            >
              {style.icon}
            </span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#ffffff' }}>{t.title}</div>
              {t.detail && (
                <div style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '3px', lineHeight: 1.4 }}>
                  {t.detail}
                </div>
              )}
            </div>
            <button
              onClick={() => onDismiss(t.id)}
              style={{
                background: 'transparent',
                color: '#94a3b8',
                fontSize: '14px',
                padding: '0 2px',
              }}
              aria-label="Dismiss notification"
            >
              ✕
            </button>
          </div>
        );
      })}
    </div>
  );
};
