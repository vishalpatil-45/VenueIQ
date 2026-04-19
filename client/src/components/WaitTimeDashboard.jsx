import { useState, useEffect } from 'react';
import { waitTimesAPI } from '../services/api.js';
import { getWaitClass, getWaitColor, getWaitLabel } from '../utils/crowdColors.js';

const TYPE_ICONS = {
  food: '🍿',
  restroom: '🚻',
  medical: '🏥',
  exit: '🚪',
  shop: '🛍️',
};

const TYPE_LABELS = {
  food: 'Food & Drinks',
  restroom: 'Restrooms',
  medical: 'Medical',
  exit: 'Gates & Exits',
  shop: 'Shopping',
};

function WaitCard({ facility, onBestAlt }) {
  const wait = facility.dynamic_wait ?? facility.wait_minutes;
  const colorClass = getWaitClass(wait);
  const color = getWaitColor(wait);
  const label = getWaitLabel(wait);

  return (
    <div
      className="wait-card"
      tabIndex={0}
      aria-label={`${facility.name}: ${wait} minute wait — ${label}`}
      onKeyDown={(e) => e.key === 'Enter' && onBestAlt(facility.type)}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', marginBottom: '8px' }}>
        <div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '2px' }}>{facility.name}</div>
        </div>
        <span aria-hidden="true" style={{ fontSize: '20px', flexShrink: 0 }}>{TYPE_ICONS[facility.type] || '📍'}</span>
      </div>

      <div className="wait-indicator">
        <span className={`wait-dot wait-dot-${colorClass}`} aria-hidden="true" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
        <span style={{ fontSize: '22px', fontWeight: 800, color, fontFamily: 'var(--font-display)', lineHeight: 1 }}>{wait}</span>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>min</span>
        <span
          style={{ marginLeft: 'auto', fontSize: '10px', color,
            background: `rgba(${colorClass === 'green' ? '34,197,94' : colorClass === 'amber' ? '245,158,11' : '239,68,68'}, 0.1)`,
            padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}
        >
          {label}
        </span>
      </div>

      <button
        className="btn btn-sm btn-ghost"
        style={{ width: '100%', marginTop: '8px', fontSize: '11px' }}
        onClick={() => onBestAlt(facility.type)}
        aria-label={`Find best alternative for ${TYPE_LABELS[facility.type] || facility.type}`}
      >
        ⚡ Best Alternative
      </button>
    </div>
  );
}

export default function WaitTimeDashboard({ t }) {
  const [facilities, setFacilities] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [bestAlt, setBestAlt] = useState(null);
  const [bestLoading, setBestLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');

  const fetchWaitTimes = async () => {
    try {
      const data = await waitTimesAPI.getAll();
      setFacilities(data.facilities);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWaitTimes();
    const interval = setInterval(fetchWaitTimes, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleBestAlt = async (type) => {
    setBestLoading(true);
    setBestAlt(null);
    try {
      const data = await waitTimesAPI.getBest(type);
      setBestAlt({ ...data, type });
    } catch (err) {
      console.error('[WaitTimes] Best alt error:', err.message);
    } finally {
      setBestLoading(false);
    }
  };

  const types = ['all', ...new Set(facilities?.map((f) => f.type) || [])];
  const filtered = activeFilter === 'all' ? facilities : facilities?.filter((f) => f.type === activeFilter);

  // Group by type
  const grouped = {};
  filtered?.forEach((f) => {
    if (!grouped[f.type]) grouped[f.type] = [];
    grouped[f.type].push(f);
  });

  return (
    <div style={{ padding: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
        <h1 className="section-title">{t('waittimes.title')}</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: 'var(--text-muted)' }}>
          <span className="status-dot" aria-hidden="true" />
          Live · 30s
        </div>
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '16px', overflowX: 'auto', paddingBottom: '4px', scrollbarWidth: 'none' }} role="tablist" aria-label="Filter by facility type">
        {types.map((type) => (
          <button
            key={type}
            role="tab"
            aria-selected={activeFilter === type}
            className={`chip ${activeFilter === type ? 'active' : ''}`}
            style={{
              background: activeFilter === type ? 'rgba(66,133,244,0.25)' : undefined,
              flexShrink: 0,
            }}
            onClick={() => setActiveFilter(type)}
          >
            {type !== 'all' && <span aria-hidden="true">{TYPE_ICONS[type] || '📍'}</span>}
            {type === 'all' ? 'All' : TYPE_LABELS[type]}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="card" style={{ marginBottom: '16px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)' }} role="alert">
          <span style={{ color: 'var(--accent-red)' }}>⚠️ {error}</span>
          <button className="btn btn-sm btn-ghost" onClick={fetchWaitTimes} style={{ marginLeft: '8px' }}>{t('common.retry')}</button>
        </div>
      )}

      {/* Best Alternative Modal */}
      {(bestAlt || bestLoading) && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1200, display: 'flex', alignItems: 'flex-end' }}
          onClick={() => setBestAlt(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Best alternative facility"
        >
          <div
            style={{ background: 'var(--bg-secondary)', borderRadius: '20px 20px 0 0', padding: '20px', width: '100%', maxWidth: '480px', margin: '0 auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ width: '40px', height: '4px', background: 'var(--border-subtle)', borderRadius: '2px', margin: '0 auto 16px' }} />
            <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px' }}>
              ⚡ {t('waittimes.best_alt')} — {bestAlt?.type ? TYPE_LABELS[bestAlt.type] : ''}
            </h2>
            {bestLoading && <div className="skeleton" style={{ height: '80px' }} role="status" aria-label="Loading best alternative" />}
            {bestAlt?.best && (
              <>
                <div style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: '12px', padding: '14px', marginBottom: '10px' }}>
                  <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '4px' }}>{bestAlt.best.name}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '24px', fontWeight: 800, color: 'var(--accent-green)', fontFamily: 'var(--font-display)' }}>{bestAlt.best.dynamic_wait}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>min wait (lowest)</span>
                  </div>
                </div>
                {bestAlt.alternatives?.length > 0 && (
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase' }}>Next best</div>
                    {bestAlt.alternatives.map((alt) => (
                      <div key={alt.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: '13px' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>{alt.name}</span>
                        <span style={{ fontWeight: 600, color: getWaitColor(alt.dynamic_wait) }}>{alt.dynamic_wait} min</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
            <button className="btn btn-secondary" style={{ width: '100%', marginTop: '16px' }} onClick={() => setBestAlt(null)}>
              {t('common.close')}
            </button>
          </div>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="wait-time-grid">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="skeleton" style={{ height: '120px' }} role="status" aria-label="Loading" />
          ))}
        </div>
      )}

      {/* Grouped facility cards */}
      {!loading && grouped && Object.entries(grouped).map(([type, items]) => (
        <div key={type} style={{ marginBottom: '20px' }}>
          <h2 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            <span aria-hidden="true">{TYPE_ICONS[type]}</span>
            {TYPE_LABELS[type] || type}
          </h2>
          <div className="wait-time-grid">
            {items.map((f) => (
              <WaitCard key={f.id} facility={f} onBestAlt={handleBestAlt} />
            ))}
          </div>
        </div>
      ))}

      {!loading && !filtered?.length && !error && (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
          No facilities found for this filter.
        </div>
      )}
    </div>
  );
}
