/** The only module that knows how users are stored. */
function createUserRepository(db) {
  return {
    async findByUsername(username) {
      const row = await db('users').where({ username }).first();
      return row
        ? { id: row.id, username: row.username, passwordHash: row.password_hash }
        : null;
    },
  };
}

module.exports = { createUserRepository };
