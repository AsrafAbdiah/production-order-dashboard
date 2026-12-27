import { expect, test } from 'vitest';
import { describeDueDate, localToday } from '../src/utils/format';

test.each([
  ['2026-12-28', '3 days late', true],
  ['2026-12-30', '1 day late', true],
  ['2026-12-31', 'Today', false],
  ['2027-01-01', 'Tomorrow', false],
  ['2027-01-04', 'In 4 days', false],
])('describes %s as "%s"', (dueDate, text, isLate) => {
  expect(describeDueDate(dueDate, '2026-12-31')).toEqual({ text, isLate });
});

test('pads the month and day of a local date', () => {
  expect(localToday(new Date(2027, 0, 5))).toBe('2027-01-05');
});
