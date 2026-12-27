const request = require('supertest');
const { createDb } = require('../../db/connection');
const { createApp } = require('../../src/app');
const { today, addDays } = require('../../src/dates');

/** Starts the real app on its own empty in-memory database. */
async function createTestApp() {
  const db = createDb(':memory:');
  await db.migrate.latest();
  return { db, api: request(createApp({ db })) };
}

const validOrder = (overrides = {}) => ({
  productName: 'Steel Bracket',
  quantity: 100,
  dueDate: addDays(today(), 7),
  ...overrides,
});

module.exports = { createTestApp, validOrder };
