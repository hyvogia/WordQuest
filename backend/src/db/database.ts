import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dbDir = import.meta.dirname;

export const db = new DatabaseSync(path.join(dbDir, 'app.db'));

function ensureColumnExists(tableName: string, columnName: string, columnDef: string) {
  // Check table metadata before altering so existing app.db files migrate safely
  const columns = db.prepare(`PRAGMA table_info(${tableName})`).all() as Array<{ name: string }>;
  const hasColumn = columns.some((col) => col.name === columnName);
  if (!hasColumn) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDef}`);
  }
}

export function initDatabase() {
  const schema = fs.readFileSync(path.join(dbDir, 'schema.sql'), 'utf-8');
  db.exec(schema);

  ensureColumnExists('quizzes', 'cover_image', 'TEXT');
  ensureColumnExists('questions', 'image_data', 'TEXT');
  ensureColumnExists('game_sessions', 'question_phase', "TEXT NOT NULL DEFAULT 'QUESTION'");

  // Count existing users so seed.sql only runs once on a fresh database
  const row = db.prepare(`
    SELECT COUNT(*) AS count
    FROM users
  `).get() as { count: number };
  if (row.count === 0) {
    const seed = fs.readFileSync(path.join(dbDir, 'seed.sql'), 'utf-8');
    db.exec(seed);
  }
}

initDatabase();
