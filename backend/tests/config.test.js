const originalEnv = process.env;
afterEach(() => {
  process.env = originalEnv;
});

/** Loads a fresh copy of the config. Values set here win over any local .env file. */
function loadConfig(overrides) {
  process.env = { ...originalEnv, JWT_SECRET: '', SEED_DEMO_DATA: '', ...overrides };
  let config;
  jest.isolateModules(() => {
    config = require('../src/config');
  });
  return config;
}

describe('config', () => {
  test.each([
    ['missing', ''],
    ['too short', 'short'],
  ])('refuses to start in production when JWT_SECRET is %s', (_name, JWT_SECRET) => {
    expect(() => loadConfig({ NODE_ENV: 'production', JWT_SECRET })).toThrow(/JWT_SECRET/);
  });

  test('uses a different random secret each time outside production', () => {
    const [first, second] = [loadConfig(), loadConfig()];
    expect(first.jwtSecret).toHaveLength(64);
    expect(first.jwtSecret).not.toBe(second.jwtSecret);
  });

  test('adds the public demo login in production only when asked to', () => {
    const production = { NODE_ENV: 'production', JWT_SECRET: 'x'.repeat(32) };
    expect(loadConfig().seedDemoData).toBe(true);
    expect(loadConfig(production).seedDemoData).toBe(false);
    expect(loadConfig({ ...production, SEED_DEMO_DATA: 'true' }).seedDemoData).toBe(true);
  });
});
