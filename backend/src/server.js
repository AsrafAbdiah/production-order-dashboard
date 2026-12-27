const config = require('./config');
const { createDb } = require('../db/connection');
const { createApp } = require('./app');

async function start() {
  const db = createDb();
  await db.migrate.latest();
  if (config.seedDemoData) await db.seed.run();

  const server = createApp({ db }).listen(config.port, (error) => {
    if (error) throw error;
    console.log(`API listening on http://localhost:${config.port}`);
  });

  // Finish requests already in progress before closing the database.
  const shutdown = () => server.close(() => db.destroy());
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((error) => {
  console.error('The API could not start:', error);
  process.exit(1);
});
