const { UnauthorizedError } = require('../errors/AppError');
const { verifyPassword } = require('./passwords');
const { issueToken } = require('./tokens');

function createAuthService(userRepository) {
  return {
    async login({ username, password }) {
      const user = await userRepository.findByUsername(username);
      const isValid = await verifyPassword(password, user?.passwordHash);

      // One message for both cases, so it does not confirm that a username exists.
      if (!isValid) throw new UnauthorizedError('Incorrect username or password.');

      return { token: issueToken(user), user: { username: user.username } };
    },
  };
}

module.exports = { createAuthService };
