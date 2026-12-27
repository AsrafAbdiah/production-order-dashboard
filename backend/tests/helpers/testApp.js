const request = require('supertest');
const { createDb } = require('../../db/connection');
const { createApp } = require('../../src/app');
const { issueToken } = require('../../src/services/tokens');
const { today, addDays } = require('../../src/dates');

/**
 * Starts the real app on its own empty in-memory database.
 * `api` sends a valid login token with every request; `anonymous` sends none.
 */
async function createTestApp() {
  const db = createDb(':memory:');
  await db.migrate.latest();

  const app = createApp({ db });
  const token = issueToken({ id: 1, username: 'tester' });
  return {
    db,
    api: request.agent(app).set('Authorization', `Bearer ${token}`),
    anonymous: request(app),
  };
}

const validOrder = (overrides = {}) => ({
  productName: 'Steel Bracket',
  quantity: 100,
  dueDate: addDays(today(), 7),
  ...overrides,
});

module.exports = { createTestApp, validOrder };
