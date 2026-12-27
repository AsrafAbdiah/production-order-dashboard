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
  ['Drive Shaft DS-31', 210, 'In Progress', -2],
  ['Heat Exchanger HX-12', 24, 'In Progress', 3],
  ['Stainless Flange SF-80', 1800, 'Pending', 6],
  ['Cable Harness CH-19', 950, 'Pending', 8],
  ['Motor Mount MM-6', 700, 'Completed', -5],
  ['Filter Cartridge FC-2', 6500, 'In Progress', 5],
  ['Limit Switch LS-11', 1200, 'Pending', 11],
  ['Welded Frame WF-140', 38, 'In Progress', 12],
  ['Sprocket Wheel SW-45', 480, 'Pending', 13],
  ['Hydraulic Hose HH-8', 2600, 'Pending', 15],
  ['Sheet Metal Cover SC-3', 1100, 'Completed', -1],
  ['Compressor Housing CX-9', 72, 'Pending', 16],
  ['Relay Module RM-24', 3200, 'In Progress', 10],
  ['Brass Fitting BF-15', 8800, 'Pending', 18],
  ['Lift Cylinder LC-60', 54, 'Pending', 19],
  ['Guide Rail GR-200', 360, 'Pending', 20],
  ['Coolant Pump KP-5', 130, 'Completed', -14],
  ['Insulation Panel IP-50', 1400, 'Pending', 22],
  ['Terminal Block TB-10', 9400, 'Pending', 24],
  ['Crane Hook CK-2', 16, 'Pending', 25],
  ['Tension Spring TS-7', 15000, 'Pending', 26],
  ['Inspection Hatch IH-4', 90, 'Pending', 28],
  ['Rotor Blade RB-33', 240, 'In Progress', 17],
  ['Junction Box JB-6', 620, 'Completed', -7],
  ['Mounting Plate MP-12', 2100, 'Pending', 33],
  ['Safety Guard SG-18', 175, 'Pending', 36],
  ['Vibration Damper VD-9', 1300, 'Pending', 40],
  ['Encoder Disc ED-512', 410, 'Pending', 45],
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
