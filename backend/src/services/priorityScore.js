const { daysBetween } = require('../dates');
const { ORDER_STATUS } = require('./orderStatus');

const URGENCY_WEIGHT = 0.6;
const QUANTITY_WEIGHT = 0.4;

/** Orders due this many days away, or later, are not urgent yet. */
const URGENCY_WINDOW_DAYS = 30;
/** Orders of this size or larger get the full quantity points. */
const LARGE_ORDER_QUANTITY = 5000;

const clampToUnit = (value) => Math.min(1, Math.max(0, value));

/**
 * Scores an open order from 0 to 100: closer due dates and larger quantities rank higher,
 * and late orders always get 100.
 * These are fixed rules, not machine learning. A trained model could replace this
 * function later without changing its callers. Completed orders return null.
 */
function calculatePriorityScore({ status, quantity, dueDate }, today) {
  if (status === ORDER_STATUS.COMPLETED) return null;
  // Late orders skip the formula, so nothing that is still on time can rank above them.
  if (daysBetween(today, dueDate) < 0) return 100;

  const urgency = clampToUnit(1 - daysBetween(today, dueDate) / URGENCY_WINDOW_DAYS);
  const size = clampToUnit(quantity / LARGE_ORDER_QUANTITY);

  return Math.round(100 * (URGENCY_WEIGHT * urgency + QUANTITY_WEIGHT * size));
}

module.exports = { calculatePriorityScore };
