import { Router } from 'express';
import { getCrowdZones, updateCrowdZone } from '../services/firebaseService.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

/**
 * GET /api/crowd
 * Returns real-time crowd density for all zones.
 */
router.get('/', async (req, res) => {
  try {
    const zones = await getCrowdZones();
    res.json({ zones, timestamp: new Date().toISOString() });
  } catch (err) {
    console.error('[Crowd] Error fetching zones:', err.message);
    res.status(500).json({ error: 'Failed to fetch crowd data' });
  }
});

/**
 * GET /api/crowd/:zoneId
 * Returns crowd data for a specific zone.
 */
router.get('/:zoneId', async (req, res) => {
  try {
    const zones = await getCrowdZones();
    const zone = zones[req.params.zoneId];
    if (!zone) return res.status(404).json({ error: 'Zone not found' });
    res.json({ zone, timestamp: new Date().toISOString() });
  } catch (err) {
    console.error('[Crowd] Error fetching zone:', err.message);
    res.status(500).json({ error: 'Failed to fetch zone data' });
  }
});

/**
 * PATCH /api/crowd/:zoneId — Admin only
 * Update crowd density for a zone.
 */
router.patch('/:zoneId', requireAdmin, async (req, res) => {
  const { density } = req.body;
  if (typeof density !== 'number' || density < 0 || density > 100) {
    return res.status(400).json({ error: 'density must be a number between 0 and 100' });
  }

  try {
    await updateCrowdZone(req.params.zoneId, { density });
    res.json({ success: true, zoneId: req.params.zoneId, density });
  } catch (err) {
    console.error('[Crowd] Update error:', err.message);
    res.status(500).json({ error: 'Failed to update zone' });
  }
});

export default router;
