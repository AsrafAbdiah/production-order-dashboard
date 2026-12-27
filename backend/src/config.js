const crypto = require('node:crypto');
const path = require('node:path');

const backendRoot = path.resolve(__dirname, '..');
require('dotenv').config({ path: path.join(backendRoot, '.env'), quiet: true });

const { env } = process;
const isProduction = env.NODE_ENV === 'production';
const MIN_SECRET_LENGTH = 32;

/**
 * Production must supply its own secret. Elsewhere a random one is used, so a
 * guessable default can never reach a live server. The cost is that local
 * logins end on restart unless JWT_SECRET is set.
 */
function resolveJwtSecret() {
  if (!env.JWT_SECRET && !isProduction) return crypto.randomBytes(32).toString('hex');
  if ((env.JWT_SECRET ?? '').length < MIN_SECRET_LENGTH) {
    throw new Error(`JWT_SECRET must be set to at least ${MIN_SECRET_LENGTH} characters.`);
  }
  return env.JWT_SECRET;
}

module.exports = {
  port: Number(env.PORT) || 3000,
  databaseFile: path.resolve(backendRoot, env.DATABASE_FILE || './data/orders.sqlite3'),
  corsOrigin: env.CORS_ORIGIN || 'http://localhost:5173',
  businessTimezone: env.BUSINESS_TIMEZONE || 'Asia/Singapore',
  // The demo login is public, so production has to opt in to it.
  seedDemoData: env.SEED_DEMO_DATA ? env.SEED_DEMO_DATA === 'true' : !isProduction,
  jwtSecret: resolveJwtSecret(),
  trustProxyHops: Number(env.TRUST_PROXY_HOPS) || 0,
};
