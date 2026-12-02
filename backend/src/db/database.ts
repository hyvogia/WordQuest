import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dbDir = import.meta.dirname;

export const db = new DatabaseSync(path.join(dbDir, 'app.db'));

export function initDatabase() {
  const schema = fs.readFileSync(path.join(dbDir, 'schema.sql'), 'utf-8');
  db.exec(schema);

  const row = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  if (row.count === 0) {
    const seed = fs.readFileSync(path.join(dbDir, 'seed.sql'), 'utf-8');
    db.exec(seed);
  }
}

initDatabase();
