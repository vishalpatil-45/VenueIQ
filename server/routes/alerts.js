import { Router } from 'express';
import { validateAlertInput } from '../middleware/sanitize.js';
import { getAlerts, pushAlert } from '../services/firebaseService.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

/**
 * GET /api/alerts
 * Returns all active, non-expired alerts.
 */
router.get('/', async (req, res) => {
  try {
    const alerts = await getAlerts();
    const alertsArray = Object.entries(alerts).map(([id, data]) => ({ id, ...data }));
    alertsArray.sort((a, b) => {
      const severityOrder = { high: 0, medium: 1, low: 2 };
      return (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3);
    });
    res.json({ alerts: alertsArray, count: alertsArray.length, timestamp: new Date().toISOString() });
  } catch (err) {
    console.error('[Alerts] Error:', err.message);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

/**
 * POST /api/alerts — Admin only
 * Push a new alert to Firebase.
 */
router.post('/', requireAdmin, validateAlertInput, async (req, res) => {
  const { type, message, severity, zones } = req.body;

  try {
    const alert = await pushAlert({ type, message, severity, zones });
    res.status(201).json({ success: true, alert });
  } catch (err) {
    console.error('[Alerts] Push error:', err.message);
    res.status(500).json({ error: 'Failed to push alert' });
  }
});

export default router;
