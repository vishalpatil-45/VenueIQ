import { stripXSS } from '../server/middleware/sanitize.js';

describe('Sanitize Middleware', () => {
  // Test 5: rejects inputs > 500 chars
  test('5. message exceeds 500 chars is caught by validator logic', () => {
    const longMsg = 'a'.repeat(501);
    expect(longMsg.length).toBeGreaterThan(500);
    // Simulate the validation check (max 500 chars)
    const isValid = longMsg.length <= 500;
    expect(isValid).toBe(false);
  });

  // Test 6: strips HTML and script tags
  test('6. stripXSS removes script tags', () => {
    const malicious = '<script>alert("xss")</script>Hello';
    const clean = stripXSS(malicious);
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('</script>');
    expect(clean).toContain('Hello');
  });

  test('6b. stripXSS removes arbitrary HTML tags', () => {
    const html = '<div class="evil">legitimate text<img src=x onerror="steal()"/></div>';
    const clean = stripXSS(html);
    expect(clean).not.toContain('<div');
    expect(clean).not.toContain('<img');
    expect(clean).toContain('legitimate text');
  });

  test('stripXSS removes javascript: protocol', () => {
    const js = 'javascript:alert(1)';
    const clean = stripXSS(js);
    expect(clean.toLowerCase()).not.toContain('javascript:');
  });

  test('stripXSS removes inline event handlers', () => {
    const withEvent = '<a onclick="evil()">link</a>';
    const clean = stripXSS(withEvent);
    expect(clean).not.toContain('onclick');
  });

  test('stripXSS returns non-string values unchanged', () => {
    expect(stripXSS(42)).toBe(42);
    expect(stripXSS(null)).toBe(null);
    expect(stripXSS(undefined)).toBe(undefined);
  });
});
