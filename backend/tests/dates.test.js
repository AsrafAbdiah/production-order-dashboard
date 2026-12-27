const { toIsoDate, addDays, daysBetween } = require('../src/dates');

describe('dates', () => {
  test('uses the calendar day of the given timezone', () => {
    const lateEveningUtc = new Date('2026-12-31T20:00:00Z');
    expect(toIsoDate(lateEveningUtc, 'UTC')).toBe('2026-12-31');
    expect(toIsoDate(lateEveningUtc, 'Asia/Singapore')).toBe('2027-01-01');
  });

  test('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
  });

  test('counts days between dates in both directions', () => {
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
    expect(daysBetween('2027-01-02', '2026-12-30')).toBe(-3);
  });
});
