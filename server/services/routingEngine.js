/**
 * VenueIQ Routing Engine — Dijkstra's algorithm weighted by crowd density.
 *
 * Stadium graph adjacency list (Wankhede Stadium layout):
 *   Zone A (North Stand) ↔ B, D
 *   Zone B (East Stand)  ↔ A, C, E
 *   Zone C (South Stand) ↔ B, F
 *   Zone D (West Stand)  ↔ A, E, G
 *   Zone E (VIP Lounge)  ↔ B, D, F, H
 *   Zone F (Pavilion)    ↔ C, E, H
 *   Zone G (Media Stand) ↔ D, H
 *   Zone H (Family)      ↔ E, F, G
 *
 * Edge weight = BASE_DISTANCE + (crowd_density * CROWD_MULTIPLIER)
 */

const STADIUM_GRAPH = {
  zone_a: ['zone_b', 'zone_d'],
  zone_b: ['zone_a', 'zone_c', 'zone_e'],
  zone_c: ['zone_b', 'zone_f'],
  zone_d: ['zone_a', 'zone_e', 'zone_g'],
  zone_e: ['zone_b', 'zone_d', 'zone_f', 'zone_h'],
  zone_f: ['zone_c', 'zone_e', 'zone_h'],
  zone_g: ['zone_d', 'zone_h'],
  zone_h: ['zone_e', 'zone_f', 'zone_g'],
};

const BASE_DISTANCES = {
  'zone_a-zone_b': 3, 'zone_b-zone_a': 3,
  'zone_a-zone_d': 4, 'zone_d-zone_a': 4,
  'zone_b-zone_c': 3, 'zone_c-zone_b': 3,
  'zone_b-zone_e': 5, 'zone_e-zone_b': 5,
  'zone_c-zone_f': 4, 'zone_f-zone_c': 4,
  'zone_d-zone_e': 3, 'zone_e-zone_d': 3,
  'zone_d-zone_g': 5, 'zone_g-zone_d': 5,
  'zone_e-zone_f': 3, 'zone_f-zone_e': 3,
  'zone_e-zone_h': 4, 'zone_h-zone_e': 4,
  'zone_f-zone_h': 3, 'zone_h-zone_f': 3,
  'zone_g-zone_h': 4, 'zone_h-zone_g': 4,
};

const CROWD_MULTIPLIER = 2;
const BASE_WALK_SPEED_MIN_PER_UNIT = 0.5; // minutes per distance unit

const VALID_ZONES = new Set(Object.keys(STADIUM_GRAPH));

/**
 * Calculate edge weight: base_distance + (crowd_density * multiplier)
 */
function edgeWeight(from, to, crowdData) {
  const key = `${from}-${to}`;
  const base = BASE_DISTANCES[key] || 3;
  const density = crowdData[to]?.density || 0;
  return base + (density / 100) * CROWD_MULTIPLIER * base;
}

/**
 * Dijkstra's shortest path algorithm.
 * @param {string} start - Starting zone id
 * @param {string} end - Ending zone id
 * @param {object} crowdData - Zone crowd densities from Firebase
 * @returns {{ path: string[], distances: object }}
 */
function dijkstra(start, end, crowdData) {
  const dist = {};
  const prev = {};
  const unvisited = new Set(Object.keys(STADIUM_GRAPH));

  for (const node of unvisited) dist[node] = Infinity;
  dist[start] = 0;

  while (unvisited.size > 0) {
    // Find unvisited node with smallest distance
    let current = null;
    for (const node of unvisited) {
      if (current === null || dist[node] < dist[current]) current = node;
    }

    if (current === end || dist[current] === Infinity) break;

    unvisited.delete(current);

    for (const neighbor of STADIUM_GRAPH[current] || []) {
      if (!unvisited.has(neighbor)) continue;
      const weight = edgeWeight(current, neighbor, crowdData);
      const alt = dist[current] + weight;
      if (alt < dist[neighbor]) {
        dist[neighbor] = alt;
        prev[neighbor] = current;
      }
    }
  }

  // Reconstruct path
  const path = [];
  let step = end;
  while (step) {
    path.unshift(step);
    step = prev[step];
  }

  return { path: path[0] === start ? path : [], distances: dist };
}

