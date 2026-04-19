import { useState, useEffect } from 'react';
import { routingAPI } from '../services/api.js';
import { useCrowdData } from '../hooks/useCrowdData.js';
import { getCongestionClass, getDensityColor } from '../utils/crowdColors.js';

const ZONE_OPTIONS = [
  { id: 'zone_a', label: 'Zone A — North Stand' },
  { id: 'zone_b', label: 'Zone B — East Stand' },
  { id: 'zone_c', label: 'Zone C — South Stand' },
  { id: 'zone_d', label: 'Zone D — West Stand' },
  { id: 'zone_e', label: 'Zone E — VIP Lounge' },
  { id: 'zone_f', label: 'Zone F — Pavilion End' },
  { id: 'zone_g', label: 'Zone G — Media Stand' },
  { id: 'zone_h', label: 'Zone H — Family Section' },
];

export default function RoutingEngine({ t }) {
  const [from, setFrom] = useState('zone_a');
  const [to, setTo] = useState('zone_c');
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { zones } = useCrowdData();

  // Check for pre-fill from SeatNavigator
  useEffect(() => {
    const prefill = localStorage.getItem('venueiq_route_prefill');
    if (prefill) {
      try {
        const { from: f, to: dest } = JSON.parse(prefill);
        if (f) setFrom(f);
        if (dest) setTo(dest);
        localStorage.removeItem('venueiq_route_prefill');
      } catch (_) {}
    }
  }, []);

  const handleFindRoute = async (e) => {
    e.preventDefault();
    if (from === to) {
      setError('Starting zone and destination cannot be the same.');
      return;
    }
    setLoading(true);
    setError(null);
    setRoute(null);

    try {
      const data = await routingAPI.getRoute(from, to);
      setRoute(data);
    } catch (err) {
      setError(err.message || 'Route calculation failed.');
    } finally {
      setLoading(false);
    }
  };

  const congestionColor = route
    ? route.congestionLevel === 'low' ? 'var(--accent-green)'
      : route.congestionLevel === 'medium' ? 'var(--accent-amber)'
      : 'var(--accent-red)'
    : null;

  return (
    <div style={{ padding: '16px' }}>
      <h1 className="section-title">{t('routing.title')}</h1>

      {/* Route Form */}
      <form onSubmit={handleFindRoute} style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
        <div className="form-group">
          <label className="form-label" htmlFor="route-from">{t('routing.from')}</label>
          <select
            id="route-from"
            className="input select"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            aria-label={t('routing.from')}
          >
            {ZONE_OPTIONS.map((z) => (
              <option key={z.id} value={z.id}>{z.label}{zones?.[z.id] ? ` — ${zones[z.id].density}% full` : ''}</option>
            ))}
          </select>
        </div>

        {/* Swap button */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => { const tmp = from; setFrom(to); setTo(tmp); setRoute(null); }}
            aria-label="Swap origin and destination"
          >
            ⇅
          </button>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="route-to">{t('routing.to')}</label>
          <select
            id="route-to"
            className="input select"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            aria-label={t('routing.to')}
          >
            {ZONE_OPTIONS.map((z) => (
              <option key={z.id} value={z.id}>{z.label}{zones?.[z.id] ? ` — ${zones[z.id].density}% full` : ''}</option>
            ))}
          </select>
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading} aria-busy={loading}>
          {loading ? (
            <>
              <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⟳</span>
              Calculating...
            </>
          ) : `🧭 ${t('routing.find')}`}
        </button>
      </form>

      {/* Error */}
      {error && (
        <div className="card" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', marginBottom: '16px' }} role="alert">
          <span style={{ color: 'var(--accent-red)' }}>⚠️ {error}</span>
        </div>
      )}

      {/* Route Result */}
      {route && (
        <div style={{ animation: 'fadeIn 0.4s ease' }}>
          {/* Summary cards */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginBottom: '16px' }}>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase' }}>Walk Time</div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--accent-blue)', fontFamily: 'var(--font-display)' }}>
                {route.totalTime}m
              </div>
            </div>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase' }}>Zones</div>
              <div style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
                {route.path?.length || 0}
              </div>
            </div>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase' }}>{t('routing.congestion')}</div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: congestionColor, textTransform: 'capitalize' }}>
                {route.congestionLevel}
              </div>
            </div>
          </div>

          {/* Congestion banner */}
          {route.congestionLevel === 'high' && (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '10px', padding: '10px 14px', marginBottom: '16px', fontSize: '13px', color: 'var(--accent-red)', display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span aria-hidden="true">⚠️</span>
              This route passes through high-density areas. Consider waiting or taking an alternative.
            </div>
          )}

          {/* Step-by-step */}
          <h2 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {t('routing.steps')}
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }} role="list" aria-label="Route directions">
            {route.steps?.map((step, i) => {
              const isFirst = i === 0;
              const isLast = i === route.steps.length - 1;
              const zoneId = route.path?.[i];
              const density = zones?.[zoneId]?.density || 0;

              return (
                <div
                  key={i}
                  role="listitem"
                  style={{
                    display: 'flex', alignItems: 'flex-start', gap: '12px',
                    background: isFirst || isLast ? 'rgba(66, 133, 244, 0.08)' : 'var(--bg-card)',
                    border: `1px solid ${isFirst || isLast ? 'var(--border-accent)' : 'var(--border-card)'}`,
                    borderRadius: '10px', padding: '12px',
                  }}
                >
                  <div style={{
                    width: '28px', height: '28px', borderRadius: '50%', flexShrink: 0,
                    background: isLast ? 'rgba(34,197,94,0.2)' : isFirst ? 'rgba(66,133,244,0.2)' : 'var(--bg-elevated)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '12px', fontWeight: 700,
                    color: isLast ? 'var(--accent-green)' : isFirst ? 'var(--accent-blue)' : 'var(--text-muted)',
                  }} aria-hidden="true">
                    {i + 1}
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.5 }}>{step}</p>
                    {zoneId && density > 70 && (
                      <p style={{ fontSize: '11px', color: 'var(--accent-amber)', marginTop: '2px' }}>
                        ⚠️ High congestion area — move quickly
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* New route button */}
          <button
            className="btn btn-ghost"
            style={{ width: '100%', marginTop: '16px' }}
            onClick={() => setRoute(null)}
            aria-label="Find a new route"
          >
            🔄 Find Another Route
          </button>
        </div>
      )}

      {/* Empty state */}
      {!route && !loading && !error && (
        <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: '48px', marginBottom: '12px' }} aria-hidden="true">🧭</div>
          <p style={{ fontSize: '14px' }}>Select your starting zone and destination,<br />then tap <strong>Find Best Route</strong>.</p>
          <p style={{ fontSize: '12px', marginTop: '8px' }}>We'll find the least congested path through the stadium.</p>
        </div>
      )}
    </div>
  );
}
