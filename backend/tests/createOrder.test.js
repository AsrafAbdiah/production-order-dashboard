const { createTestApp, validOrder } = require('./helpers/testApp');
const { today, addDays } = require('../src/dates');

let db;
let api;
beforeEach(async () => ({ db, api } = await createTestApp()));
afterEach(() => db.destroy());

describe('POST /api/orders', () => {
  test('creates a Pending order and stores it', async () => {
    const input = validOrder();
    const res = await api.post('/api/orders').send(input);

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ ...input, id: 1, status: 'Pending' });
    expect(await db('orders').first()).toMatchObject({
      product_name: input.productName,
      quantity: input.quantity,
      due_date: input.dueDate,
      status: 'Pending',
    });
  });

  test('includes a priority score in the response', async () => {
    const order = validOrder({ quantity: 5000, dueDate: today() });
    const res = await api.post('/api/orders').send(order);
    expect(res.body.data.priorityScore).toBe(100);
  });

  test('trims the product name', async () => {
    const res = await api.post('/api/orders').send(validOrder({ productName: '  Gearbox  ' }));
    expect(res.body.data.productName).toBe('Gearbox');
  });

  test('accepts an order due today', async () => {
    const res = await api.post('/api/orders').send(validOrder({ dueDate: today() }));
    expect(res.status).toBe(201);
  });

  test.each([
    ['blank product name', { productName: '   ' }, 'productName'],
    ['missing product name', { productName: undefined }, 'productName'],
    ['zero quantity', { quantity: 0 }, 'quantity'],
    ['negative quantity', { quantity: -5 }, 'quantity'],
    ['fractional quantity', { quantity: 1.5 }, 'quantity'],
    ['quantity sent as text', { quantity: '10' }, 'quantity'],
    ['due date that does not exist', { dueDate: '2099-02-30' }, 'dueDate'],
    ['due date in another format', { dueDate: '31/12/2099' }, 'dueDate'],
    ['due date in the past', { dueDate: addDays(today(), -1) }, 'dueDate'],
  ])('rejects a %s', async (_name, overrides, field) => {
    const res = await api.post('/api/orders').send(validOrder(overrides));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toHaveLength(1);
    expect(res.body.error.details[0].field).toBe(field);
    expect(await db('orders').first()).toBeUndefined();
  });

  test('reports every invalid field at once', async () => {
    const res = await api.post('/api/orders').send({});
    expect(res.body.error.details.map((detail) => detail.field)).toEqual([
      'productName',
      'quantity',
      'dueDate',
    ]);
  });

  test('does not let the client choose the starting status', async () => {
    const res = await api.post('/api/orders').send(validOrder({ status: 'Completed' }));
    expect(res.status).toBe(400);
  });
});
