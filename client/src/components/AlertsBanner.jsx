import { useState } from 'react';
import { timeAgo } from '../utils/timeUtils.js';

const ALERT_ICONS = {
  CROWD_SURGE: '🚨',
  GATE_CLOSED: '🚧',
  MEDICAL: '🏥',
  WEATHER: '⛈️',
  FACILITY_ISSUE: '⚠️',
  VIP_MOVEMENT: '⭐',
};

export default function AlertsBanner({ alerts = [], t }) {
  const [dismissed, setDismissed] = useState(new Set());
  const [expanded, setExpanded] = useState(false);

  const visible = alerts.filter((a) => !dismissed.has(a.id));
  if (visible.length === 0) return null;

  const topAlert = visible[0];
  const showExpanded = expanded && visible.length > 1;

  return (
    <div className="alerts-banner" role="alert" aria-live="polite" aria-atomic="false">
      {/* Top alert always shown */}
      <div className={`alert-item alert-${topAlert.severity}`}>
        <span style={{ fontSize: '18px', flexShrink: 0 }} aria-hidden="true">
          {ALERT_ICONS[topAlert.type] || '⚠️'}
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
            <span className={`badge badge-${topAlert.severity === 'high' ? 'red' : topAlert.severity === 'medium' ? 'amber' : 'blue'}`}>
              {topAlert.type?.replace('_', ' ')}
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{timeAgo(topAlert.timestamp)}</span>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.4 }}>
            {topAlert.message}
          </p>
          {topAlert.zones?.length > 0 && (
            <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Affects: {topAlert.zones.map((z) => z.toUpperCase()).join(', ')}
            </p>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flexShrink: 0 }}>
          {visible.length > 1 && !expanded && (
            <button
              className="btn btn-sm btn-ghost"
              onClick={() => setExpanded(true)}
              aria-label={`Show all ${visible.length} alerts`}
              style={{ fontSize: '11px', padding: '4px 8px' }}
            >
              +{visible.length - 1}
            </button>
          )}
          <button
            className="btn btn-sm btn-ghost"
            onClick={() => setDismissed((s) => new Set([...s, topAlert.id]))}
            aria-label={`Dismiss alert: ${topAlert.message}`}
            style={{ fontSize: '11px', padding: '4px 8px' }}
          >
            ✕
          </button>
        </div>
      </div>

      {/* Expanded secondary alerts */}
      {showExpanded &&
        visible.slice(1).map((alert) => (
          <div key={alert.id} className={`alert-item alert-${alert.severity}`} style={{ opacity: 0.9 }}>
            <span style={{ fontSize: '16px', flexShrink: 0 }} aria-hidden="true">
              {ALERT_ICONS[alert.type] || '⚠️'}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <span className={`badge badge-${alert.severity === 'high' ? 'red' : alert.severity === 'medium' ? 'amber' : 'blue'}`} style={{ marginBottom: '4px', display: 'inline-block' }}>
                {alert.type?.replace('_', ' ')}
              </span>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                {alert.message}
              </p>
            </div>
            <button
              className="btn btn-sm btn-ghost"
              onClick={() => setDismissed((s) => new Set([...s, alert.id]))}
              aria-label="Dismiss this alert"
              style={{ fontSize: '11px', padding: '4px 8px' }}
            >
              ✕
            </button>
          </div>
        ))}

      {/* Collapse button */}
      {showExpanded && (
        <div style={{ textAlign: 'center', padding: '4px 0', background: 'var(--bg-secondary)' }}>
          <button
            className="btn btn-sm btn-ghost"
            onClick={() => setExpanded(false)}
            style={{ fontSize: '11px' }}
          >
            ▲ Show less
          </button>
        </div>
      )}
    </div>
  );
}
