/**
 * VenueIQ Crowd Surge Predictor
 *
 * Rule-based ML-style algorithm that forecasts crowd density 15 minutes ahead.
 * Based on:
 *  1. Current density trend (momentum)
 *  2. Time to next event milestone
 *  3. Historical surge patterns per zone per event phase
 */

// Historical surge patterns by time window (minutes relative to match start 14:30)
const SURGE_PATTERNS = {
  zone_a: [0.2, 0.4, 0.7, 0.85, 0.75, 0.8, 0.85, 0.7, 0.6, 0.3, 0.1],
  zone_b: [0.1, 0.3, 0.6, 0.9, 0.8, 0.85, 0.9, 0.8, 0.7, 0.35, 0.1],
  zone_c: [0.15, 0.25, 0.4, 0.6, 0.55, 0.65, 0.7, 0.6, 0.5, 0.25, 0.1],
  zone_d: [0.2, 0.35, 0.55, 0.75, 0.7, 0.75, 0.8, 0.65, 0.55, 0.3, 0.1],
  zone_e: [0.3, 0.5, 0.8, 0.95, 0.9, 0.95, 0.95, 0.9, 0.8, 0.5, 0.2],
  zone_f: [0.1, 0.2, 0.4, 0.55, 0.5, 0.6, 0.65, 0.55, 0.45, 0.2, 0.1],
  zone_g: [0.15, 0.3, 0.5, 0.7, 0.65, 0.7, 0.75, 0.65, 0.55, 0.3, 0.15],
  zone_h: [0.1, 0.2, 0.3, 0.45, 0.4, 0.5, 0.55, 0.45, 0.35, 0.2, 0.05],
};

// Event milestones (minutes from 00:00 IST)
const MILESTONES = [
  { name: 'Gates Open', minutesFromMidnight: 720 },   // 12:00
  { name: 'Toss', minutesFromMidnight: 840 },          // 14:00
  { name: 'Match Start', minutesFromMidnight: 870 },    // 14:30
  { name: 'Drinks Break', minutesFromMidnight: 945 },   // 15:45
  { name: 'Innings Break', minutesFromMidnight: 990 },  // 16:30
  { name: 'Second Innings', minutesFromMidnight: 1035 },// 17:15
  { name: 'Match End', minutesFromMidnight: 1170 },     // 19:30
  { name: 'Prize Ceremony', minutesFromMidnight: 1185 },// 19:45
];

const SURGE_THRESHOLD = 70; // % density that triggers a surge warning
const PREDICTION_HORIZON_MINUTES = 15;

/**
 * Get current time in minutes from midnight (IST).
 */
function currentMinutesIST() {
  const now = new Date();
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  return ist.getHours() * 60 + ist.getMinutes();
}

/**
 * Get historical surge multiplier for a zone at a given time.
 */
function getHistoricalMultiplier(zoneId, minutesFromMidnight) {
  const pattern = SURGE_PATTERNS[zoneId] || SURGE_PATTERNS.zone_a;
  // Map minutes from midnight to pattern index (12:00 to 22:30, ~30 min buckets, 11 buckets)
  const normalizedMin = Math.max(0, minutesFromMidnight - 720); // minutes after 12:00
  const totalSpan = 630; // 12:00 to 22:30
  const idx = Math.min(Math.floor((normalizedMin / totalSpan) * (pattern.length - 1)), pattern.length - 1);
  return pattern[idx];
}

/**
 * Get minutes to next milestone from current time.
 */
function minutesToNextMilestone(currentMins) {
  const upcoming = MILESTONES.filter((m) => m.minutesFromMidnight > currentMins);
  if (upcoming.length === 0) return { name: 'End of Event', minutesAway: Infinity };
  const next = upcoming[0];
  return { name: next.name, minutesAway: next.minutesFromMidnight - currentMins };
}

/**
 * Predict crowd density for a zone N minutes in the future.
 * @param {string} zoneId
 * @param {number} currentDensity - current density %
 * @param {number} minutesAhead - how far to predict
 * @returns {number} - predicted density %
 */
export function predictDensity(zoneId, currentDensity, minutesAhead = PREDICTION_HORIZON_MINUTES) {
  const currentMins = currentMinutesIST();
  const futureMins = currentMins + minutesAhead;

  const currentHistorical = getHistoricalMultiplier(zoneId, currentMins);
  const futureHistorical = getHistoricalMultiplier(zoneId, futureMins);

  // Blend current actual density with historical trend
  const historicalDelta = (futureHistorical - currentHistorical) * 100;
  const trend = historicalDelta * 0.6; // 60% weight on historical pattern

  // Milestone proximity boost (crowds gather 15 min before milestones)
  const { minutesAway } = minutesToNextMilestone(currentMins);
  let milestoneBoost = 0;
  if (minutesAway <= minutesAhead && minutesAway > 0) {
    milestoneBoost = Math.min(15, (minutesAhead - minutesAway + 5) * 1.5);
  }

  const predicted = currentDensity + trend + milestoneBoost;
  return Math.max(0, Math.min(100, Math.round(predicted)));
}

/**
 * Generate a 60-minute sparkline of density predictions (12 data points, every 5 min).
 */
export function generateSparkline(zoneId, currentDensity) {
  const points = [];
  for (let i = 0; i <= 60; i += 5) {
    points.push({
      minutesAhead: i,
      density: i === 0 ? currentDensity : predictDensity(zoneId, currentDensity, i),
    });
  }
  return points;
}

/**
 * Analyze all zones and return surge warnings.
 * @param {object} crowdData - zone density data from Firebase
 * @returns {Array} - list of surge warning objects
 */
export function analyzeSurges(crowdData = {}) {
  const warnings = [];
  const currentMins = currentMinutesIST();
  const { name: nextMilestone, minutesAway } = minutesToNextMilestone(currentMins);

  for (const [zoneId, zone] of Object.entries(crowdData)) {
    const currentDensity = zone.density || 0;
    const predicted = predictDensity(zoneId, currentDensity, PREDICTION_HORIZON_MINUTES);

    if (predicted >= SURGE_THRESHOLD && currentDensity < SURGE_THRESHOLD) {
      // Zone will surge soon
      const timeToSurge = Math.max(1, Math.round(
        ((SURGE_THRESHOLD - currentDensity) / (predicted - currentDensity)) * PREDICTION_HORIZON_MINUTES
      ));
      warnings.push({
        zoneId,
        zoneName: zone.name || zoneId,
        currentDensity,
        predictedDensity: predicted,
        timeToSurgeMinutes: timeToSurge,
        severity: predicted > 85 ? 'high' : 'medium',
        message: `${zone.name || zoneId} will reach ${predicted}% capacity in ~${timeToSurge} min — consider moving now`,
        nextMilestone,
        minutesToMilestone: minutesAway,
        sparkline: generateSparkline(zoneId, currentDensity),
      });
    } else if (currentDensity >= SURGE_THRESHOLD) {
      warnings.push({
        zoneId,
        zoneName: zone.name || zoneId,
        currentDensity,
        predictedDensity: predicted,
        timeToSurgeMinutes: 0,
        severity: currentDensity > 85 ? 'high' : 'medium',
        message: `${zone.name || zoneId} is currently at ${currentDensity}% — already surging`,
        nextMilestone,
        minutesToMilestone: minutesAway,
        sparkline: generateSparkline(zoneId, currentDensity),
      });
    }
  }

  return warnings.sort((a, b) => b.predictedDensity - a.predictedDensity);
}

export { SURGE_THRESHOLD, PREDICTION_HORIZON_MINUTES, MILESTONES };
