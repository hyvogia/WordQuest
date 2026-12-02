import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dbDir = import.meta.dirname;

export const db = new DatabaseSync(path.join(dbDir, 'app.db'));

export function initDatabase() {
  const schema = fs.readFileSync(path.join(dbDir, 'schema.sql'), 'utf-8');
  db.exec(schema);

  // Fetch column metadata for questions to add image_data to older databases if missing
  const questionColumns = db.prepare(`
    PRAGMA table_info(questions)
  `).all() as Array<{ name: string }>;
  const hasImageData = questionColumns.some((col) => col.name === 'image_data');
  if (!hasImageData) {
    db.exec('ALTER TABLE questions ADD COLUMN image_data TEXT');
  }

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
