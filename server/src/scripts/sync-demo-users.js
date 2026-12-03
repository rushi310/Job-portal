/**
 * sync-demo-users.js — Updates demo accounts that already exist in the database.
 * Usage: npm run sync-demo-users
 *
 * 1. Copies the names in data/users.json onto the existing demo accounts (the seed never changes
 *    existing records, so an edited name would otherwise not appear).
 * 2. Only when SEED_ADMIN_PASSWORD is set in the shell for this one command: gives the demo admin
 *    (admin@freshhire.com) that password — for when the one chosen at seed time is forgotten.
 *    It is hashed before storing and never printed or saved.
 *
 * Run it on purpose; the server never runs it by itself.
 */

const { config } = require('../config/env');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const { syncDemoUserNames, resetAdminPassword } = require('../services/seed-service');

const DEMO_ADMIN_EMAIL = 'admin@freshhire.com';
const STRONG_PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{12,128}$/;

function readNewAdminPassword() {
  const password = process.env.SEED_ADMIN_PASSWORD || '';
  if (password && !STRONG_PASSWORD_PATTERN.test(password)) {
    throw new Error('SEED_ADMIN_PASSWORD must be 12+ characters with an uppercase letter, a lowercase letter and a number.');
  }
  return password;
}

async function run() {
  const adminPassword = readNewAdminPassword(); // checked before connecting
  await connectDatabase(config.mongodbUri);

  const renamed = await syncDemoUserNames();
  console.info(`Demo account names updated: ${renamed}`);

  if (adminPassword) {
    const found = await resetAdminPassword(DEMO_ADMIN_EMAIL, adminPassword);
    console.info(found
      ? `Admin password changed for ${DEMO_ADMIN_EMAIL} (it is now your SEED_ADMIN_PASSWORD).`
      : `No admin account ${DEMO_ADMIN_EMAIL} found — run "npm run seed" first.`);
  } else {
    console.info('Admin password not changed (SEED_ADMIN_PASSWORD was not set).');
  }
}

run()
  .catch((error) => {
    console.error(`Sync failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => disconnectDatabase());
