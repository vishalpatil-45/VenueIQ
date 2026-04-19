import { useState, useEffect, useRef } from 'react';
import { useCrowdData } from '../hooks/useCrowdData.js';
import { getDensityColor, getDensityLabel } from '../utils/crowdColors.js';

// Wankhede-style stadium layout positions (% of container width/height)
const ZONE_POSITIONS = {
  zone_a: { x: 50, y: 10, label: 'A' },
  zone_b: { x: 82, y: 35, label: 'B' },
  zone_c: { x: 50, y: 82, label: 'C' },
  zone_d: { x: 18, y: 35, label: 'D' },
  zone_e: { x: 70, y: 20, label: 'E' },
  zone_f: { x: 70, y: 65, label: 'F' },
  zone_g: { x: 30, y: 20, label: 'G' },
  zone_h: { x: 30, y: 65, label: 'H' },
};

function ZonePopup({ zone, zoneId, onClose }) {
  if (!zone) return null;
  const density = zone.density || 0;
  const color = getDensityColor(density);
  const label = getDensityLabel(density);
  const waitEst = Math.round(density / 10);

  return (
    <div
      style={{
        position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
        justifyContent: 'center', zIndex: 10, padding: '16px',
        background: 'rgba(0,0,0,0.5)',
      }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${zone.name} details`}
    >
      <div
        className="card"
        style={{ width: '100%', maxWidth: '280px', padding: '20px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 700 }}>
            {zone.name || zoneId}
          </h3>
          <button className="btn btn-icon btn-ghost" onClick={onClose} aria-label="Close zone details" style={{ width: '32px', height: '32px' }}>✕</button>
        </div>

        {/* Density bar */}
        <div style={{ marginBottom: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Crowd density</span>
            <span style={{ fontSize: '12px', fontWeight: 700, color }} aria-label={`${density}% full`}>
              {density}% — {label}
            </span>
          </div>
          <div style={{ height: '8px', background: 'var(--bg-elevated)', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${density}%`, background: color, borderRadius: '4px', transition: 'width 0.5s ease' }} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
          <div style={{ background: 'var(--bg-elevated)', borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Capacity</div>
            <div style={{ fontSize: '16px', fontWeight: 700 }}>{(zone.capacity || 0).toLocaleString()}</div>
          </div>
          <div style={{ background: 'var(--bg-elevated)', borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Est. wait</div>
            <div style={{ fontSize: '16px', fontWeight: 700, color: waitEst <= 3 ? 'var(--accent-green)' : waitEst <= 8 ? 'var(--accent-amber)' : 'var(--accent-red)' }}>
              {waitEst} min
            </div>
          </div>
        </div>

        {zone.open_facilities?.length > 0 && (
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Open Facilities
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {zone.open_facilities.map((f, i) => (
                <span key={i} className="badge badge-blue">{f}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CrowdHeatmap({ t }) {
  const { zones, loading, lastUpdated } = useCrowdData();
  const [selectedZone, setSelectedZone] = useState(null);
  const containerRef = useRef(null);

  return (
    <div style={{ padding: '16px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div>
          <h1 className="section-title" style={{ marginBottom: '2px' }}>{t('heatmap.title')}</h1>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span className="status-dot" aria-hidden="true" />
            {t('common.live')} · {t('heatmap.auto_refresh')}
            {lastUpdated && ` · Updated ${new Date(lastUpdated).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: '16px', marginBottom: '16px', flexWrap: 'wrap' }} role="list" aria-label="Density legend">
        {[
          { label: t('heatmap.legend_low'), color: 'var(--accent-green)' },
          { label: t('heatmap.legend_mod'), color: 'var(--accent-amber)' },
          { label: t('heatmap.legend_high'), color: 'var(--accent-red)' },
        ].map((item) => (
          <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)' }} role="listitem">
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: item.color, display: 'inline-block', flexShrink: 0 }} aria-hidden="true" />
            {item.label}
          </div>
        ))}
      </div>

      {/* Heatmap */}
      <div
        ref={containerRef}
        className="map-container"
        style={{ position: 'relative', paddingBottom: '90%', background: 'var(--bg-secondary)' }}
        aria-label="Wankhede Stadium crowd heatmap"
      >
        {/* Static stadium illustration */}
        <div style={{
          position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
          pointerEvents: 'none',
        }}>
          {/* Outer boundary */}
          <div style={{
            width: '75%', height: '75%', borderRadius: '50%',
            border: '2px solid rgba(255,255,255,0.05)',
            background: 'rgba(255,255,255,0.02)',
          }} />
          {/* Field */}
          <div style={{
            position: 'absolute', width: '35%', height: '35%',
            borderRadius: '50%', background: 'rgba(34, 197, 94, 0.08)',
            border: '1px solid rgba(34, 197, 94, 0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{ fontSize: '28px' }} aria-hidden="true">🏏</span>
          </div>
        </div>

        {/* Loading overlays */}
        {loading && (
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: '12px',
            background: 'rgba(15, 17, 23, 0.7)', zIndex: 5,
          }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '50%', border: '3px solid var(--accent-blue)', borderTopColor: 'transparent', animation: 'spin 0.8s linear infinite' }} role="status" aria-label="Loading crowd data" />
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{t('common.loading')}</span>
          </div>
        )}

        {/* Zone circles */}
        {zones && Object.entries(ZONE_POSITIONS).map(([zoneId, pos]) => {
          const zone = zones[zoneId];
          const density = zone?.density || 0;
          const color = getDensityColor(density, 0.7);
          const pulseClass = density > 70 ? 'pulse-high' : density > 40 ? 'pulse-medium' : '';

          return (
            <button
              key={zoneId}
              className={`zone-circle ${pulseClass}`}
              style={{
                left: `${pos.x}%`, top: `${pos.y}%`,
                transform: 'translate(-50%, -50%)',
                width: '52px', height: '52px',
                background: getDensityColor(density, 0.2),
                border: `2px solid ${getDensityColor(density)}`,
                flexDirection: 'column', gap: '1px',
                pointerEvents: 'all',
              }}
              onClick={() => setSelectedZone(zoneId)}
              aria-label={`Zone ${pos.label}: ${density}% crowd density — ${getDensityLabel(density)}`}
            >
              <span style={{ fontSize: '14px', fontWeight: 700, color: getDensityColor(density), lineHeight: 1 }}>
                {pos.label}
              </span>
              <span style={{ fontSize: '10px', color, lineHeight: 1 }}>
                {density}%
              </span>
            </button>
          );
        })}

        {/* Zone popup */}
        {selectedZone && zones && (
          <ZonePopup
            zone={zones[selectedZone]}
            zoneId={selectedZone}
            onClose={() => setSelectedZone(null)}
          />
        )}
      </div>

      {/* Tip */}
      <p style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center', marginTop: '8px' }}>
        {t('heatmap.click_zone')}
      </p>

      {/* Zone list for screen readers */}
      <div style={{ marginTop: '20px' }}>
        <h2 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          All Zones
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {zones && Object.entries(zones).map(([id, zone]) => {
            const density = zone.density || 0;
            const color = getDensityColor(density);
            return (
              <button
                key={id}
                className="card"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', cursor: 'pointer', textAlign: 'left' }}
                onClick={() => setSelectedZone(id)}
                aria-label={`${zone.name}: ${density}% full — ${getDensityLabel(density)}`}
              >
                <span style={{ fontSize: '13px', fontWeight: 500 }}>{zone.name}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '80px', height: '6px', background: 'var(--bg-elevated)', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${density}%`, background: color, borderRadius: '3px' }} />
                  </div>
                  <span style={{ fontSize: '12px', fontWeight: 600, color, minWidth: '36px' }}>{density}%</span>
                </div>
              </button>
            );
          })}
          {loading && [1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: '48px' }} />
          ))}
        </div>
      </div>
    </div>
  );
}
