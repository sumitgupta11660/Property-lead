'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { getConfig } = require('../config/env');
const { createPool } = require('../utils/postgres-store');

async function migrate() {
  const rootDir = path.resolve(__dirname, '../..');
  const config = getConfig(rootDir);
  if (!config.databaseUrl) throw new Error('Set DATABASE_URL in .env before running migrations.');
  const pool = createPool({ ...config, databasePoolMax: 1 }, 'hero-homes-migrations');
  const client = await pool.connect();
  try {
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      name text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )`);
    const migrationsDir = path.join(rootDir, 'migrations');
    const files = fs.readdirSync(migrationsDir).filter((file) => /^\d+_[a-z0-9_-]+\.sql$/i.test(file)).sort();
    for (const name of files) {
      const alreadyApplied = await client.query('SELECT 1 FROM schema_migrations WHERE name = $1', [name]);
      if (alreadyApplied.rowCount) continue;
      await client.query('BEGIN');
      try {
        await client.query(fs.readFileSync(path.join(migrationsDir, name), 'utf8'));
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
        await client.query('COMMIT');
        console.log(`Applied ${name}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
    if (!files.length) console.log('No database migration files found.');
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((error) => {
  console.error('Database migration failed:', error.message);
  process.exitCode = 1;
});
