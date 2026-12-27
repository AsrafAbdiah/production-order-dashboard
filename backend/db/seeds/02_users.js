const { hashPassword } = require('../../src/services/passwords');

// Public demo login, only for sample data. Never reuse it for a real account.
const DEMO_USER = { username: 'manager', password: 'demo-manager-2026' };

/** Only fills an empty table, so it never changes real accounts. */
exports.seed = async (knex) => {
  const existing = await knex('users').first('id');
  if (existing) return;

  await knex('users').insert({
    username: DEMO_USER.username,
    password_hash: await hashPassword(DEMO_USER.password),
    created_at: new Date().toISOString(),
  });
};
