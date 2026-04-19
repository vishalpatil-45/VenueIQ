import { Router } from 'express';
import { getWaitTimes, getCrowdZones } from '../services/firebaseService.js';
import { analyzeSurges } from '../services/surgePredictor.js';

const router = Router();

/**
 * Calculate dynamic wait time based on zone crowd density and base wait.
 */
function calcWaitTime(baseMinutes, zoneDensity) {
  const crowdMultiplier = 1 + (zoneDensity / 100) * 1.5;
  return Math.round(baseMinutes * crowdMultiplier);
}

/**
 * GET /api/waittimes
 * Returns all facility wait times with dynamic crowd-adjusted values.
 */
router.get('/', async (req, res) => {
  try {
    const [rawWaitTimes, crowdZones] = await Promise.all([getWaitTimes(), getCrowdZones()]);

    const enriched = Object.entries(rawWaitTimes).map(([id, data]) => {
      const zoneDensity = crowdZones[data.zone]?.density || 0;
      const dynamicWait = calcWaitTime(data.wait_minutes, zoneDensity);
      const colorCode = dynamicWait <= 3 ? 'green' : dynamicWait <= 8 ? 'amber' : 'red';

      return {
        id,
        ...data,
        dynamic_wait: dynamicWait,
        color_code: colorCode,
        zone_density: zoneDensity,
      };
    });

    // Sort: by type then wait time
    enriched.sort((a, b) => {
      if (a.type !== b.type) return a.type.localeCompare(b.type);
      return a.dynamic_wait - b.dynamic_wait;
    });

    res.json({ facilities: enriched, count: enriched.length, timestamp: new Date().toISOString() });
  } catch (err) {
    console.error('[WaitTimes] Error:', err.message);
    res.status(500).json({ error: 'Failed to fetch wait times' });
  }
});

/**
 * GET /api/waittimes/best/:type
 * Returns the best (lowest wait) facility of a given type.
 */
router.get('/best/:type', async (req, res) => {
  const { type } = req.params;

  try {
    const [rawWaitTimes, crowdZones] = await Promise.all([getWaitTimes(), getCrowdZones()]);

    const facilities = Object.entries(rawWaitTimes)
      .filter(([, data]) => data.type === type)
      .map(([id, data]) => {
        const zoneDensity = crowdZones[data.zone]?.density || 0;
        const dynamicWait = calcWaitTime(data.wait_minutes, zoneDensity);
        return { id, ...data, dynamic_wait: dynamicWait, zone_density: zoneDensity };
      })
      .sort((a, b) => a.dynamic_wait - b.dynamic_wait);

    if (facilities.length === 0) {
      return res.status(404).json({ error: `No facilities found of type: ${type}` });
    }

    const best = facilities[0];
    const alternatives = facilities.slice(1, 3);

    res.json({ best, alternatives, timestamp: new Date().toISOString() });
  } catch (err) {
    console.error('[WaitTimes] Best error:', err.message);
    res.status(500).json({ error: 'Failed to find best facility' });
  }
});

/**
 * GET /api/waittimes/surge
 * Returns crowd surge predictions for all zones.
 */
router.get('/surge', async (req, res) => {
  try {
    const crowdZones = await getCrowdZones();
    const surges = analyzeSurges(crowdZones);
    res.json({ surges, timestamp: new Date().toISOString() });
  } catch (err) {
    console.error('[WaitTimes] Surge error:', err.message);
    res.status(500).json({ error: 'Surge prediction unavailable' });
  }
});

export { calcWaitTime };
export default router;
