import { db } from '../db/database.ts';
import type { User, UserWithPassword } from '../models/userModel.ts';

const findUserByUsernameStmt = db.prepare(`
  SELECT user_id, username, password_hash, created_at
  FROM users
  WHERE username = ?
`);

const findPublicUserByIdStmt = db.prepare(`
  SELECT user_id, username, created_at
  FROM users
  WHERE user_id = ?
`);

const insertUserStmt = db.prepare(`
  INSERT INTO users (username, password_hash)
  VALUES (?, ?)
`);

function findByUsername(username: string): UserWithPassword | undefined {
  return findUserByUsernameStmt.get(username) as unknown as UserWithPassword | undefined;
}

function findById(userId: number): User | undefined {
  return findPublicUserByIdStmt.get(userId) as unknown as User | undefined;
}

function create(username: string, passwordHash: string): User {
  const result = insertUserStmt.run(username, passwordHash);
  const userId = Number(result.lastInsertRowid);
  return findPublicUserByIdStmt.get(userId) as unknown as User;
}

export const userRepository = {
  findByUsername,
  findById,
  create,
};
