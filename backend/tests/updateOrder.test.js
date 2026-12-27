const { createTestApp, validOrder } = require('./helpers/testApp');

let db;
let api;
beforeEach(async () => ({ db, api } = await createTestApp()));
afterEach(() => db.destroy());

async function createOrderWithStatus(status) {
  const res = await api.post('/api/orders').send(validOrder());
  await db('orders').where({ id: res.body.data.id }).update({ status });
  return res.body.data.id;
}

const setStatus = (id, status) => api.patch(`/api/orders/${id}`).send({ status });

describe('PATCH /api/orders/:id', () => {
  test.each([
    ['Pending', 'In Progress'],
    ['In Progress', 'Pending'],
    ['In Progress', 'Completed'],
  ])('allows %s to %s', async (from, to) => {
    const id = await createOrderWithStatus(from);
    const res = await setStatus(id, to);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe(to);
    expect((await db('orders').first()).status).toBe(to);
  });

  test.each([
    ['Pending', 'Completed'],
    ['Pending', 'Pending'],
    ['Completed', 'Pending'],
    ['Completed', 'In Progress'],
  ])('refuses %s to %s', async (from, to) => {
    const id = await createOrderWithStatus(from);
    const res = await setStatus(id, to);

    expect(res.status).toBe(409);
    expect((await db('orders').first()).status).toBe(from);
  });

  test('explains when the order already has that status', async () => {
    const id = await createOrderWithStatus('In Progress');
    const res = await setStatus(id, 'In Progress');
    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('This order is already In Progress.');
  });

  test('tells the client which statuses may come next', async () => {
    const id = await createOrderWithStatus('Pending');
    const res = await setStatus(id, 'In Progress');
    expect(res.body.data.nextStatuses).toEqual(['Pending', 'Completed']);
  });

  test('lets only one of two simultaneous changes win', async () => {
    const id = await createOrderWithStatus('In Progress');
    const responses = await Promise.all([setStatus(id, 'Pending'), setStatus(id, 'Completed')]);
    expect(responses.map((res) => res.status).sort()).toEqual([200, 409]);
  });

  test('returns 404 for an unknown order', async () => {
    expect((await setStatus(999, 'Pending')).status).toBe(404);
  });

  test.each([
    ['an unknown status', '1', { status: 'Lost' }],
    ['a missing status', '1', {}],
    ['fields other than status', '1', { status: 'Pending', quantity: 5 }],
    ['an ID that is not a number', 'abc', { status: 'Pending' }],
  ])('rejects %s', async (_name, id, body) => {
    const res = await api.patch(`/api/orders/${id}`).send(body);
    expect(res.status).toBe(400);
  });
});
