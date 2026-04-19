import { useEffect, useRef } from 'react';
import { useNotifications } from '../hooks/useFirebase.js';
import { useAlerts } from '../hooks/useFirebase.js';
import { timeAgo } from '../utils/timeUtils.js';

const CATEGORY_ICONS = {
  alert: '🚨',
  route: '🧭',
  wait_time: '⏱️',
  milestone: '⭐',
  system: '📢',
};

export default function NotificationCenter({ t, onClose }) {
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const { alerts } = useAlerts();
  const panelRef = useRef(null);

  // Merge alerts into notifications display
  const alertNotifs = alerts.slice(0, 5).map((a) => ({
    id: a.id,
    type: 'alert',
    title: a.type?.replace('_', ' '),
    body: a.message,
    timestamp: a.timestamp,
    severity: a.severity,
    read: false,
  }));

  const allNotifs = [...alertNotifs, ...notifications].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  // Focus trap
  useEffect(() => {
    panelRef.current?.focus();
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 1300, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('header.notifications')}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        style={{
          position: 'absolute', top: '64px', right: '0',
          width: '100%', maxWidth: '380px',
          height: 'calc(100vh - 64px)',
          background: 'var(--bg-secondary)',
          borderLeft: '1px solid var(--border-subtle)',
          overflow: 'hidden', display: 'flex', flexDirection: 'column',
          animation: 'slideInRight 0.3s ease',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', borderBottom: '1px solid var(--border-subtle)' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
            🔔 {t('header.notifications')}
            {unreadCount > 0 && (
              <span className="badge badge-red" style={{ marginLeft: '8px' }}>{unreadCount}</span>
            )}
          </h2>
          <div style={{ display: 'flex', gap: '6px' }}>
            {unreadCount > 0 && (
              <button className="btn btn-sm btn-ghost" onClick={markAllRead} aria-label="Mark all as read">
                ✓ All read
              </button>
            )}
            <button className="btn btn-icon btn-ghost" onClick={onClose} aria-label={t('common.close')}>
              ✕
            </button>
          </div>
        </div>

        {/* Notifications list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }} role="list">
          {allNotifs.length === 0 && (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '36px', marginBottom: '8px' }} aria-hidden="true">🔕</div>
              <p>{t('alerts.no_alerts')}</p>
            </div>
          )}

          {allNotifs.map((notif) => (
            <div
              key={notif.id}
              role="listitem"
              style={{
                display: 'flex', alignItems: 'flex-start', gap: '10px',
                padding: '12px', borderRadius: '10px', marginBottom: '4px',
                background: notif.read ? 'transparent' : 'rgba(66, 133, 244, 0.06)',
                border: `1px solid ${notif.read ? 'transparent' : 'var(--border-accent)'}`,
                cursor: 'pointer',
                transition: 'all var(--transition-fast)',
              }}
              onClick={() => markRead(notif.id)}
              aria-label={`${notif.title}: ${notif.body} — ${timeAgo(notif.timestamp)}`}
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && markRead(notif.id)}
            >
              <div
                style={{
                  width: '36px', height: '36px', borderRadius: '50%', flexShrink: 0,
                  background: notif.severity === 'high' ? 'rgba(239,68,68,0.15)'
                    : notif.severity === 'medium' ? 'rgba(245,158,11,0.15)'
                    : 'rgba(66,133,244,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '18px',
                }}
                aria-hidden="true"
              >
                {CATEGORY_ICONS[notif.type] || '📢'}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
                  <span style={{ fontSize: '13px', fontWeight: notif.read ? 400 : 600, color: 'var(--text-primary)' }}>
                    {notif.title}
                  </span>
                  {!notif.read && (
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-blue)', flexShrink: 0 }} aria-label="unread" />
                  )}
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.4, marginBottom: '4px' }}>
                  {notif.body}
                </p>
                <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{timeAgo(notif.timestamp)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div style={{ padding: '12px', borderTop: '1px solid var(--border-subtle)', fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center' }}>
          Subscribed to all zones · Manage in Settings
        </div>
      </div>
    </div>
  );
}
