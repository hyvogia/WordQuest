import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { Sequelize } from 'sequelize';
import type { Options, Transaction } from 'sequelize';

const dbDir = import.meta.dirname;
const dbHost = process.env.DB_HOST || 'localhost';
const dbPort = Number(process.env.DB_PORT) || 5432;
const dbUser = process.env.DB_USER || 'postgres';
const dbPassword = process.env.DB_PASSWORD ?? '';
const dbName = process.env.DB_NAME || 'wordquest-db';

const baseOptions: Options = {
  dialect: 'postgres',
  logging: false,
  pool: {
    max: Number(process.env.DB_POOL_LIMIT) || 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
};

if (process.env.DB_SSL === 'true') {
  baseOptions.dialectOptions = {
    ssl: {
      require: true,
      rejectUnauthorized: false,
    },
  };
}

export const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, baseOptions)
  : new Sequelize(dbName, dbUser, dbPassword, {
      ...baseOptions,
      host: dbHost,
      port: dbPort,
    });

export async function withTransaction<T>(fn: (transaction: Transaction) => Promise<T>): Promise<T> {
  return sequelize.transaction(fn);
}

async function ensureDatabaseExists(): Promise<void> {
  if (process.env.DATABASE_URL) return;

  const client = new pg.Client({
    host: dbHost,
    port: dbPort,
    user: dbUser,
    password: dbPassword,
    database: 'postgres',
  });

  try {
    await client.connect();
    const res = await client.query<{ exists: number }>(
      'SELECT 1 AS exists FROM pg_database WHERE datname = $1',
      [dbName]
    );
    if (res.rowCount === 0) {
      const safeName = dbName.replace(/"/g, '""');
      await client.query(`CREATE DATABASE "${safeName}"`);
    }
  } finally {
    await client.end().catch(() => {
      /* ignore close error */
    });
  }
}

async function resetSequences(): Promise<void> {
  const sequenceTargets: Array<[string, string]> = [
    ['users', 'user_id'],
    ['quizzes', 'quiz_id'],
    ['questions', 'question_id'],
    ['question_options', 'option_id'],
    ['game_sessions', 'session_id'],
    ['session_players', 'session_player_id'],
    ['player_answers', 'answer_id'],
  ];

  for (const [table, pk] of sequenceTargets) {
    await sequelize.query(
      `
        SELECT setval(
          pg_get_serial_sequence('${table}', '${pk}'),
          COALESCE((SELECT MAX(${pk}) FROM ${table}), 1),
          (SELECT COUNT(*) > 0 FROM ${table})
        )
      `
    );
  }
}

async function ensureNullableTimestampColumns(): Promise<void> {
  const timestampColumns: Array<[string, string]> = [
    ['users', 'created_at'],
    ['quizzes', 'created_at'],
    ['game_sessions', 'created_at'],
    ['session_players', 'joined_at'],
    ['player_answers', 'answered_at'],
  ];

  for (const [table, column] of timestampColumns) {
    await sequelize.query(
      `
        ALTER TABLE ${table}
          ALTER COLUMN ${column} DROP NOT NULL,
          ALTER COLUMN ${column} SET DEFAULT CURRENT_TIMESTAMP
      `
    );
  }
}

export async function initDatabase(): Promise<void> {
  try {
    await ensureDatabaseExists();
  } catch (err) {
    // Managed Postgres (e.g. RDS) may deny connecting to system DB or creating DB when already provisioned
    console.warn('Skipping CREATE DATABASE step:', err instanceof Error ? err.message : err);
  }

  await import('./models.ts');
  await sequelize.authenticate();
  await sequelize.sync();
  await ensureNullableTimestampColumns();

  const [countRows] = await sequelize.query('SELECT COUNT(*)::int AS count FROM users');
  const count = Number((countRows as Array<{ count: number }>)[0]?.count ?? 0);
  if (count === 0) {
    const seedSql = fs.readFileSync(path.join(dbDir, 'seed.sql'), 'utf-8');
    await sequelize.query(seedSql);
  }

  await resetSequences();
}
