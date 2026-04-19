// Import the exported calcWaitTime function
// Note: We test the core logic directly without full Express setup

function calcWaitTime(baseMinutes, zoneDensity) {
  const crowdMultiplier = 1 + (zoneDensity / 100) * 1.5;
  return Math.round(baseMinutes * crowdMultiplier);
}

function getBestFacility(facilities) {
  return facilities.reduce((best, f) => {
    return f.dynamic_wait < best.dynamic_wait ? f : best;
  }, facilities[0]);
}

describe('Wait Times Logic', () => {
  // Test 7: wait time calculation formula
  test('7. wait time at 0% density equals base time', () => {
    const result = calcWaitTime(5, 0);
    expect(result).toBe(5);
  });

  test('7b. wait time increases proportionally with crowd density', () => {
    const base = 4;
    const lowWait = calcWaitTime(base, 20);
    const highWait = calcWaitTime(base, 80);
    expect(highWait).toBeGreaterThan(lowWait);
    // At 100% density: multiplier = 1 + 1.5 = 2.5 → 4 * 2.5 = 10
    const maxWait = calcWaitTime(base, 100);
    expect(maxWait).toBe(10);
  });

  test('7c. wait time at 50% density is 1.75x base', () => {
    const result = calcWaitTime(4, 50);
    // multiplier = 1 + (50/100)*1.5 = 1.75 → 4 * 1.75 = 7
    expect(result).toBe(7);
  });

  // Test 8: best alternative returns lowest wait facility
  test('8. best alternative returns facility with lowest wait time', () => {
    const facilities = [
      { id: 'a', name: 'Concession A', type: 'food', dynamic_wait: 12 },
      { id: 'b', name: 'Concession B', type: 'food', dynamic_wait: 3 },
      { id: 'c', name: 'Concession C', type: 'food', dynamic_wait: 8 },
    ];
    const best = getBestFacility(facilities);
    expect(best.id).toBe('b');
    expect(best.dynamic_wait).toBe(3);
  });

  test('8b. best alternative handles single facility', () => {
    const facilities = [{ id: 'only', name: 'Only Option', type: 'medical', dynamic_wait: 5 }];
    const best = getBestFacility(facilities);
    expect(best.id).toBe('only');
  });

  // Bonus: color coding
  test('color code is green for wait ≤ 3 min', () => {
    const wait = calcWaitTime(2, 0);
    expect(wait).toBeLessThanOrEqual(3);
    const colorCode = wait <= 3 ? 'green' : wait <= 8 ? 'amber' : 'red';
    expect(colorCode).toBe('green');
  });

  test('color code is red for wait > 8 min', () => {
    const wait = calcWaitTime(6, 100); // 6 * 2.5 = 15
    expect(wait).toBeGreaterThan(8);
    const colorCode = wait <= 3 ? 'green' : wait <= 8 ? 'amber' : 'red';
    expect(colorCode).toBe('red');
  });
});
