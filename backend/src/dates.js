const { businessTimezone } = require('./config');

/** Returns the calendar date in the given timezone as YYYY-MM-DD. */
function toIsoDate(instant, timeZone) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
}

/**
 * "Today" for the factory, not for the server. Hosts usually run in UTC,
 * which is still on the previous day during a Singapore morning.
 */
function today() {
  return toIsoDate(new Date(), businessTimezone);
}

/** Adds days to a YYYY-MM-DD date. Works in UTC, so daylight saving has no effect. */
function addDays(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Whole days from one YYYY-MM-DD date to another. Negative when `to` is earlier. */
function daysBetween(from, to) {
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  return (Date.parse(to) - Date.parse(from)) / millisecondsPerDay;
}

module.exports = { toIsoDate, today, addDays, daysBetween };
