import { useState } from 'react';

// Seat → nearest facility mapping (simplified zone look-up)
const STAND_ZONE_MAP = {
  'North': 'zone_a',
  'East': 'zone_b',
  'South': 'zone_c',
  'West': 'zone_d',
  'VIP': 'zone_e',
  'Pavilion': 'zone_f',
  'Press': 'zone_g',
  'Family': 'zone_h',
};

const ZONE_FACILITIES = {
  zone_a: { restroom: 'Restroom R1 (2 min walk)', food: 'Food Stall F3 (1 min walk)', exit: 'Gate 1 (3 min walk)', medical: 'Medical M1 — Zone C (5 min walk)' },
  zone_b: { restroom: 'Restroom R2 (2 min walk)', food: 'Concession B (3 min walk)', exit: 'Gate 2 (2 min walk)', medical: 'Medical M1 — Zone C (6 min walk)' },
  zone_c: { restroom: 'Restroom R3 (1 min walk)', food: 'Concession A (2 min walk)', exit: 'Gate 3 (1 min walk)', medical: 'Medical M1 (immediate — you are in zone C)' },
  zone_d: { restroom: 'Restroom R4 (2 min walk)', food: 'Food Stall F4 (2 min walk)', exit: 'Gate 4 (3 min walk)', medical: 'Medical M1 — Zone C (5 min walk)' },
  zone_e: { restroom: 'VIP Restroom (1 min walk)', food: 'VIP Food Court (1 min walk)', exit: 'VIP Gate (2 min walk)', medical: 'Medical M1 — Zone C (6 min walk)' },
  zone_f: { restroom: 'Restroom R5 (1 min walk)', food: 'Concession C (1 min walk)', exit: 'Gate 3 (3 min walk)', medical: 'Medical M1 — Zone C (4 min walk)' },
  zone_g: { restroom: 'Restroom R6 (1 min walk)', food: 'Concession C — Zone F (4 min walk)', exit: 'Gate 4 (4 min walk)', medical: 'Medical M1 — Zone C (7 min walk)' },
  zone_h: { restroom: 'Restroom R7 (1 min walk)', food: 'Food Stall F5 (1 min walk)', exit: 'Gate 3 (4 min walk)', medical: 'Medical M1 — Zone C (5 min walk)' },
};

const STANDS = Object.keys(STAND_ZONE_MAP);

export default function SeatNavigator({ t, onNavigate }) {
  const [stand, setStand] = useState('');
  const [row, setRow] = useState('');
  const [seat, setSeat] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleFind = (e) => {
    e.preventDefault();
    if (!stand) { setError('Please select your stand.'); return; }
    if (!row || isNaN(Number(row)) || Number(row) < 1) { setError('Please enter a valid row number.'); return; }
    if (!seat || isNaN(Number(seat)) || Number(seat) < 1) { setError('Please enter a valid seat number.'); return; }
    setError(null);

    const zone = STAND_ZONE_MAP[stand];
    const facilities = ZONE_FACILITIES[zone] || {};

    setResult({
      label: `${stand} Stand — Row ${row}, Seat ${seat}`,
      zone,
      zoneName: `Zone ${zone.slice(-1).toUpperCase()} — ${stand} Stand`,
      ...facilities,
    });
  };

  const facilityRows = result ? [
    { icon: '🚻', label: t('seat.nearest_restroom'), value: result.restroom, dest: 'zone_c' },
    { icon: '🍿', label: t('seat.nearest_food'), value: result.food, dest: 'zone_c' },
    { icon: '🚪', label: t('seat.nearest_exit'), value: result.exit, dest: 'zone_f' },
    { icon: '🏥', label: t('seat.nearest_medical'), value: result.medical, dest: 'zone_c' },
  ] : [];

  return (
    <div style={{ padding: '16px' }}>
      <h1 className="section-title">{t('seat.title')}</h1>
      <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
        Enter your seat details to find nearby facilities and navigate to them.
      </p>

      <form onSubmit={handleFind} style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
        <div className="form-group">
          <label className="form-label" htmlFor="stand-select">{t('seat.stand')}</label>
          <select id="stand-select" className="input select" value={stand} onChange={(e) => { setStand(e.target.value); setResult(null); }} aria-label={t('seat.stand')}>
            <option value="">Select stand...</option>
            {STANDS.map((s) => <option key={s} value={s}>{s} Stand</option>)}
          </select>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="row-input">{t('seat.row')}</label>
            <input
              id="row-input"
              type="number"
              className="input"
              value={row}
              onChange={(e) => { setRow(e.target.value); setResult(null); }}
              placeholder="e.g. 12"
              min="1"
              max="50"
              aria-label={t('seat.row')}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="seat-input">{t('seat.seat')}</label>
            <input
              id="seat-input"
              type="number"
              className="input"
              value={seat}
              onChange={(e) => { setSeat(e.target.value); setResult(null); }}
              placeholder="e.g. 24"
              min="1"
              max="100"
              aria-label={t('seat.seat')}
            />
          </div>
        </div>

        {error && (
          <div style={{ color: 'var(--accent-red)', fontSize: '13px' }} role="alert">{error}</div>
        )}

        <button type="submit" className="btn btn-primary">
          💺 {t('seat.find')}
        </button>
      </form>

      {result && (
        <div style={{ animation: 'fadeIn 0.4s ease' }}>
          <div style={{ background: 'rgba(66,133,244,0.1)', border: '1px solid var(--border-accent)', borderRadius: '12px', padding: '14px', marginBottom: '16px' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '2px' }}>Your Seat</div>
            <div style={{ fontWeight: 700, fontSize: '16px', fontFamily: 'var(--font-display)' }}>{result.label}</div>
            <div style={{ fontSize: '12px', color: 'var(--accent-blue)', marginTop: '2px' }}>{result.zoneName}</div>
          </div>

          <h2 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Nearest Facilities
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {facilityRows.map((row, i) => (
              <div
                key={i}
                style={{
                  background: 'var(--bg-card)', border: '1px solid var(--border-card)',
                  borderRadius: '10px', padding: '12px',
                  display: 'flex', alignItems: 'center', gap: '10px',
                }}
              >
                <span style={{ fontSize: '24px', flexShrink: 0 }} aria-hidden="true">{row.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {row.label}
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 500 }}>{row.value}</div>
                </div>
                <button
                  className="btn btn-sm btn-secondary"
                  onClick={() => onNavigate(result.zone, row.dest)}
                  aria-label={`Navigate to ${row.label}`}
                  style={{ flexShrink: 0 }}
                >
                  🧭 {t('seat.navigate')}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {!result && !error && (
        <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: '48px', marginBottom: '12px' }} aria-hidden="true">💺</div>
          <p style={{ fontSize: '14px' }}>Enter your stand, row, and seat number to discover the nearest restrooms, food stalls, exits, and medical facilities.</p>
        </div>
      )}
    </div>
  );
}
