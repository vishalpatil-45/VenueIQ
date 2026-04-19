import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getDatabase } from 'firebase-admin/database';

// ── Initialize Firebase Admin SDK ─────────────────────────────────────────────
function initFirebase() {
  if (getApps().length > 0) return;

  const config = {
    databaseURL: process.env.FIREBASE_DATABASE_URL,
  };

  // Use service account if available, otherwise use application default credentials
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    config.credential = cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT));
  } else if (process.env.FIREBASE_PROJECT_ID) {
    // For Cloud Run with Workload Identity or emulator
    config.projectId = process.env.FIREBASE_PROJECT_ID;
  }

  initializeApp(config);
  console.log('[Firebase] Admin SDK initialized');
}

initFirebase();

export function getDB() {
  return getDatabase();
}

// ── Seed Data ─────────────────────────────────────────────────────────────────
const SEED_DATA = {
  crowd_zones: {
    zone_a: { density: 45, capacity: 2000, name: 'Zone A — North Stand', open_facilities: ['Restroom R1', 'Food Stall F3', 'ATM'] },
    zone_b: { density: 78, capacity: 1500, name: 'Zone B — East Stand', open_facilities: ['Restroom R2'] },
    zone_c: { density: 28, capacity: 1800, name: 'Zone C — South Stand', open_facilities: ['Food Stall F1', 'Medical M1', 'Restroom R3'] },
    zone_d: { density: 62, capacity: 2200, name: 'Zone D — West Stand', open_facilities: ['Restroom R4', 'Food Stall F4'] },
    zone_e: { density: 85, capacity: 1200, name: 'Zone E — VIP Lounge', open_facilities: ['VIP Restroom', 'VIP Food Court'] },
    zone_f: { density: 33, capacity: 1600, name: 'Zone F — Pavilion End', open_facilities: ['Food Stall F2', 'Merchandise Store', 'Restroom R5'] },
    zone_g: { density: 55, capacity: 1900, name: 'Zone G — Media Stand', open_facilities: ['Restroom R6', 'Press Box'] },
    zone_h: { density: 19, capacity: 1400, name: 'Zone H — Family Section', open_facilities: ['Restroom R7', 'Kids Zone', 'Food Stall F5'] },
  },
  wait_times: {
    concession_a: { wait_minutes: 6, name: 'Concession A — South Wing', type: 'food', zone: 'zone_c' },
    concession_b: { wait_minutes: 12, name: 'Concession B — East Wing', type: 'food', zone: 'zone_b' },
    concession_c: { wait_minutes: 3, name: 'Concession C — Pavilion', type: 'food', zone: 'zone_f' },
    restroom_north: { wait_minutes: 4, name: 'Restroom — North Entrance', type: 'restroom', zone: 'zone_a' },
    restroom_south: { wait_minutes: 2, name: 'Restroom — South Entrance', type: 'restroom', zone: 'zone_c' },
    restroom_east: { wait_minutes: 9, name: 'Restroom — East Stand', type: 'restroom', zone: 'zone_b' },
    restroom_west: { wait_minutes: 5, name: 'Restroom — West Stand', type: 'restroom', zone: 'zone_d' },
    medical_aid: { wait_minutes: 1, name: 'Medical Aid Station', type: 'medical', zone: 'zone_c' },
    merchandise: { wait_minutes: 8, name: 'Merchandise Store', type: 'shop', zone: 'zone_f' },
    gate_1: { wait_minutes: 11, name: 'Main Exit — Gate 1', type: 'exit', zone: 'zone_a' },
    gate_2: { wait_minutes: 7, name: 'Main Exit — Gate 2', type: 'exit', zone: 'zone_b' },
    gate_3: { wait_minutes: 3, name: 'Main Exit — Gate 3', type: 'exit', zone: 'zone_f' },
    gate_4: { wait_minutes: 5, name: 'Main Exit — Gate 4', type: 'exit', zone: 'zone_g' },
  },
  lost_items: {
    item_001: { description: 'Blue Yeti water bottle', color: 'blue', location: 'Zone C', time: '14:30', status: 'lost', contact: '', timestamp: Date.now() - 3600000 },
    item_002: { description: 'Black leather wallet', color: 'black', location: 'Zone A — Row 12', time: '13:45', status: 'lost', contact: '', timestamp: Date.now() - 5400000 },
    item_003: { description: 'Pink kids hat — Disney', color: 'pink', location: 'Zone H — Family Section', time: '15:10', status: 'lost', contact: '', timestamp: Date.now() - 1800000 },
    item_004: { description: 'Prescription glasses in brown case', color: 'brown', location: 'Zone F — Row 4', time: '14:00', status: 'found', contact: 'Gate 3 Lost & Found', timestamp: Date.now() - 7200000 },
    item_005: { description: 'iPhone 15 Pro — Space Black', color: 'black', location: 'Zone E — VIP', time: '15:30', status: 'lost', contact: '', timestamp: Date.now() - 900000 },
  },
  event_schedule: {
    e1: { title: 'Gates Open', time: '12:00', milestone: true, crowd_prediction: 20 },
    e2: { title: 'Ground Staff Practice', time: '13:00', milestone: false, crowd_prediction: 35 },
    e3: { title: 'Toss', time: '14:00', milestone: true, crowd_prediction: 60 },
    e4: { title: 'Match Start', time: '14:30', milestone: true, crowd_prediction: 85 },
    e5: { title: 'Drinks Break (P1)', time: '15:45', milestone: false, crowd_prediction: 70 },
    e6: { title: 'Innings Break', time: '16:30', milestone: true, crowd_prediction: 90 },
    e7: { title: 'Second Innings Begin', time: '17:15', milestone: true, crowd_prediction: 88 },
    e8: { title: 'Drinks Break (P2)', time: '18:10', milestone: false, crowd_prediction: 75 },
    e9: { title: 'Match End', time: '19:30', milestone: true, crowd_prediction: 95 },
    e10: { title: 'Prize Ceremony', time: '19:45', milestone: true, crowd_prediction: 90 },
    e11: { title: 'Post-Match Press', time: '20:30', milestone: false, crowd_prediction: 40 },
    e12: { title: 'Venue Clear', time: '21:30', milestone: true, crowd_prediction: 10 },
  },
};

