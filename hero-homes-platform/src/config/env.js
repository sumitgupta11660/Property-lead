'use strict';

const fs = require('node:fs');
const path = require('node:path');

function loadEnvFile(rootDir) {
  const file = path.join(rootDir, '.env');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
}

function getConfig(rootDir) {
  loadEnvFile(rootDir);
  const port = Number(process.env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be a valid TCP port.');
  const nodeEnv = process.env.NODE_ENV || 'development';
  const databaseUrl = (process.env.DATABASE_URL || '').trim();
  if (databaseUrl) {
    try {
      const parsed = new URL(databaseUrl);
      if (!['postgres:', 'postgresql:'].includes(parsed.protocol) || !parsed.hostname) throw new Error('invalid protocol or host');
    } catch {
      throw new Error('DATABASE_URL is malformed. Copy the full PostgreSQL URI from Supabase Connect and percent-encode reserved password characters.');
    }
  }
  const allowedOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
    .map((origin) => {
      let parsed;
      try { parsed = new URL(origin); } catch {
        throw new Error('CORS_ORIGINS must be comma-separated full origins, for example https://www.example.com.');
      }
      if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin || origin === '*') {
        throw new Error('CORS_ORIGINS entries must be exact origins without paths or wildcards.');
      }
      return parsed.origin;
    });
  if (nodeEnv === 'production' && (process.env.SESSION_SECRET || '').length < 32) {
    throw new Error('Set SESSION_SECRET to at least 32 random characters before starting in production.');
  }
  if (nodeEnv === 'production' && !databaseUrl) {
    throw new Error('Set DATABASE_URL before starting in production; JSON file storage is development-only.');
  }
  if (nodeEnv === 'production' && !allowedOrigins.length) {
    throw new Error('Set CORS_ORIGINS to your exact Vercel site origin before starting in production.');
  }
  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length < 12) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters.');
  }
  const databasePoolMax = Number(process.env.DB_POOL_MAX || 5);
  if (!Number.isInteger(databasePoolMax) || databasePoolMax < 1 || databasePoolMax > 20) {
    throw new Error('DB_POOL_MAX must be a whole number from 1 to 20.');
  }
  return Object.freeze({
    rootDir,
    port,
    nodeEnv,
    adminEmail: process.env.ADMIN_EMAIL || '',
    adminPassword: process.env.ADMIN_PASSWORD || '',
    sessionSecret: process.env.SESSION_SECRET || '',
    databaseUrl,
    databaseCaCertPath: process.env.DATABASE_CA_CERT_PATH
      ? path.resolve(rootDir, process.env.DATABASE_CA_CERT_PATH)
      : '',
    databasePoolMax,
    allowedOrigins: allowedOrigins.length ? allowedOrigins : ['http://localhost:3000', 'http://127.0.0.1:3000'],
    bodyLimitBytes: 7 * 1024 * 1024,
    uploadLimitBytes: 5 * 1024 * 1024,
    sessionDurationMs: 8 * 60 * 60 * 1000,
  });
}

module.exports = { getConfig };
