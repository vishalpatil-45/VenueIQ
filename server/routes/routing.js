import { Router } from 'express';
import { validateRoutingInput } from '../middleware/sanitize.js';
import { buildRoute, normalizeZone } from '../services/routingEngine.js';
import { getCrowdZones } from '../services/firebaseService.js';

const router = Router();

/**
 * POST /api/route
 * Returns optimal route between two zones weighted by crowd density.
 */
router.post('/', validateRoutingInput, async (req, res) => {
  const { from, to } = req.body;

  console.log(`[Routing] Request: ${from} → ${to}`);

  try {
    const crowdData = await getCrowdZones();
    const result = buildRoute(from, to, crowdData);

    if (result.error) {
      return res.status(400).json({ error: result.error });
    }

    res.json({
      ...result,
      from: normalizeZone(from),
      to: normalizeZone(to),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[Routing] Error:', err.message);
    res.status(500).json({ error: 'Routing service unavailable' });
  }
});

/**
 * GET /api/route/zones
 * Returns list of valid zone names for the UI.
 */
router.get('/zones', (req, res) => {
  res.json({
    zones: [
      { id: 'zone_a', name: 'Zone A — North Stand' },
      { id: 'zone_b', name: 'Zone B — East Stand' },
      { id: 'zone_c', name: 'Zone C — South Stand' },
      { id: 'zone_d', name: 'Zone D — West Stand' },
      { id: 'zone_e', name: 'Zone E — VIP Lounge' },
      { id: 'zone_f', name: 'Zone F — Pavilion End' },
      { id: 'zone_g', name: 'Zone G — Media Stand' },
      { id: 'zone_h', name: 'Zone H — Family Section' },
    ],
  });
});

export default router;
