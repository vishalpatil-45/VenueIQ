import { useState, useEffect } from 'react';
import { useEventSchedule } from '../hooks/useFirebase.js';
import { getEventStatus, minutesUntil, formatCountdown, formatTime12h } from '../utils/timeUtils.js';

const CROWD_COLORS = (p) => p >= 80 ? '#EF4444' : p >= 60 ? '#F59E0B' : p >= 40 ? '#4285F4' : '#22C55E';

export default function EventTimeline({ t }) {
  const { events, loading } = useEventSchedule();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [nextMilestone, setNextMilestone] = useState(null);
  const [countdown, setCountdown] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!events.length) return;
    const nowStr = currentTime.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
    const upcoming = events.filter((e) => e.milestone && e.time > nowStr);
    if (upcoming.length > 0) {
      setNextMilestone(upcoming[0]);
      const mins = minutesUntil(upcoming[0].time);
      setCountdown(mins ? formatCountdown(mins) : null);
    }
  }, [events, currentTime]);

  const nowStr = currentTime.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });

  return (
    <div style={{ padding: '16px' }}>
      {/* Header */}
      <h1 className="section-title">{t('schedule.title')}</h1>
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)', borderRadius: '12px', padding: '14px', marginBottom: '20px' }}>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>{t('schedule.venue')}</div>
        <div style={{ fontWeight: 700, fontSize: '15px', fontFamily: 'var(--font-display)' }}>🏏 {t('schedule.event')}</div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
          {currentTime.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })}
        </div>
      </div>

      {/* Countdown to next milestone */}
      {nextMilestone && countdown && (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(66,133,244,0.15), rgba(94,155,255,0.08))',
            border: '1px solid var(--border-accent)',
            borderRadius: '12px', padding: '14px', marginBottom: '20px',
            display: 'flex', alignItems: 'center', gap: '12px',
          }}
          aria-live="polite"
          aria-atomic="true"
        >
          <div style={{ fontSize: '32px' }} aria-hidden="true">⏱️</div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              {t('schedule.next_in')}
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 800, color: 'var(--accent-blue)' }}>
              {countdown}
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: 600 }}>
              ★ {nextMilestone.title} at {formatTime12h(nextMilestone.time)}
            </div>
          </div>
        </div>
      )}

      {/* Timeline */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="skeleton" style={{ height: '60px' }} role="status" aria-label="Loading" />
          ))}
        </div>
      ) : (
        <div className="timeline" role="list" aria-label="Match schedule timeline">
          {events.map((event, idx) => {
            const nextEvent = events[idx + 1];
            const status = getEventStatus(event.time, nextEvent?.time);
            const isActive = status === 'active';
            const isCompleted = status === 'completed';

            return (
              <div
                key={event.id}
                className={`timeline-item ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''} ${event.milestone ? 'milestone' : ''}`}
                role="listitem"
                aria-current={isActive ? 'time' : undefined}
                aria-label={`${event.title} at ${formatTime12h(event.time)} — ${status}`}
              >
                <div className="timeline-dot" aria-hidden="true" />

                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      {event.milestone && (
                        <span style={{ fontSize: '12px', color: 'var(--accent-amber)' }} aria-hidden="true">★</span>
                      )}
                      <span
                        style={{
                          fontSize: isActive ? '15px' : '13px',
                          fontWeight: isActive ? 700 : isCompleted ? 400 : 500,
                          color: isActive ? 'var(--text-primary)' : isCompleted ? 'var(--text-muted)' : 'var(--text-secondary)',
                          textDecoration: isCompleted ? 'line-through' : 'none',
                        }}
                      >
                        {event.title}
                      </span>
                      {isActive && (
                        <span
                          style={{
                            background: 'var(--accent-blue)', color: 'white',
                            fontSize: '9px', fontWeight: 700, padding: '2px 6px',
                            borderRadius: '4px', textTransform: 'uppercase', letterSpacing: '0.5px',
                          }}
                          aria-label="current"
                        >
                          {t('schedule.you_are_here')}
                        </span>
                      )}
                    </div>

                    {/* Crowd prediction bar */}
                    {event.crowd_prediction !== undefined && (
                      <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div
                          style={{ flex: 1, height: '4px', background: 'var(--bg-elevated)', borderRadius: '2px', overflow: 'hidden', maxWidth: '120px' }}
                          aria-label={`Expected crowd: ${event.crowd_prediction}%`}
                        >
                          <div style={{
                            height: '100%', width: `${event.crowd_prediction}%`,
                            background: CROWD_COLORS(event.crowd_prediction),
                            borderRadius: '2px',
                          }} />
                        </div>
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                          ~{event.crowd_prediction}% crowd
                        </span>
                      </div>
                    )}
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div
                      style={{
                        fontSize: '13px', fontWeight: 600,
                        color: isActive ? 'var(--accent-blue)' : isCompleted ? 'var(--text-muted)' : 'var(--text-secondary)',
                        fontFamily: 'var(--font-display)',
                      }}
                    >
                      {formatTime12h(event.time)}
                    </div>
                    {isCompleted && (
                      <span style={{ fontSize: '10px', color: 'var(--accent-green)' }} aria-hidden="true">✓ Done</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
