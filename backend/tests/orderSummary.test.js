const { createTestApp } = require('./helpers/testApp');
const { today, addDays } = require('../src/dates');

let db;
let api;
beforeEach(async () => ({ db, api } = await createTestApp()));
afterEach(() => db.destroy());

const insertOrder = (dueInDays, quantity, status = 'Pending') =>
  db('orders').insert({
    product_name: 'Part',
    due_date: addDays(today(), dueInDays),
    quantity,
    status,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  });

describe('GET /api/orders/summary', () => {
  test('returns zeros when there are no open orders', async () => {
    await insertOrder(-1, 10, 'Completed');
    const res = await api.get('/api/orders/summary');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ openOrders: 0, lateOrders: 0, dueSoonOrders: 0, openUnits: 0 });
  });

  test('counts late orders, orders due within 7 days, and units still to make', async () => {
    await insertOrder(-1, 1); // Late
    await insertOrder(0, 10, 'In Progress'); // Due soon: today
    await insertOrder(7, 100); // Due soon: last day
    await insertOrder(8, 1000); // Later
    await insertOrder(3, 10000, 'Completed'); // Not open

    const res = await api.get('/api/orders/summary');
    expect(res.body.data).toEqual({
      openOrders: 4,
      lateOrders: 1,
      dueSoonOrders: 2,
      openUnits: 1111,
    });
  });
});
