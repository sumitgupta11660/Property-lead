'use strict';

const fs = require('node:fs');

function createPool(config, applicationName) {
  const connectionUrl = new URL(config.databaseUrl);
  // node-postgres replaces the explicit TLS object when these query parameters
  // are present. TLS is configured here so a downloaded CA can be used.
  for (const parameter of ['sslmode', 'sslrootcert', 'sslcert', 'sslkey']) {
    connectionUrl.searchParams.delete(parameter);
  }
  const ssl = { rejectUnauthorized: true };
  if (config.databaseCaCertPath) {
    try {
      ssl.ca = fs.readFileSync(config.databaseCaCertPath, 'utf8');
    } catch {
      throw new Error('DATABASE_CA_CERT_PATH could not be read. Check the certificate file path in .env.');
    }
  }
  const { Pool } = require('pg');
  return new Pool({
    connectionString: connectionUrl.toString(),
    max: config.databasePoolMax || 1,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl,
    application_name: applicationName,
  });
}

class PostgresStore {
  constructor(config) {
    this.pool = createPool(config, 'hero-homes-platform');
    this.pool.on('error', (error) => console.error('Unexpected idle PostgreSQL client error:', error));
  }
  async initialize() {
    await this.pool.query('SELECT 1');
    const { rows } = await this.pool.query("SELECT to_regclass('public.site_content') AS table_name");
    if (!rows[0]?.table_name) {
      throw new Error('Database tables are missing. Run `npm run db:migrate` from the project folder.');
    }
  }
  async readContent() {
    const { rows } = await this.pool.query('SELECT content FROM site_content WHERE id = 1');
    return rows[0]?.content || {};
  }
  async saveContent(content) {
    await this.pool.query(`INSERT INTO site_content (id, content) VALUES (1, $1::jsonb)
      ON CONFLICT (id) DO UPDATE SET content = EXCLUDED.content, updated_at = now()`, [JSON.stringify(content)]);
    return content;
  }
  async createLead(lead) {
    await this.pool.query(`INSERT INTO leads (id, name, phone, email, intent, message, status, created_at, source)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`, [lead.id, lead.name, lead.phone, lead.email || null, lead.intent, lead.message || null, lead.status, lead.createdAt, lead.source || null]);
    return lead;
  }
  async readLeads() {
    const { rows } = await this.pool.query(`SELECT id, name, phone, email, intent, message, status,
      created_at AS "createdAt", source FROM leads ORDER BY created_at DESC LIMIT 10000`);
    return rows.map((row) => ({ ...row, id: String(row.id) }));
  }
  async updateLead(id, status) {
    const { rows } = await this.pool.query(`UPDATE leads SET status = $2 WHERE id = $1
      RETURNING id, name, phone, email, intent, message, status, created_at AS "createdAt", source`, [id, status]);
    return rows[0] ? { ...rows[0], id: String(rows[0].id) } : null;
  }
  async countUsers() {
    const { rows } = await this.pool.query('SELECT count(*)::int AS count FROM team_users');
    return rows[0].count;
  }
  async findUserByEmail(email) {
    const { rows } = await this.pool.query(`SELECT id, email, name, role, password_salt AS salt,
      password_hash AS hash, created_at AS "createdAt" FROM team_users WHERE email = $1`, [email.toLowerCase()]);
    return rows[0] ? { ...rows[0], id: String(rows[0].id) } : null;
  }
  async findUserById(id) {
    const { rows } = await this.pool.query(`SELECT id, email, name, role, password_salt AS salt,
      password_hash AS hash, created_at AS "createdAt" FROM team_users WHERE id = $1`, [id]);
    return rows[0] ? { ...rows[0], id: String(rows[0].id) } : null;
  }
  async readUsers() {
    const { rows } = await this.pool.query(`SELECT id, email, name, role, password_salt AS salt,
      password_hash AS hash, created_at AS "createdAt" FROM team_users ORDER BY created_at`);
    return rows.map((row) => ({ ...row, id: String(row.id) }));
  }
  async createUser(user) {
    try {
      await this.pool.query(`INSERT INTO team_users (id, email, name, role, password_salt, password_hash, created_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7)`, [user.id, user.email, user.name, user.role, user.salt, user.hash, user.createdAt]);
      return true;
    } catch (error) {
      if (error.code === '23505') return false;
      throw error;
    }
  }
  async deleteUser(id) {
    const { rowCount } = await this.pool.query('DELETE FROM team_users WHERE id = $1', [id]);
    return rowCount > 0;
  }
  async close() {
    await this.pool.end();
  }
}

module.exports = { PostgresStore, createPool };
