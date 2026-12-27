/**
 * Measures the requests the dashboard makes against 100,000 orders, with and without the indexes.
 * Runs the real app on a temporary database. Usage: npm run benchmark
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { createDb } = require('../db/connection');
const { createApp } = require('../src/app');
const { addDays } = require('../src/dates');
const { ORDER_STATUS } = require('../src/services/orderStatus');
const { issueToken } = require('../src/services/tokens');

const ORDER_COUNT = 100_000;
const BATCH_SIZE = 100; // SQLite limits the number of values in one insert.
const WARM_UP_REQUESTS = 20;
const MEASURED_REQUESTS = 100;
const PAGE_SIZE = 25; // The same as the dashboard.

const REQUESTS = {
  'First page': `?limit=${PAGE_SIZE}`,
  'First page, Pending only': `?limit=${PAGE_SIZE}&status=Pending`,
  Search: `?limit=${PAGE_SIZE}&search=part 4242`,
  'Last page': `?limit=${PAGE_SIZE}&page=${ORDER_COUNT / PAGE_SIZE}`,
  Summary: '/summary',
};

async function insertOrders(db) {
  const statuses = Object.values(ORDER_STATUS);
  const createdAt = new Date().toISOString();

  for (let start = 0; start < ORDER_COUNT; start += BATCH_SIZE) {
    const batch = Array.from({ length: BATCH_SIZE }, (_, offset) => ({
      product_name: `Part ${start + offset}`,
      quantity: 1 + ((start + offset) % 9000),
      status: statuses[(start + offset) % statuses.length],
      due_date: addDays('2026-01-01', (start * 7 + offset) % 900),
      created_at: createdAt,
      updated_at: createdAt,
    }));
    await db('orders').insert(batch);
  }
}

/** Sends requests one after another and returns the median time in milliseconds. */
async function medianTime(url, headers) {
  const times = [];
  for (let count = 0; count < WARM_UP_REQUESTS + MEASURED_REQUESTS; count += 1) {
    const start = performance.now();
    const response = await fetch(url, { headers });
    await response.json();
    if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
    if (count >= WARM_UP_REQUESTS) times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  return times[Math.floor(times.length / 2)];
}

async function measureAll(baseUrl, headers) {
  const results = {};
  for (const [name, request] of Object.entries(REQUESTS)) {
    results[name] = await medianTime(`${baseUrl}${request}`, headers);
  }
  return results;
}

async function main() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'orders-benchmark-'));
  const db = createDb(path.join(directory, 'orders.sqlite3'));
  const server = createApp({ db }).listen(0);

  try {
    await once(server, 'listening');
    await db.migrate.latest();
    await insertOrders(db);

    const baseUrl = `http://localhost:${server.address().port}/api/orders`;
    const headers = { Authorization: `Bearer ${issueToken({ id: 1, username: 'benchmark' })}` };

    const withIndexes = await measureAll(baseUrl, headers);
    await db.raw('DROP INDEX orders_open_first_idx');
    await db.raw('DROP INDEX orders_status_due_date_idx');
    const withoutIndexes = await measureAll(baseUrl, headers);

    console.log(`Median response time with ${ORDER_COUNT} orders`);
    console.table(
      Object.fromEntries(
        Object.keys(REQUESTS).map((name) => [
          name,
          {
            'With indexes (ms)': withIndexes[name].toFixed(1),
            'Without (ms)': withoutIndexes[name].toFixed(1),
          },
        ]),
      ),
    );
  } finally {
    server.close();
    await db.destroy();
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
