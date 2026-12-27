const { createTestApp } = require('./helpers/testApp');

let db;
let api;
beforeEach(async () => ({ db, api } = await createTestApp()));
afterEach(() => db.destroy());

describe('error handling', () => {
  test('returns JSON for an unknown route', async () => {
    const res = await api.get('/api/nothing');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  test('rejects malformed JSON', async () => {
    const res = await api
      .post('/api/orders')
      .set('Content-Type', 'application/json')
      .send('{"productName":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  test('hides internal details when something unexpected fails', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    await db.schema.dropTable('orders');

    const res = await api.get('/api/orders');

    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(res.body)).not.toMatch(/no such table|select/i);
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
