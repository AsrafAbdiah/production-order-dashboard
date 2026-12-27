const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC', // API dates have no time, so no timezone may shift them.
});
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});
const numberFormat = new Intl.NumberFormat('en-GB');

export const formatOrderId = (id) => `PO-${String(id).padStart(4, '0')}`;
export const formatNumber = (value) => numberFormat.format(value);
export const formatDate = (isoDate) => dateFormat.format(new Date(isoDate));
/** A moment in the viewer's timezone, e.g. "28 Dec, 14:05". */
export const formatDateTime = (timestamp) => dateTimeFormat.format(new Date(timestamp));

/** Today in the viewer's timezone, as YYYY-MM-DD. */
export function localToday(now = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Says how far away a due date is, e.g. "4 days" or "2 days late". */
export function describeDueDate(dueDate, today = localToday()) {
  const days = (Date.parse(dueDate) - Date.parse(today)) / MILLISECONDS_PER_DAY;
  const isLate = days < 0;
  const count = Math.abs(days);

  if (days === 0) return { text: 'Today', isLate };
  const unit = count === 1 ? 'day' : 'days';
  return { text: `${count} ${unit}${isLate ? ' late' : ''}`, isLate };
}
