const { calculatePriorityScore } = require('../src/services/priorityScore');

const TODAY = '2027-01-01';
const score = (overrides) =>
  calculatePriorityScore(
    { status: 'Pending', quantity: 2500, dueDate: '2027-01-16', ...overrides },
    TODAY,
  );

describe('priority score', () => {
  test('combines 60% urgency with 40% quantity', () => {
    // Halfway through the 30-day window and half of a large order: 30 + 20.
    expect(score()).toBe(50);
  });

  test('gives a large order due today the maximum', () => {
    expect(score({ dueDate: TODAY, quantity: 5000 })).toBe(100);
  });

  test('stays within 0 to 100 for extreme values', () => {
    expect(score({ dueDate: '2020-01-01', quantity: 1_000_000 })).toBe(100);
    expect(score({ dueDate: '2099-01-01', quantity: 1 })).toBe(0);
  });

  test('rises as the due date gets closer', () => {
    expect(score({ dueDate: '2027-01-05' })).toBeGreaterThan(score({ dueDate: '2027-01-20' }));
  });

  test('rises with quantity', () => {
    expect(score({ quantity: 4000 })).toBeGreaterThan(score({ quantity: 100 }));
  });

  test('does not score completed orders', () => {
    expect(score({ status: 'Completed' })).toBeNull();
  });

  test('gives a small late order the maximum', () => {
    expect(score({ dueDate: '2026-12-31', quantity: 10 })).toBe(100);
  });

  test('does not treat an order due today as late', () => {
    expect(score({ dueDate: TODAY, quantity: 10 })).toBe(60);
  });
});
