const { createTestApp } = require('./helpers/testApp');

let db;
let api;
beforeEach(async () => ({ db, api } = await createTestApp()));
afterEach(() => db.destroy());

const insertOrders = (orders) =>
  db('orders').insert(
    orders.map(([product_name, due_date, status]) => ({
      product_name,
      due_date,
      status,
      quantity: 1,
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-01-01T00:00:00.000Z',
    })),
  );

const names = (res) => res.body.data.map((order) => order.productName);

describe('GET /api/orders', () => {
  test('returns an empty page when there are no orders', async () => {
    const res = await api.get('/api/orders');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      data: [],
      meta: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
        statusCounts: { Pending: 0, 'In Progress': 0, Completed: 0 },
      },
    });
  });

  test('sorts by due date, earliest first', async () => {
    await insertOrders([
      ['Later', '2027-03-01', 'Pending'],
      ['Sooner', '2027-01-01', 'Pending'],
    ]);
    expect(names(await api.get('/api/orders'))).toEqual(['Sooner', 'Later']);
  });

  test('puts completed orders after open ones, whatever their due date', async () => {
    await insertOrders([
      ['Done long ago', '2026-01-01', 'Completed'],
      ['Open', '2027-03-01', 'In Progress'],
    ]);
    expect(names(await api.get('/api/orders'))).toEqual(['Open', 'Done long ago']);
  });

  test('splits results into pages without gaps or repeats', async () => {
    await insertOrders(['A', 'B', 'C', 'D', 'E'].map((name) => [name, '2027-01-01', 'Pending']));

    const first = await api.get('/api/orders?limit=2&page=1');
    const last = await api.get('/api/orders?limit=2&page=3');

    expect(names(first)).toEqual(['A', 'B']);
    expect(names(last)).toEqual(['E']);
    expect(first.body.meta).toMatchObject({ page: 1, limit: 2, total: 5, totalPages: 3 });
  });

  test('filters by status, and still counts the other statuses', async () => {
    await insertOrders([
      ['A', '2027-01-01', 'Pending'],
      ['B', '2027-01-02', 'Completed'],
    ]);
    const res = await api.get('/api/orders').query({ status: 'Completed' });
    expect(names(res)).toEqual(['B']);
    expect(res.body.meta.total).toBe(1);
    expect(res.body.meta.statusCounts).toEqual({ Pending: 1, 'In Progress': 0, Completed: 1 });
  });

  describe('search', () => {
    beforeEach(() =>
      insertOrders([
        ['Steel Bracket', '2027-01-01', 'Pending'],
        ['Steel Pump', '2027-01-02', 'Completed'],
        ['100% Cotton_Pad', '2027-01-03', 'Pending'],
      ]),
    );

    test.each([
      ['part of a name in any case', 'sTEEL', ['Steel Bracket', 'Steel Pump']],
      ['an order ID as shown on screen', 'PO-0002', ['Steel Pump']],
      ['an order ID as a plain number', '3', ['100% Cotton_Pad']],
      ['% as an ordinary character', '%', ['100% Cotton_Pad']],
      ['_ as an ordinary character', 'n_p', ['100% Cotton_Pad']],
      ['nothing when no order matches', 'gearbox', []],
      ['everything when the search is blank', '  ', ['Steel Bracket', '100% Cotton_Pad', 'Steel Pump']],
    ])('finds %s', async (_name, search, expected) => {
      expect(names(await api.get('/api/orders').query({ search }))).toEqual(expected);
    });

    test('works together with a status and limits the counts', async () => {
      const res = await api.get('/api/orders').query({ search: 'steel', status: 'Pending' });
      expect(names(res)).toEqual(['Steel Bracket']);
      expect(res.body.meta.statusCounts).toEqual({ Pending: 1, 'In Progress': 0, Completed: 1 });
    });
  });

  test.each(['page=0', 'limit=101', 'limit=abc', 'status=Lost'])('rejects ?%s', async (query) => {
    const res = await api.get(`/api/orders?${query}`);
    expect(res.status).toBe(400);
  });
});
