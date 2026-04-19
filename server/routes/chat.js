import { Router } from 'express';
import { validateChatInput } from '../middleware/sanitize.js';
import { buildSystemPrompt, streamGeminiChat } from '../services/geminiService.js';
import { getCrowdZones, getAlerts, getWaitTimes, getEventSchedule } from '../services/firebaseService.js';

const router = Router();

/**
 * POST /api/chat
 * Streams Gemini 1.5 Flash response with real-time stadium context.
 */
router.post('/', validateChatInput, async (req, res) => {
  const { message, history = [], language = 'en' } = req.body;

  console.log(`[Chat] New message (lang: ${language}): "${message.substring(0, 80)}..."`);

  try {
    // Fetch real-time stadium context
    const [crowdData, alerts, waitTimes, eventSchedule] = await Promise.all([
      getCrowdZones(),
      getAlerts(),
      getWaitTimes(),
      getEventSchedule(),
    ]);

    const systemPrompt = buildSystemPrompt(crowdData, alerts, waitTimes, eventSchedule, language);

    // Keep only last 6 messages (3 pairs) for context
    const trimmedHistory = history.slice(-6);

    // Set up SSE for streaming
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const result = await streamGeminiChat(message, trimmedHistory, systemPrompt);

    let fullText = '';
    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) {
        fullText += text;
        res.write(`data: ${JSON.stringify({ text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true, fullText })}\n\n`);
    res.end();

    console.log(`[Chat] Stream complete — ${fullText.length} chars`);
  } catch (err) {
    console.error('[Chat] Error:', err.message);
    if (!res.headersSent) {
      res.status(500).json({ error: 'AI assistant is temporarily unavailable. Please try again.' });
    } else {
      res.write(`data: ${JSON.stringify({ error: 'AI error. Please retry.' })}\n\n`);
      res.end();
    }
  }
});

export default router;
