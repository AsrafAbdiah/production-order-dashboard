const { today, addDays } = require('../../src/dates');

// Due dates are relative to today, so the demo always has urgent and relaxed orders.
const SAMPLE_ORDERS = [
  ['Hydraulic Pump HP-200', 150, 'In Progress', 2],
  ['Steel Bracket SB-14', 5000, 'Pending', 5],
  ['Conveyor Belt Roller', 320, 'Pending', 9],
  ['Control Panel CP-7', 45, 'In Progress', 1],
  ['Aluminium Housing AH-3', 800, 'Pending', 21],
  ['Gearbox Assembly GX-90', 60, 'Completed', -3],
  ['Rubber Gasket Set', 12000, 'Pending', 14],
  ['Servo Motor SM-400', 90, 'Pending', -1],
  ['Pressure Valve PV-22', 640, 'In Progress', 7],
  ['Copper Busbar CB-50', 1500, 'Pending', 30],
  ['Packaging Film Roll', 2400, 'Completed', -10],
  ['Bearing Kit BK-6204', 3600, 'Pending', 4],
];

/** Only fills an empty table, so it can never wipe real orders. */
exports.seed = async (knex) => {
  const existing = await knex('orders').first('id');
  if (existing) return;

  const now = new Date().toISOString();
  await knex('orders').insert(
    SAMPLE_ORDERS.map(([productName, quantity, status, dueInDays]) => ({
      product_name: productName,
      quantity,
      status,
      due_date: addDays(today(), dueInDays),
      created_at: now,
      updated_at: now,
    })),
  );
};
