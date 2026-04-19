import { useState, useEffect } from 'react';
import { waitTimesAPI } from '../services/api.js';
import { useCrowdData } from '../hooks/useCrowdData.js';
import { getDensityColor, getDensityLabel } from '../utils/crowdColors.js';

function Sparkline({ data = [] }) {
  if (!data.length) return null;
  const max = Math.max(...data.map((d) => d.density), 1);

  return (
    <div className="sparkline" aria-hidden="true" style={{ height: '44px' }}>
      {data.map((point, i) => {
        const heightPct = (point.density / 100) * 100;
        const color = point.density >= 70 ? '#EF4444' : point.density >= 40 ? '#F59E0B' : '#22C55E';
        return (
          <div
            key={i}
            className="sparkline-bar"
            style={{
              height: `${heightPct}%`,
              background: color,
              opacity: 0.8,
              transition: 'height 0.3s ease',
            }}
            title={`+${point.minutesAhead}m: ${point.density}%`}
          />
        );
      })}
    </div>
  );
}

export default function SurgePrediction({ t }) {
  const { zones, loading: zonesLoading } = useCrowdData();
  const [surges, setSurges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchSurges = async () => {
    try {
      const data = await waitTimesAPI.getSurge();
      setSurges(data.surges || []);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSurges();
    const interval = setInterval(fetchSurges, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ padding: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
        <h1 className="section-title" style={{ marginBottom: 0 }}>{t('surge.title')}</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: 'var(--text-muted)' }}>
          <span className="status-dot" aria-hidden="true" />
          AI Powered
        </div>
      </div>
      <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '16px' }}>
        Forecasting crowd density 15 minutes ahead — move now to avoid surges.
      </p>

      {error && (
        <div className="card" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', marginBottom: '16px' }} role="alert">
          <span style={{ color: 'var(--accent-red)' }}>⚠️ {error}</span>
          <button className="btn btn-sm btn-ghost" onClick={fetchSurges} style={{ marginLeft: '8px' }}>{t('common.retry')}</button>
        </div>
      )}

      {/* Active Surge Warnings */}
      {!loading && surges.length > 0 && (
        <div style={{ marginBottom: '20px' }}>
          <h2 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            🚨 Active Surge Warnings
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {surges.map((surge) => (
              <div
                key={surge.zoneId}
                style={{
                  background: surge.severity === 'high' ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)',
                  border: `1px solid ${surge.severity === 'high' ? 'rgba(239,68,68,0.4)' : 'rgba(245,158,11,0.4)'}`,
                  borderRadius: '12px', padding: '14px',
                  animation: 'fadeIn 0.4s ease',
                }}
                role="alert"
                aria-label={surge.message}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', marginBottom: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '16px' }} aria-hidden="true">{surge.severity === 'high' ? '🔴' : '🟡'}</span>
                      <span style={{ fontWeight: 700, fontSize: '14px' }}>{surge.zoneName}</span>
                      <span
                        className={`badge badge-${surge.severity === 'high' ? 'red' : 'amber'}`}
                        aria-label={`${surge.severity} severity`}
                      >
                        {surge.severity}
                      </span>
                    </div>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                      {surge.message}
                    </p>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: '28px', fontWeight: 800, fontFamily: 'var(--font-display)', color: surge.severity === 'high' ? 'var(--accent-red)' : 'var(--accent-amber)', lineHeight: 1 }}>
                      {surge.predictedDensity}%
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>predicted</div>
                  </div>
                </div>

                {/* Density comparison */}
                <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                  <div style={{ flex: 1, background: 'var(--bg-elevated)', borderRadius: '8px', padding: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Now</div>
                    <div style={{ fontSize: '18px', fontWeight: 700, color: getDensityColor(surge.currentDensity) }}>{surge.currentDensity}%</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', color: 'var(--text-muted)', fontSize: '16px' }} aria-hidden="true">→</div>
                  <div style={{ flex: 1, background: 'var(--bg-elevated)', borderRadius: '8px', padding: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>+15 min</div>
                    <div style={{ fontSize: '18px', fontWeight: 700, color: getDensityColor(surge.predictedDensity) }}>{surge.predictedDensity}%</div>
                  </div>
                </div>

                {/* Sparkline */}
                {surge.sparkline && (
                  <div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '4px' }}>{t('surge.forecast')}</div>
                    <Sparkline data={surge.sparkline} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2px' }}>
                      <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>Now</span>
                      <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>+30m</span>
                      <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>+60m</span>
                    </div>
                  </div>
                )}

                {surge.nextMilestone && surge.minutesToMilestone < 30 && (
                  <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--text-muted)', background: 'var(--bg-elevated)', borderRadius: '6px', padding: '6px 10px' }}>
                    📅 Next: <strong>{surge.nextMilestone}</strong> in ~{surge.minutesToMilestone} min
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && surges.length === 0 && (
        <div style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: '12px', padding: '20px', textAlign: 'center', marginBottom: '20px' }}>
          <div style={{ fontSize: '36px', marginBottom: '8px' }} aria-hidden="true">✅</div>
          <div style={{ fontWeight: 700, color: 'var(--accent-green)', marginBottom: '4px' }}>All Zones Clear</div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No crowd surges predicted in the next 15 minutes.</div>
        </div>
      )}

      {/* All zones overview */}
      <h2 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        All Zones — Current Density
      </h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {(zonesLoading || loading) ? (
          [1, 2, 3, 4].map((i) => <div key={i} className="skeleton" style={{ height: '64px' }} role="status" aria-label="Loading" />)
        ) : (
          zones && Object.entries(zones).map(([id, zone]) => {
            const density = zone.density || 0;
            const color = getDensityColor(density);
            const isSurging = surges.some((s) => s.zoneId === id);
            return (
              <div
                key={id}
                style={{
                  background: 'var(--bg-card)', border: `1px solid ${isSurging ? 'rgba(239,68,68,0.4)' : 'var(--border-card)'}`,
                  borderRadius: '10px', padding: '12px',
                  display: 'flex', alignItems: 'center', gap: '10px',
                }}
                aria-label={`${zone.name}: ${density}% — ${getDensityLabel(density)}`}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '13px', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {zone.name}
                    {isSurging && <span style={{ color: 'var(--accent-red)', fontSize: '12px' }} aria-label="surging">🔴</span>}
                  </div>
                  <div style={{ height: '4px', background: 'var(--bg-elevated)', borderRadius: '2px', marginTop: '6px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${density}%`, background: color, borderRadius: '2px' }} />
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontSize: '18px', fontWeight: 800, color, fontFamily: 'var(--font-display)' }}>{density}%</div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{getDensityLabel(density)}</div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