/**
 * Seed Firebase with demo data if not already seeded.
 */
export async function seedFirebase() {
  const db = getDB();
  const rootRef = db.ref('venueiq');

  try {
    const now = Date.now();
    const alertsData = {
      alert_001: {
        type: 'CROWD_SURGE',
        message: 'Zone B is approaching capacity. Please use alternate exits via Zone C or Zone D.',
        severity: 'high',
        zones: ['zone_b'],
        timestamp: now - 600000,
        expires_at: now + 1200000,
      },
      alert_002: {
        type: 'FACILITY_ISSUE',
        message: 'Restroom R2 temporarily closed for maintenance. Use Zone A or Zone C restrooms.',
        severity: 'medium',
        zones: ['zone_b'],
        timestamp: now - 300000,
        expires_at: now + 1500000,
      },
      alert_003: {
        type: 'WEATHER',
        message: 'Light drizzle expected at 17:00. Covered stands in Zone A, C, F recommended.',
        severity: 'low',
        zones: ['zone_a', 'zone_b', 'zone_c', 'zone_d', 'zone_e', 'zone_f', 'zone_g', 'zone_h'],
        timestamp: now,
        expires_at: now + 1800000,
      },
    };

    await rootRef.set({
      ...SEED_DATA,
      alerts: alertsData,
      notifications: {},
      meta: {
        stadium: 'Wankhede Stadium, Mumbai',
        event: 'IPL 2026 — Mumbai Indians vs Chennai Super Kings',
        date: new Date().toISOString().split('T')[0],
        seeded_at: now,
      },
    });

    console.log('[Firebase] Demo data seeded successfully');
  } catch (err) {
    console.error('[Firebase] Seed failed:', err.message);
  }
}

// ── CRUD Helpers ───────────────────────────────────────────────────────────────
export async function getCrowdZones() {
  const snap = await getDB().ref('venueiq/crowd_zones').once('value');
  return snap.val() || {};
}

export async function getAlerts() {
  const snap = await getDB().ref('venueiq/alerts').once('value');
  const all = snap.val() || {};
  const now = Date.now();
  // Filter expired alerts
  return Object.entries(all)
    .filter(([, a]) => !a.expires_at || a.expires_at > now)
    .reduce((acc, [k, v]) => ({ ...acc, [k]: v }), {});
}

export async function pushAlert(alertData) {
  const alertId = `alert_${Date.now()}`;
  const now = Date.now();
  const record = {
    ...alertData,
    timestamp: now,
    expires_at: now + 30 * 60 * 1000, // 30 minutes
  };
  await getDB().ref(`venueiq/alerts/${alertId}`).set(record);
  console.log(`[Firebase] Alert pushed: ${alertId}`);
  return { id: alertId, ...record };
}

export async function getWaitTimes() {
  const snap = await getDB().ref('venueiq/wait_times').once('value');
  return snap.val() || {};
}

export async function getLostItems() {
  const snap = await getDB().ref('venueiq/lost_items').once('value');
  return snap.val() || {};
}

export async function addLostItem(itemData) {
  const itemId = `item_${Date.now()}`;
  const record = { ...itemData, timestamp: Date.now(), status: 'lost' };
  await getDB().ref(`venueiq/lost_items/${itemId}`).set(record);
  console.log(`[Firebase] Lost item added: ${itemId}`);
  return { id: itemId, ...record };
}

export async function updateCrowdZone(zoneId, data) {
  await getDB().ref(`venueiq/crowd_zones/${zoneId}`).update(data);
  console.log(`[Firebase] Zone updated: ${zoneId}`);
}

export async function getEventSchedule() {
  const snap = await getDB().ref('venueiq/event_schedule').once('value');
  return snap.val() || {};
}

export async function getStadiumMeta() {
  const snap = await getDB().ref('venueiq/meta').once('value');
  return snap.val() || {};
}
