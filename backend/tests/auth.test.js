const jwt = require('jsonwebtoken');
const { createTestApp, validOrder } = require('./helpers/testApp');
const { jwtSecret } = require('../src/config');
const { hashPassword } = require('../src/services/passwords');
const { MAX_FAILED_ATTEMPTS } = require('../src/middleware/loginRateLimit');

const USERNAME = 'alex';
const PASSWORD = 'correct-password';

let passwordHash;
let db;
let anonymous;

beforeAll(async () => {
  passwordHash = await hashPassword(PASSWORD);
});
beforeEach(async () => {
  ({ db, anonymous } = await createTestApp());
  await db('users').insert({
    username: USERNAME,
    password_hash: passwordHash,
    created_at: '2026-01-01T00:00:00.000Z',
  });
});
afterEach(() => db.destroy());

const login = (body) => anonymous.post('/api/auth/login').send(body);
const listWith = (header) => anonymous.get('/api/orders').set('Authorization', header);

describe('POST /api/auth/login', () => {
  test('returns a token that opens the orders API and lasts one hour', async () => {
    const res = await login({ username: ' Alex ', password: PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.data.user).toEqual({ username: USERNAME });
    const { iat, exp } = jwt.decode(res.body.data.token);
    expect(exp - iat).toBe(60 * 60);
    expect((await listWith(`Bearer ${res.body.data.token}`)).status).toBe(200);
  });

  test('gives the same answer for a wrong password and an unknown user', async () => {
    const wrongPassword = await login({ username: USERNAME, password: 'wrong' });
    const unknownUser = await login({ username: 'nobody', password: PASSWORD });

    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(unknownUser.body).toEqual(wrongPassword.body);
  });

  test('requires a username and a password', async () => {
    const res = await login({});
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((detail) => detail.field)).toEqual(['username', 'password']);
  });

  test('blocks further attempts after too many failures', async () => {
    for (let attempt = 0; attempt < MAX_FAILED_ATTEMPTS; attempt += 1) {
      expect((await login({})).status).toBe(400);
    }
    const res = await login({ username: USERNAME, password: PASSWORD });
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('TOO_MANY_REQUESTS');
  });
});

describe('protected order routes', () => {
  test.each([
    ['get', '/api/orders'],
    ['post', '/api/orders'],
    ['patch', '/api/orders/1'],
    ['get', '/api/orders/summary'],
  ])('%s %s needs a login', async (method, path) => {
    const res = await anonymous[method](path).send(validOrder());
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  const claims = { sub: '1', username: USERNAME };
  test.each([
    ['a malformed token', 'Bearer nonsense'],
    ['another scheme', `Basic ${jwt.sign(claims, jwtSecret)}`],
    ['an expired token', `Bearer ${jwt.sign(claims, jwtSecret, { expiresIn: -1 })}`],
    ['a token signed with another secret', `Bearer ${jwt.sign(claims, 'another-secret')}`],
    ['an unsigned token', `Bearer ${jwt.sign(claims, null, { algorithm: 'none' })}`],
  ])('rejects %s', async (_name, header) => {
    expect((await listWith(header)).status).toBe(401);
  });

  test('leaves the health check open', async () => {
    expect((await anonymous.get('/api/health')).status).toBe(200);
  });
});
