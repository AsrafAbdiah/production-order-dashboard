const path = require('node:path');

const backendRoot = path.resolve(__dirname, '..');
require('dotenv').config({ path: path.join(backendRoot, '.env'), quiet: true });

module.exports = {
  port: Number(process.env.PORT) || 3000,
  databaseFile: path.resolve(backendRoot, process.env.DATABASE_FILE || './data/orders.sqlite3'),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  businessTimezone: process.env.BUSINESS_TIMEZONE || 'Asia/Singapore',
  seedDemoData: process.env.SEED_DEMO_DATA !== 'false',
};
