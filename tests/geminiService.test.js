import { buildSystemPrompt } from '../server/services/geminiService.js';

const MOCK_CROWD = {
  zone_a: { density: 45, capacity: 2000, name: 'Zone A — North Stand' },
  zone_b: { density: 78, capacity: 1500, name: 'Zone B — East Stand' },
};

const MOCK_ALERTS = {
  alert_001: { type: 'CROWD_SURGE', message: 'Zone B is busy', severity: 'high', zones: ['zone_b'] },
};

const MOCK_WAIT_TIMES = {
  concession_a: { wait_minutes: 6, name: 'Concession A', type: 'food' },
};

const MOCK_SCHEDULE = {
  e1: { title: 'Gates Open', time: '12:00', milestone: true },
  e3: { title: 'Match Start', time: '14:30', milestone: true },
};

describe('Gemini Service — System Prompt', () => {
  // Test 9: system prompt includes all required context fields
  test('9. system prompt includes crowd zone data', () => {
    const prompt = buildSystemPrompt(MOCK_CROWD, MOCK_ALERTS, MOCK_WAIT_TIMES, MOCK_SCHEDULE, 'en');
    expect(prompt).toContain('Zone A');
    expect(prompt).toContain('45%');
    expect(prompt).toContain('Zone B');
    expect(prompt).toContain('78%');
  });

  test('9b. system prompt includes active alerts', () => {
    const prompt = buildSystemPrompt(MOCK_CROWD, MOCK_ALERTS, MOCK_WAIT_TIMES, MOCK_SCHEDULE, 'en');
    expect(prompt).toContain('CROWD_SURGE');
    expect(prompt).toContain('Zone B is busy');
  });

  test('9c. system prompt includes wait time data', () => {
    const prompt = buildSystemPrompt(MOCK_CROWD, MOCK_ALERTS, MOCK_WAIT_TIMES, MOCK_SCHEDULE, 'en');
    expect(prompt).toContain('Concession A');
    expect(prompt).toContain('6 min');
  });

  test('9d. system prompt includes event schedule', () => {
    const prompt = buildSystemPrompt(MOCK_CROWD, MOCK_ALERTS, MOCK_WAIT_TIMES, MOCK_SCHEDULE, 'en');
    expect(prompt).toContain('Gates Open');
    expect(prompt).toContain('Match Start');
    expect(prompt).toContain('12:00');
    expect(prompt).toContain('14:30');
  });

  test('9e. system prompt includes safety instructions', () => {
    const prompt = buildSystemPrompt(MOCK_CROWD, {}, {}, {}, 'en');
    expect(prompt.toLowerCase()).toContain('emergency');
    expect(prompt).toContain('112');
  });

  test('9f. system prompt includes language instruction for Hindi', () => {
    const prompt = buildSystemPrompt(MOCK_CROWD, {}, {}, {}, 'hi');
    expect(prompt).toContain('hi');
    expect(prompt.toLowerCase()).toContain('language');
  });

  test('9g. system prompt mentions VenueIQ brand', () => {
    const prompt = buildSystemPrompt(MOCK_CROWD, {}, {}, {}, 'en');
    expect(prompt).toContain('VenueIQ');
  });

  test('9h. system prompt includes Wankhede Stadium', () => {
    const prompt = buildSystemPrompt(MOCK_CROWD, {}, {}, {}, 'en');
    expect(prompt).toContain('Wankhede');
  });
});
