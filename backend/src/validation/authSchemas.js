const { z } = require('zod');

const loginBody = z.strictObject({
  username: z
    .string({ error: 'Username is required.' })
    .trim()
    .toLowerCase()
    .min(1, 'Username is required.')
    .max(60, 'Username must be 60 characters or fewer.'),
  password: z
    .string({ error: 'Password is required.' })
    .min(1, 'Password is required.')
    // bcrypt ignores everything after 72 bytes.
    .max(72, 'Password must be 72 characters or fewer.'),
});

module.exports = { loginBody };
