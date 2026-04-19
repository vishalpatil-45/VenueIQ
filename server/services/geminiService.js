import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

/**
 * Build the system prompt with real-time stadium context injected.
 */
export function buildSystemPrompt(crowdData = {}, alerts = {}, waitTimes = {}, eventSchedule = {}, language = 'en') {
  const zonesSummary = Object.entries(crowdData)
    .map(([id, z]) => `${z.name || id}: ${z.density}% full (capacity ${z.capacity || 'N/A'})`)
    .join('\n  ');

  const alertsSummary = Object.values(alerts)
    .map((a) => `[${a.severity?.toUpperCase()}] ${a.type}: ${a.message}`)
    .join('\n  ') || 'No active alerts';

  const waitSummary = Object.values(waitTimes)
    .map((w) => `${w.name}: ${w.wait_minutes} min wait`)
    .join('\n  ');

  const scheduleSummary = Object.values(eventSchedule)
    .sort((a, b) => a.time.localeCompare(b.time))
    .map((e) => `${e.time} — ${e.title}${e.milestone ? ' ★' : ''}`)
    .join('\n  ');

  const langInstruction = language !== 'en'
    ? `\n\nIMPORTANT: The user's preferred language is "${language}". Respond ENTIRELY in this language.`
    : '';

  return `You are VenueIQ, the official AI assistant for Wankhede Stadium, Mumbai. You help attendees navigate the venue, find facilities, avoid crowds, and have an amazing IPL match experience.

CURRENT STADIUM STATE (as of ${new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })} IST):

Crowd density by zone:
  ${zonesSummary || 'Data loading...'}

Active alerts:
  ${alertsSummary}

Current wait times:
  ${waitSummary || 'Data loading...'}

Event timeline (IPL 2026 — MI vs CSK):
  ${scheduleSummary || 'Data loading...'}

PERSONALITY: Friendly, concise, helpful, enthusiastic about cricket. Always recommend the least crowded option. If a zone is >70% full, proactively warn the user without being alarmist. Keep responses under 100 words unless giving turn-by-turn directions. Use simple language and avoid jargon. Add a cricket-related emoji occasionally 🏏.

CAPABILITIES: Navigation, wait times, facility locations, event schedule, accessibility needs, lost items, crowd predictions, seat finder, multilingual support.

SAFETY: If someone reports an emergency, immediately say: "Please dial 112 (Emergency) or go to the nearest Medical Aid Station in Zone C. Staff can assist you immediately." Do not delay with other information.

STADIUM FACTS:
- Stadium: Wankhede Stadium, Mumbai (capacity ~33,000)
- Today's event: IPL 2026 — Mumbai Indians vs Chennai Super Kings
- 8 Zones: A (North), B (East), C (South), D (West), E (VIP), F (Pavilion), G (Media), H (Family)
- Medical Aid: Zone C | Lost & Found: Gate 3 | First Aid: All zones${langInstruction}`;
}

/**
 * Get a streaming Gemini model instance.
 */
export function getGeminiModel() {
  return genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    generationConfig: {
      maxOutputTokens: 512,
      temperature: 0.7,
      topP: 0.9,
    },
  });
}

/**
 * Send a chat message with conversation history and system context.
 * Returns a streaming response.
 */
export async function streamGeminiChat(message, history = [], systemPrompt) {
  const model = getGeminiModel();

  const chat = model.startChat({
    history: history.map((h) => ({
      role: h.role,
      parts: [{ text: h.content }],
    })),
    systemInstruction: systemPrompt,
  });

  console.log(`[Gemini] Streaming chat — message length: ${message.length}`);
  const result = await chat.sendMessageStream(message);
  return result;
}

/**
 * Single-shot Gemini call (for lost item matching, etc.)
 */
export async function geminiComplete(prompt) {
  const model = getGeminiModel();
  const result = await model.generateContent(prompt);
  return result.response.text();
}

/**
 * Extract structured data from a lost item description using Gemini.
 */
export async function extractLostItemDetails(description) {
  const prompt = `Extract the following fields from this lost item description and return ONLY valid JSON:
Description: "${description}"

Return JSON with exactly these fields:
{
  "item_type": "category of item (e.g., bottle, wallet, phone, glasses, bag)",
  "color": "primary color mentioned or null",
  "brand": "brand name or null",
  "location": "location mentioned or null",
  "time": "time mentioned or null",
  "distinctive_features": "any other notable features"
}`;

  try {
    const text = await geminiComplete(prompt);
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
    return { item_type: 'unknown', color: null, brand: null, location: null, time: null, distinctive_features: description };
  } catch (err) {
    console.error('[Gemini] Extract lost item failed:', err.message);
    return { item_type: 'unknown', color: null, brand: null, location: null, time: null, distinctive_features: description };
  }
}
