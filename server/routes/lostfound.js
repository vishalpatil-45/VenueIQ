import { Router } from 'express';
import { validateLostItemInput } from '../middleware/sanitize.js';
import { getLostItems, addLostItem } from '../services/firebaseService.js';
import { extractLostItemDetails, geminiComplete } from '../services/geminiService.js';

const router = Router();

/**
 * GET /api/lostfound
 * Returns all lost/found items from Firebase.
 */
router.get('/', async (req, res) => {
  try {
    const items = await getLostItems();
    const itemsArray = Object.entries(items)
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    res.json({ items: itemsArray, count: itemsArray.length });
  } catch (err) {
    console.error('[LostFound] Error:', err.message);
    res.status(500).json({ error: 'Failed to fetch lost items' });
  }
});

/**
 * POST /api/lostfound/search
 * Uses Gemini AI to match a description against existing lost items.
 */
router.post('/search', async (req, res) => {
  const { description } = req.body;
  if (!description || description.length < 3) {
    return res.status(400).json({ error: 'Please provide a description of at least 3 characters' });
  }

  try {
    const [items, extracted] = await Promise.all([
      getLostItems(),
      extractLostItemDetails(description),
    ]);

    const itemsArray = Object.entries(items).map(([id, data]) => ({ id, ...data }));

    // Score each item for similarity
    const scored = itemsArray.map((item) => {
      let score = 0;

      // Type match
      if (extracted.item_type && item.description.toLowerCase().includes(extracted.item_type.toLowerCase())) score += 40;

      // Color match
      if (extracted.color && item.description.toLowerCase().includes(extracted.color.toLowerCase())) score += 25;

      // Brand match
      if (extracted.brand && item.description.toLowerCase().includes(extracted.brand.toLowerCase())) score += 20;

      // Location match
      if (extracted.location && item.location?.toLowerCase().includes(extracted.location.toLowerCase())) score += 15;

      // Time proximity
      if (extracted.time && item.time === extracted.time) score += 10;

      // General text overlap
      const descWords = description.toLowerCase().split(' ');
      const itemWords = item.description.toLowerCase().split(' ');
      const overlap = descWords.filter((w) => w.length > 3 && itemWords.includes(w)).length;
      score += overlap * 5;

      return { ...item, confidence: Math.min(95, score) };
    });

    const matches = scored
      .filter((i) => i.confidence > 20)
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 5);

    console.log(`[LostFound] Search for "${description}" — ${matches.length} matches`);
    res.json({ matches, extracted, searchQuery: description });
  } catch (err) {
    console.error('[LostFound] Search error:', err.message);
    res.status(500).json({ error: 'Search failed. Please try again.' });
  }
});

/**
 * POST /api/lostfound
 * Report a found item or add a new lost item.
 */
router.post('/', validateLostItemInput, async (req, res) => {
  const { description, location, contact, status = 'lost' } = req.body;

  try {
    const item = await addLostItem({ description, location, contact, status });
    res.status(201).json({ success: true, item });
  } catch (err) {
    console.error('[LostFound] Add error:', err.message);
    res.status(500).json({ error: 'Failed to report item' });
  }
});

export default router;
