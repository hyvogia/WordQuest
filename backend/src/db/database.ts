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

let connectionStopped = false;
let closingPromise: Promise<void> | null = null;

export function isCircuitBreakerError(err: unknown): boolean {
  const candidates: unknown[] = [err];
  if (err && typeof err === 'object') {
    const obj = err as { parent?: unknown; original?: unknown };
    if (obj.parent) candidates.push(obj.parent);
    if (obj.original) candidates.push(obj.original);
  }
  return candidates.some((item) => {
    if (!item || typeof item !== 'object') return false;
    const record = item as { code?: unknown; message?: unknown };
    const code = typeof record.code === 'string' ? record.code : '';
    const message = typeof record.message === 'string' ? record.message : '';
    return (
      code.toUpperCase() === 'ECIRCUITBREAKER' ||
      message.toUpperCase().includes('ECIRCUITBREAKER') ||
      message.toLowerCase().includes('too many authentication failures')
    );
  });
}

function isAuthError(err: unknown): boolean {
  const candidates: unknown[] = [err];
  if (err && typeof err === 'object') {
    const obj = err as { parent?: unknown; original?: unknown };
    if (obj.parent) candidates.push(obj.parent);
    if (obj.original) candidates.push(obj.original);
  }
  return candidates.some((item) => {
    if (!item || typeof item !== 'object') return false;
    const code = (item as { code?: unknown }).code;
    return code === '28P01' || code === '28000';
  });
}

export async function stopDatabaseConnections(): Promise<void> {
  if (!connectionStopped) {
    connectionStopped = true;
    console.error('Database connection stopped: ECIRCUITBREAKER triggered. Closing connection pool.');
  }
  if (!closingPromise) {
    closingPromise = sequelize.close().catch(() => {
      /* ignore close errors */
    });
  }
  await closingPromise;
}

const baseOptions: Options = {
  dialect: 'postgres',
  logging: false,
  retry: { max: 0 },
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

sequelize.addHook('beforeConnect', () => {
  if (connectionStopped) {
    throw new Error('Database connection stopped due to ECIRCUITBREAKER');
  }
});

const connectionManager = sequelize.connectionManager as unknown as {
  _connect?: (config: unknown) => Promise<unknown>;
};
if (typeof connectionManager._connect === 'function') {
  const originalConnect = connectionManager._connect.bind(connectionManager);
  connectionManager._connect = async (config: unknown) => {
    if (connectionStopped) {
      throw new Error('Database connection stopped due to ECIRCUITBREAKER');
    }
    try {
      return await originalConnect(config);
    } catch (err) {
      if (isCircuitBreakerError(err)) {
        await stopDatabaseConnections();
      }
      throw err;
    }
  };
}

export async function withTransaction<T>(fn: (transaction: Transaction) => Promise<T>): Promise<T> {
  if (connectionStopped) {
    throw new Error('Database connection stopped due to ECIRCUITBREAKER');
  }
  try {
    return await sequelize.transaction(fn);
  } catch (err) {
    if (isCircuitBreakerError(err)) {
      await stopDatabaseConnections();
    }
    throw err;
  }
}

async function ensureDatabaseExists(): Promise<void> {
  if (process.env.DATABASE_URL || connectionStopped) return;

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
  if (connectionStopped) {
    throw new Error('Database connection stopped due to ECIRCUITBREAKER');
  }

  try {
    try {
      await ensureDatabaseExists();
    } catch (err) {
      if (isCircuitBreakerError(err)) {
        await stopDatabaseConnections();
        throw err;
      }
      if (isAuthError(err)) {
        throw err;
      }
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
  } catch (err) {
    if (isCircuitBreakerError(err)) {
      await stopDatabaseConnections();
    }
    throw err;
  }
}
