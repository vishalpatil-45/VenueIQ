import { useState } from 'react';
import { crowdAPI, alertsAPI } from '../services/api.js';

const ALERT_TYPES = ['CROWD_SURGE', 'GATE_CLOSED', 'MEDICAL', 'WEATHER', 'FACILITY_ISSUE', 'VIP_MOVEMENT'];
const ZONE_IDS = ['zone_a', 'zone_b', 'zone_c', 'zone_d', 'zone_e', 'zone_f', 'zone_g', 'zone_h'];

export default function AdminPanel({ t }) {
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [toast, setToast] = useState(null);

  // Alert form
  const [alertForm, setAlertForm] = useState({ type: 'CROWD_SURGE', message: '', severity: 'medium', zones: [] });
  const [alertLoading, setAlertLoading] = useState(false);

  // Density form
  const [densityForm, setDensityForm] = useState({ zone: 'zone_a', density: 50 });
  const [densityLoading, setDensityLoading] = useState(false);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (password === 'venueiq2026') {
      setAuthed(true);
      setAuthError('');
    } else {
      setAuthError('Incorrect password');
    }
  };

  const handlePushAlert = async (e) => {
    e.preventDefault();
    if (!alertForm.message) return;
    setAlertLoading(true);
    try {
      await alertsAPI.push(alertForm, password);
      showToast('✅ Alert pushed successfully!');
      setAlertForm((f) => ({ ...f, message: '', zones: [] }));
    } catch (err) {
      showToast(`❌ ${err.message}`, 'error');
    } finally {
      setAlertLoading(false);
    }
  };

  const handleUpdateDensity = async (e) => {
    e.preventDefault();
    setDensityLoading(true);
    try {
      await crowdAPI.updateZone(densityForm.zone, Number(densityForm.density), password);
      showToast(`✅ ${densityForm.zone} updated to ${densityForm.density}%`);
    } catch (err) {
      showToast(`❌ ${err.message}`, 'error');
    } finally {
      setDensityLoading(false);
    }
  };

  const toggleZone = (zone) => {
    setAlertForm((f) => ({
      ...f,
      zones: f.zones.includes(zone) ? f.zones.filter((z) => z !== zone) : [...f.zones, zone],
    }));
  };

  if (!authed) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
        <div className="card" style={{ width: '100%', maxWidth: '360px', padding: '32px', textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }} aria-hidden="true">🔐</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 800, marginBottom: '8px' }}>
            {t('admin.title')}
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '24px' }}>
            VenueIQ Admin — For authorized staff only
          </p>
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="admin-pass">{t('admin.password')}</label>
              <input
                id="admin-pass"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                autoComplete="current-password"
                aria-describedby={authError ? 'auth-error' : undefined}
              />
            </div>
            {authError && (
              <p id="auth-error" style={{ color: 'var(--accent-red)', fontSize: '13px' }} role="alert">{authError}</p>
            )}
            <button type="submit" className="btn btn-primary">
              🔓 {t('admin.enter')}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
      {/* Toast */}
      {toast && (
        <div
          className="toast"
          style={{ background: toast.type === 'error' ? 'rgba(239,68,68,0.2)' : undefined }}
          role="status"
          aria-live="polite"
        >
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '24px' }} aria-hidden="true">🏟️</span>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800 }}>
              VenueIQ {t('admin.title')}
            </h1>
          </div>
          <p style={{ fontSize: '12px', color: 'var(--accent-green)', marginTop: '2px' }}>
            ● Authenticated
          </p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => setAuthed(false)}>
          🔒 Logout
        </button>
      </div>

      {/* Push Alert */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px', fontFamily: 'var(--font-display)' }}>
          🚨 {t('admin.push_alert')}
        </h2>
        <form onSubmit={handlePushAlert} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="alert-type">Alert Type</label>
            <select id="alert-type" className="input select" value={alertForm.type} onChange={(e) => setAlertForm((f) => ({ ...f, type: e.target.value }))}>
              {ALERT_TYPES.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="alert-msg">Message</label>
            <textarea
              id="alert-msg"
              className="input"
              value={alertForm.message}
              onChange={(e) => setAlertForm((f) => ({ ...f, message: e.target.value }))}
              placeholder="Alert message..."
              maxLength={300}
              rows={3}
              style={{ resize: 'vertical' }}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Severity</label>
            <div style={{ display: 'flex', gap: '6px' }}>
              {['low', 'medium', 'high'].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`btn btn-sm ${alertForm.severity === s ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setAlertForm((f) => ({ ...f, severity: s }))}
                  aria-pressed={alertForm.severity === s}
                  style={{ textTransform: 'capitalize' }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Affected Zones</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {ZONE_IDS.map((z) => (
                <button
                  key={z}
                  type="button"
                  className={`chip ${alertForm.zones.includes(z) ? 'active' : ''}`}
                  style={{ background: alertForm.zones.includes(z) ? 'rgba(66,133,244,0.25)' : undefined }}
                  onClick={() => toggleZone(z)}
                  aria-pressed={alertForm.zones.includes(z)}
                >
                  {z.toUpperCase().replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={alertLoading || !alertForm.message} aria-busy={alertLoading}>
            {alertLoading ? 'Pushing...' : '🚨 Push Alert (expires in 30min)'}
          </button>
        </form>
      </div>

      {/* Update Crowd Density */}
      <div className="card">
        <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px', fontFamily: 'var(--font-display)' }}>
          📊 {t('admin.update_density')}
        </h2>
        <form onSubmit={handleUpdateDensity} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="density-zone">Zone</label>
            <select id="density-zone" className="input select" value={densityForm.zone} onChange={(e) => setDensityForm((f) => ({ ...f, zone: e.target.value }))}>
              {ZONE_IDS.map((z) => <option key={z} value={z}>{z.toUpperCase().replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="density-val">
              Density: <strong style={{ color: 'var(--accent-blue)' }}>{densityForm.density}%</strong>
            </label>
            <input
              id="density-val"
              type="range"
              min={0}
              max={100}
              value={densityForm.density}
              onChange={(e) => setDensityForm((f) => ({ ...f, density: Number(e.target.value) }))}
              style={{ width: '100%', accentColor: 'var(--accent-blue)' }}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={densityForm.density}
              aria-label={`Set density to ${densityForm.density}%`}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-muted)' }}>
              <span>0% Empty</span>
              <span>100% Full</span>
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={densityLoading} aria-busy={densityLoading}>
            {densityLoading ? 'Updating...' : '💾 Update Zone Density'}
          </button>
        </form>
      </div>

      <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '11px', color: 'var(--text-muted)' }}>
        VenueIQ Admin · Changes reflect in real-time for all users
      </div>
    </div>
  );
}
