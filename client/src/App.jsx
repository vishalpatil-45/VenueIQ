import { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import { signInAnon } from './services/firebase.js';
import { useAlerts } from './hooks/useFirebase.js';
import { useNotifications } from './hooks/useFirebase.js';

// Lazy-load heavy components
const ChatAssistant = lazy(() => import('./components/ChatAssistant.jsx'));
const CrowdHeatmap = lazy(() => import('./components/CrowdHeatmap.jsx'));
const RoutingEngine = lazy(() => import('./components/RoutingEngine.jsx'));
const WaitTimeDashboard = lazy(() => import('./components/WaitTimeDashboard.jsx'));
const EventTimeline = lazy(() => import('./components/EventTimeline.jsx'));
const SurgePrediction = lazy(() => import('./components/SurgePrediction.jsx'));
const LostAndFound = lazy(() => import('./components/LostAndFound.jsx'));
const SeatNavigator = lazy(() => import('./components/SeatNavigator.jsx'));
const NotificationCenter = lazy(() => import('./components/NotificationCenter.jsx'));
const AdminPanel = lazy(() => import('./components/AdminPanel.jsx'));

import AlertsBanner from './components/AlertsBanner.jsx';
import AccessibilityToggle from './components/AccessibilityToggle.jsx';

// i18n
import en from './i18n/en.json';
import hi from './i18n/hi.json';
import mr from './i18n/mr.json';

const TRANSLATIONS = { en, hi, mr };
const BROWSER_LANG = navigator.language?.startsWith('hi') ? 'hi'
  : navigator.language?.startsWith('mr') ? 'mr' : 'en';

const NAV_ITEMS = [
  { id: 'home', icon: '🤖', labelKey: 'home' },
  { id: 'map', icon: '🗺️', labelKey: 'map' },
  { id: 'routes', icon: '🧭', labelKey: 'routes' },
  { id: 'schedule', icon: '📅', labelKey: 'schedule' },
  { id: 'more', icon: '⋯', labelKey: 'more' },
];

const MORE_ITEMS = [
  { id: 'waittimes', icon: '⏱️', label: 'Wait Times' },
  { id: 'surge', icon: '📈', label: 'Surge Forecast' },
  { id: 'seat', icon: '💺', label: 'Seat Navigator' },
  { id: 'lostfound', icon: '🔍', label: 'Lost & Found' },
  { id: 'notifications', icon: '🔔', label: 'Notifications' },
];

function PageLoader() {
  return (
    <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {[1, 2, 3].map((i) => (
        <div key={i} className="skeleton" style={{ height: '80px', borderRadius: '12px' }} role="status" aria-label="Loading" />
      ))}
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [activePage, setActivePage] = useState(null); // sub-page from "more"
  const [language, setLanguage] = useState(BROWSER_LANG);
  const [accessibilityMode, setAccessibilityMode] = useState(
    localStorage.getItem('venueiq_a11y') === 'true'
  );
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [isAdminRoute, setIsAdminRoute] = useState(window.location.pathname === '/admin');

  const t = useCallback((key) => {
    const keys = key.split('.');
    let val = TRANSLATIONS[language] || TRANSLATIONS.en;
    for (const k of keys) {
      val = val?.[k];
      if (val === undefined) break;
    }
    return val ?? key;
  }, [language]);

  const { alerts } = useAlerts();
  const { unreadCount } = useNotifications();

  // Firebase anonymous auth
  useEffect(() => {
    signInAnon().catch(() => {});
  }, []);

  // Apply accessibility mode to root
  useEffect(() => {
    document.documentElement.classList.toggle('accessibility-mode', accessibilityMode);
    localStorage.setItem('venueiq_a11y', String(accessibilityMode));
  }, [accessibilityMode]);

  // Handle /admin route
  useEffect(() => {
    const handlePopState = () => setIsAdminRoute(window.location.pathname === '/admin');
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleNavClick = (id) => {
    if (id === 'more') {
      setShowMoreMenu(true);
      return;
    }
    setActiveTab(id);
    setActivePage(null);
    setShowMoreMenu(false);
  };

  const handleMoreItem = (id) => {
    setActivePage(id);
    setShowMoreMenu(false);
  };

  const currentPage = activePage || activeTab;

  if (isAdminRoute) {
    return (
      <Suspense fallback={<PageLoader />}>
        <AdminPanel t={t} language={language} />
      </Suspense>
    );
  }

  return (
    <div className={accessibilityMode ? 'accessibility-mode' : ''}>
      {/* Header */}
      <header className="header" role="banner">
        <a href="/" className="header-logo" aria-label="VenueIQ Home">
          <span className="header-logo-icon" aria-hidden="true">🏟️</span>
          <span className="header-logo-text">VenueIQ</span>
        </a>

        <div className="header-controls">
          {/* Language Switcher */}
          <select
            className="input select"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            style={{ width: 'auto', padding: '6px 30px 6px 10px', fontSize: '12px', minHeight: '36px' }}
            aria-label="Select language"
          >
            <option value="en">EN</option>
            <option value="hi">हिं</option>
            <option value="mr">मराठी</option>
          </select>

          {/* Accessibility Toggle */}
          <AccessibilityToggle
            enabled={accessibilityMode}
            onToggle={() => setAccessibilityMode((v) => !v)}
            t={t}
          />

          {/* Notifications Bell */}
          <button
            className="btn btn-icon btn-ghost"
            onClick={() => setShowNotifications(true)}
            aria-label={`${t('header.notifications')} — ${unreadCount} unread`}
            style={{ position: 'relative' }}
          >
            🔔
            {unreadCount > 0 && (
              <span className="notif-badge" aria-hidden="true">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>
        </div>
      </header>

      {/* Alerts Banner */}
      {alerts.length > 0 && <AlertsBanner alerts={alerts} t={t} />}

      {/* Main Content */}
      <main id="main-content" className="page-content" tabIndex={-1}>
        <Suspense fallback={<PageLoader />}>
          {currentPage === 'home' && <ChatAssistant t={t} language={language} accessibilityMode={accessibilityMode} />}
          {currentPage === 'map' && <CrowdHeatmap t={t} />}
          {currentPage === 'routes' && <RoutingEngine t={t} />}
          {currentPage === 'schedule' && <EventTimeline t={t} />}
          {currentPage === 'waittimes' && <WaitTimeDashboard t={t} />}
          {currentPage === 'surge' && <SurgePrediction t={t} />}
          {currentPage === 'seat' && <SeatNavigator t={t} onNavigate={(from, to) => {
            handleMoreItem(null);
            setActiveTab('routes');
            // Route pre-fill handled via localStorage
            localStorage.setItem('venueiq_route_prefill', JSON.stringify({ from, to }));
          }} />}
          {currentPage === 'lostfound' && <LostAndFound t={t} />}
        </Suspense>
      </main>

      {/* Bottom Navigation */}
      <nav className="bottom-nav" role="navigation" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            className={`bottom-nav-item ${activeTab === item.id && !activePage ? 'active' : ''}`}
            onClick={() => handleNavClick(item.id)}
            aria-label={t(`nav.${item.labelKey}`)}
            aria-current={activeTab === item.id && !activePage ? 'page' : undefined}
          >
            <span className="bottom-nav-icon" aria-hidden="true">{item.icon}</span>
            <span className="bottom-nav-label">{t(`nav.${item.labelKey}`)}</span>
          </button>
        ))}
      </nav>

      {/* More Menu Drawer */}
      {showMoreMenu && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 1100,
            background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          }}
          onClick={() => setShowMoreMenu(false)}
          role="dialog"
          aria-modal="true"
          aria-label="More options"
        >
          <div
            style={{
              position: 'absolute', bottom: 'calc(68px + env(safe-area-inset-bottom, 0px))',
              left: 0, right: 0,
              background: 'var(--bg-secondary)',
              borderTop: '1px solid var(--border-subtle)',
              borderRadius: '20px 20px 0 0',
              padding: '12px 0 16px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ width: '40px', height: '4px', background: 'var(--border-subtle)', borderRadius: '2px', margin: '0 auto 12px' }} />
            {MORE_ITEMS.map((item) => (
              <button
                key={item.id}
                className={`btn btn-ghost ${activePage === item.id ? 'active' : ''}`}
                onClick={() => handleMoreItem(item.id)}
                style={{
                  width: '100%', justifyContent: 'flex-start', gap: '12px',
                  padding: '14px 20px', borderRadius: 0,
                  background: activePage === item.id ? 'var(--bg-elevated)' : 'transparent',
                  color: activePage === item.id ? 'var(--accent-blue-light)' : 'var(--text-primary)',
                  border: 'none',
                }}
                aria-current={activePage === item.id ? 'page' : undefined}
              >
                <span style={{ fontSize: '20px' }}>{item.icon}</span>
                <span style={{ fontSize: '15px', fontWeight: 500 }}>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Notification Center */}
      {showNotifications && (
        <Suspense fallback={null}>
          <NotificationCenter
            t={t}
            onClose={() => setShowNotifications(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
