import { useState, useRef, useEffect } from 'react';
import { lostFoundAPI } from '../services/api.js';
import { useSpeech } from '../hooks/useSpeech.js';
import { timeAgo } from '../utils/timeUtils.js';

// QR Code generation via Data URL approach (lightweight)
function generateQRUrl(text) {
  const encoded = encodeURIComponent(text);
  return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encoded}`;
}

export default function LostAndFound({ t }) {
  const [tab, setTab] = useState('search'); // search | report | items
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState(null);
  const [items, setItems] = useState([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [reportForm, setReportForm] = useState({ description: '', location: '', contact: '', status: 'lost' });
  const [reporting, setReporting] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(null);
  const [error, setError] = useState(null);
  const { isListening, transcript, supported, startListening, stopListening } = useSpeech();

  // Inject voice transcript into search
  useEffect(() => {
    if (transcript) setSearchQuery(transcript);
  }, [transcript]);

  const fetchItems = async () => {
    setItemsLoading(true);
    try {
      const data = await lostFoundAPI.getAll();
      setItems(data.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setItemsLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'items') fetchItems();
  }, [tab]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (searchQuery.length < 3) { setError('Please describe your item in at least 3 characters.'); return; }
    setSearching(true);
    setError(null);
    setSearchResults(null);
    try {
      const data = await lostFoundAPI.search(searchQuery);
      setSearchResults(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    if (!reportForm.description || !reportForm.location) { setError('Description and location are required.'); return; }
    setReporting(true);
    setError(null);
    try {
      const data = await lostFoundAPI.report(reportForm);
      setReportSuccess(data.item);
      setReportForm({ description: '', location: '', contact: '', status: 'lost' });
    } catch (err) {
      setError(err.message);
    } finally {
      setReporting(false);
    }
  };

  return (
    <div style={{ padding: '16px' }}>
      <h1 className="section-title">{t('lostfound.title')}</h1>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '16px' }} role="tablist">
        {[
          { id: 'search', label: '🔍 Search', ariaLabel: 'Search for lost item' },
          { id: 'report', label: '📝 Report', ariaLabel: 'Report lost or found item' },
          { id: 'items', label: '📋 All Items', ariaLabel: 'View all lost items' },
        ].map((tab_) => (
          <button
            key={tab_.id}
            role="tab"
            aria-selected={tab === tab_.id}
            aria-label={tab_.ariaLabel}
            className={`btn btn-sm ${tab === tab_.id ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => { setTab(tab_.id); setError(null); setSearchResults(null); setReportSuccess(null); }}
          >
            {tab_.label}
          </button>
        ))}
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '10px', padding: '10px 14px', marginBottom: '12px', fontSize: '13px', color: 'var(--accent-red)' }} role="alert">
          ⚠️ {error}
          <button className="btn btn-sm btn-ghost" onClick={() => setError(null)} style={{ marginLeft: '8px' }}>✕</button>
        </div>
      )}

      {/* SEARCH TAB */}
      {tab === 'search' && (
        <div>
          <form onSubmit={handleSearch} style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="search-query">{t('lostfound.describe')}</label>
              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  id="search-query"
                  className="input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g. blue water bottle in Zone C..."
                  maxLength={200}
                  aria-label={t('lostfound.describe')}
                />
                {supported.stt && (
                  <button
                    type="button"
                    className={`btn btn-icon ${isListening ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={isListening ? stopListening : startListening}
                    aria-label={isListening ? 'Stop listening' : 'Voice input'}
                    aria-pressed={isListening}
                  >
                    <span aria-hidden="true">{isListening ? '🔴' : '🎤'}</span>
                  </button>
                )}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                💡 Tip: Include color, brand, and where you last had it for best results
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={searching || searchQuery.length < 3} aria-busy={searching}>
              {searching ? (
                <><span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⟳</span> Searching AI...</>
              ) : `🔍 ${t('lostfound.search')}`}
            </button>
          </form>

          {searchResults && (
            <div style={{ animation: 'fadeIn 0.4s ease' }}>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                Found <strong>{searchResults.matches.length}</strong> potential match{searchResults.matches.length !== 1 ? 'es' : ''} for "{searchResults.searchQuery}"
                {searchResults.extracted?.item_type && (
                  <span style={{ marginLeft: '6px', fontSize: '11px', color: 'var(--text-muted)' }}>
                    (Detected: {searchResults.extracted.item_type}{searchResults.extracted.color ? `, ${searchResults.extracted.color}` : ''})
                  </span>
                )}
              </div>

              {searchResults.matches.length === 0 && (
                <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: '36px', marginBottom: '8px' }} aria-hidden="true">😔</div>
                  <p>No matches found yet. Please visit the <strong>Lost & Found desk at Gate 3</strong> or check back later.</p>
                </div>
              )}

              {searchResults.matches.map((item) => (
                <div
                  key={item.id}
                  style={{
                    background: 'var(--bg-card)', border: '1px solid var(--border-card)',
                    borderRadius: '10px', padding: '14px', marginBottom: '8px',
                  }}
                  aria-label={`Match: ${item.description}, confidence ${item.confidence}%`}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '4px' }}>{item.description}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        📍 {item.location} · 🕐 {item.time} · {timeAgo(item.timestamp)}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{
                        fontSize: '18px', fontWeight: 800, fontFamily: 'var(--font-display)',
                        color: item.confidence > 60 ? 'var(--accent-green)' : item.confidence > 30 ? 'var(--accent-amber)' : 'var(--accent-red)',
                      }}>
                        {item.confidence}%
                      </div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>match</div>
                    </div>
                  </div>
                  {item.status === 'found' && (
                    <div style={{ marginTop: '8px', padding: '6px 10px', background: 'rgba(34,197,94,0.1)', borderRadius: '6px', fontSize: '12px', color: 'var(--accent-green)' }}>
                      ✅ {t('lostfound.status_found')}: {item.contact}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* REPORT TAB */}
      {tab === 'report' && (
        <div>
          {reportSuccess ? (
            <div style={{ animation: 'fadeIn 0.4s ease' }}>
              <div style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: '12px', padding: '20px', marginBottom: '16px', textAlign: 'center' }}>
                <div style={{ fontSize: '36px', marginBottom: '8px' }} aria-hidden="true">✅</div>
                <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--accent-green)', marginBottom: '4px' }}>Report Submitted!</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Reference ID: <strong style={{ color: 'var(--text-primary)' }}>{reportSuccess.id}</strong></div>
              </div>

              {/* QR Code for the report */}
              <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Scan QR to share report</div>
                <img
                  src={generateQRUrl(`VenueIQ Lost Item Report\nID: ${reportSuccess.id}\nItem: ${reportSuccess.description}\nLocation: ${reportSuccess.location}\nTime: ${new Date(reportSuccess.timestamp).toLocaleTimeString('en-IN')}`)}
                  alt={`QR code for lost item report ${reportSuccess.id}`}
                  style={{ borderRadius: '8px', border: '4px solid white' }}
                  width={150}
                  height={150}
                />
              </div>

              <button className="btn btn-secondary" style={{ width: '100%' }} onClick={() => setReportSuccess(null)}>
                Report Another Item
              </button>
            </div>
          ) : (
            <form onSubmit={handleReport} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="report-status">Status</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {['lost', 'found'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`btn btn-sm ${reportForm.status === s ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setReportForm((f) => ({ ...f, status: s }))}
                      aria-pressed={reportForm.status === s}
                    >
                      {s === 'lost' ? '😢 Lost' : '😊 Found'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="report-desc">{t('lostfound.describe')}</label>
                <textarea
                  id="report-desc"
                  className="input"
                  value={reportForm.description}
                  onChange={(e) => setReportForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Blue bottle, Nike bag, iPhone, glasses..."
                  maxLength={200}
                  rows={3}
                  style={{ resize: 'vertical' }}
                  aria-required="true"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="report-location">Location last seen</label>
                <input
                  id="report-location"
                  className="input"
                  value={reportForm.location}
                  onChange={(e) => setReportForm((f) => ({ ...f, location: e.target.value }))}
                  placeholder="Zone C, Row 14..."
                  maxLength={100}
                  aria-required="true"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="report-contact">Contact number (optional)</label>
                <input
                  id="report-contact"
                  className="input"
                  type="tel"
                  value={reportForm.contact}
                  onChange={(e) => setReportForm((f) => ({ ...f, contact: e.target.value }))}
                  placeholder="+91 98765 43210"
                  maxLength={20}
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={reporting} aria-busy={reporting}>
                {reporting ? 'Submitting...' : `📝 ${t('lostfound.report')}`}
              </button>
            </form>
          )}
        </div>
      )}

      {/* ALL ITEMS TAB */}
      {tab === 'items' && (
        <div>
          {itemsLoading && [1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: '80px', marginBottom: '8px' }} role="status" aria-label="Loading" />)}
          {!itemsLoading && items.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No lost items reported yet.</div>
          )}
          {items.map((item) => (
            <div
              key={item.id}
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)', borderRadius: '10px', padding: '14px', marginBottom: '8px' }}
              aria-label={`${item.status} item: ${item.description}`}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '4px' }}>{item.description}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>📍 {item.location} · 🕐 {item.time}</div>
                  {item.contact && <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>📞 {item.contact}</div>}
                </div>
                <span
                  className={`badge ${item.status === 'found' ? 'badge-green' : 'badge-amber'}`}
                  style={{ flexShrink: 0 }}
                >
                  {item.status === 'found' ? '✅ Found' : '❓ Lost'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