/**
 * Get human-readable zone name.
 */
function zoneName(zoneId, crowdData) {
  return crowdData[zoneId]?.name || zoneId.replace('_', ' ').toUpperCase();
}

/**
 * Determine congestion level from path zones.
 */
function getCongestionLevel(path, crowdData) {
  if (path.length === 0) return 'unknown';
  const avgDensity = path.reduce((sum, z) => sum + (crowdData[z]?.density || 0), 0) / path.length;
  if (avgDensity < 40) return 'low';
  if (avgDensity < 70) return 'medium';
  return 'high';
}

/**
 * Build route with step-by-step directions and estimated time.
 * @param {string} from - Zone id (e.g. "zone_a") or name
 * @param {string} to - Destination zone id or name
 * @param {object} crowdData - Live crowd data from Firebase
 * @returns {{ path, steps, totalTime, congestionLevel, error? }}
 */
export function buildRoute(from, to, crowdData = {}) {
  const fromNorm = normalizeZone(from);
  const toNorm = normalizeZone(to);

  if (!VALID_ZONES.has(fromNorm)) {
    return { error: `Invalid starting zone: "${from}". Valid zones are A through H.`, path: [], steps: [], totalTime: 0 };
  }
  if (!VALID_ZONES.has(toNorm)) {
    return { error: `Invalid destination zone: "${to}". Valid zones are A through H.`, path: [], steps: [], totalTime: 0 };
  }
  if (fromNorm === toNorm) {
    return { path: [fromNorm], steps: [`You are already at ${zoneName(fromNorm, crowdData)}`], totalTime: 0, congestionLevel: 'low' };
  }

  const { path, distances } = dijkstra(fromNorm, toNorm, crowdData);

  if (path.length === 0) {
    return { error: 'No route found between the specified zones.', path: [], steps: [], totalTime: 0 };
  }

  // Build step-by-step directions
  const steps = path.map((zoneId, idx) => {
    const density = crowdData[zoneId]?.density || 0;
    const name = zoneName(zoneId, crowdData);
    const crowdLabel = density < 40 ? `${density}% crowd — clear` : density < 70 ? `${density}% crowd — moderate` : `${density}% crowd — busy`;

    if (idx === 0) return `🚶 Start at ${name} (${crowdLabel})`;
    if (idx === path.length - 1) return `✅ Arrive at ${name} (${crowdLabel})`;
    return `➡️  Pass through ${name} (${crowdLabel})`;
  });

  // Estimated walk time
  const totalDist = distances[toNorm];
  const avgDensity = path.reduce((sum, z) => sum + (crowdData[z]?.density || 0), 0) / path.length;
  const crowdSlowdown = 1 + (avgDensity / 100) * 0.5;
  const totalTime = Math.ceil(totalDist * BASE_WALK_SPEED_MIN_PER_UNIT * crowdSlowdown);

  const congestionLevel = getCongestionLevel(path, crowdData);

  console.log(`[Routing] ${fromNorm} → ${toNorm}: ${path.join(' → ')}, ~${totalTime} min, congestion: ${congestionLevel}`);

  return { path, steps, totalTime, congestionLevel, totalDistance: Math.round(totalDist * 10) / 10 };
}

/**
 * Normalize zone input (accepts "A", "zone_a", "Zone A", etc.)
 */
export function normalizeZone(input) {
  if (!input) return '';
  const s = String(input).toLowerCase().trim();
  if (s.startsWith('zone_')) return s;
  // Single letter
  if (/^[a-h]$/.test(s)) return `zone_${s}`;
  // "zone a", "zone-a"
  const match = s.match(/zone[\s_-]?([a-h])/);
  if (match) return `zone_${match[1]}`;
  return s;
}

export { STADIUM_GRAPH, VALID_ZONES };
