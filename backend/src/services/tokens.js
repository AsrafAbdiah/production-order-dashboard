const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');

const ALGORITHM = 'HS256';
const LIFETIME = '1h';

const issueToken = (user) =>
  jwt.sign({ username: user.username }, jwtSecret, {
    algorithm: ALGORITHM,
    expiresIn: LIFETIME,
    subject: String(user.id),
  });

/** Returns the user in the token, or null if it is expired, altered or malformed. */
function readToken(token) {
  try {
    // Naming the algorithm stops a token from choosing its own, such as "none".
    const { sub, username } = jwt.verify(token, jwtSecret, { algorithms: [ALGORITHM] });
    return { id: Number(sub), username };
  } catch {
    return null;
  }
}

module.exports = { issueToken, readToken };
