const bcrypt = require('bcryptjs');

const HASH_COST = 12;

// Hash of a random value nobody knows, with the same cost as real ones.
const DECOY_HASH = '$2b$12$86IPNbKQ2Re9ttHxvK70uejZIlQR0ZSSCCgz50DJwvotAxRPYU1/u';

const hashPassword = (password) => bcrypt.hash(password, HASH_COST);

/**
 * Without a hash (unknown user) this still does the slow comparison, so response
 * times do not reveal which usernames exist.
 */
async function verifyPassword(password, hash) {
  const matches = await bcrypt.compare(password, hash ?? DECOY_HASH);
  return Boolean(hash) && matches;
}

module.exports = { hashPassword, verifyPassword };
