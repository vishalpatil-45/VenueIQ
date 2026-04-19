import { useState, useEffect, useRef, useCallback } from 'react';
import { subscribeToPath } from '../services/firebase.js';

/**
 * Hook: subscribe to a Firebase Realtime Database path.
 */
export function useFirebaseData(path, fallback = null) {
  const [data, setData] = useState(fallback);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!path) return;

    const unsubscribe = subscribeToPath(path, (val) => {
      setData(val ?? fallback);
      setLoading(false);
      setError(null);
    });

    return unsubscribe;
  }, [path]);

  return { data, loading, error };
}

/**
 * Hook: real-time alerts from Firebase.
 */
export function useAlerts() {
  const { data, loading, error } = useFirebaseData('venueiq/alerts', {});
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    if (!data) return;
    const now = Date.now();
    const activeAlerts = Object.entries(data)
      .filter(([, a]) => !a.expires_at || a.expires_at > now)
      .map(([id, a]) => ({ id, ...a }))
      .sort((a, b) => {
        const order = { high: 0, medium: 1, low: 2 };
        return (order[a.severity] ?? 3) - (order[b.severity] ?? 3);
      });
    setAlerts(activeAlerts);
  }, [data]);

  return { alerts, loading, error };
}

/**
 * Hook: event schedule from Firebase.
 */
export function useEventSchedule() {
  const { data, loading } = useFirebaseData('venueiq/event_schedule', {});
  const events = data
    ? Object.entries(data).map(([id, e]) => ({ id, ...e })).sort((a, b) => a.time.localeCompare(b.time))
    : [];
  return { events, loading };
}

/**
 * Hook: notifications from Firebase.
 */
export function useNotifications() {
  const { data } = useFirebaseData('venueiq/notifications', {});
  const [unreadCount, setUnreadCount] = useState(0);
  const readIds = useRef(new Set(JSON.parse(localStorage.getItem('venueiq_read_notifs') || '[]')));

  const notifications = data
    ? Object.entries(data).map(([id, n]) => ({ id, ...n, read: readIds.current.has(id) }))
    : [];

  useEffect(() => {
    setUnreadCount(notifications.filter((n) => !n.read).length);
  }, [notifications.length]);

  const markRead = useCallback((id) => {
    readIds.current.add(id);
    localStorage.setItem('venueiq_read_notifs', JSON.stringify([...readIds.current]));
    setUnreadCount((c) => Math.max(0, c - 1));
  }, []);

  const markAllRead = useCallback(() => {
    notifications.forEach((n) => readIds.current.add(n.id));
    localStorage.setItem('venueiq_read_notifs', JSON.stringify([...readIds.current]));
    setUnreadCount(0);
  }, [notifications]);

  return { notifications, unreadCount, markRead, markAllRead };
}
