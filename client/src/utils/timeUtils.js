/**
 * Format a time string (HH:MM) to 12h format with AM/PM.
 */
export function formatTime12h(timeStr) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Get current IST time as HH:MM string.
 */
export function currentISTTime() {
  return new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

/**
 * Get current IST date as YYYY-MM-DD.
 */
export function currentISTDate() {
  return new Date().toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).split('/').reverse().join('-');
}

/**
 * Determine if a schedule event has passed, is current, or is upcoming.
 * @param {string} eventTime - "HH:MM"
 * @param {string} nextTime - "HH:MM" or null
 */
export function getEventStatus(eventTime, nextTime = null) {
  const now = currentISTTime();
  if (eventTime <= now && (!nextTime || nextTime > now)) return 'active';
  if (eventTime < now) return 'completed';
  return 'upcoming';
}

/**
 * Countdown in minutes to a given HH:MM time.
 * Returns null if time has passed.
 */
export function minutesUntil(timeStr) {
  const now = new Date();
  const [h, m] = timeStr.split(':').map(Number);
  const target = new Date(now);
  target.setHours(h, m, 0, 0);
  const diff = Math.round((target - now) / 60000);
  return diff > 0 ? diff : null;
}

/**
 * Format countdown as "Xh Ym" or "Ym".
 */
export function formatCountdown(minutes) {
  if (!minutes) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

/**
 * Format a Firebase timestamp to "HH:MM" or relative time.
 */
export function formatTimestamp(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

/**
 * Time ago from timestamp.
 */
export function timeAgo(ts) {
  const diff = Math.round((Date.now() - ts) / 60000);
  if (diff < 1) return 'just now';
  if (diff < 60) return `${diff}m ago`;
  return `${Math.floor(diff / 60)}h ago`;
}
