const ORDER_STATUS = Object.freeze({
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
});

/** The statuses an order may move to next. Completed is final. */
const NEXT_STATUSES = Object.freeze({
  [ORDER_STATUS.PENDING]: [ORDER_STATUS.IN_PROGRESS],
  [ORDER_STATUS.IN_PROGRESS]: [ORDER_STATUS.PENDING, ORDER_STATUS.COMPLETED],
  [ORDER_STATUS.COMPLETED]: [],
});

const canTransition = (from, to) => NEXT_STATUSES[from].includes(to);

module.exports = { ORDER_STATUS, NEXT_STATUSES, canTransition };
