import { UserModel } from '../db/models.ts';
import type { UserInstance } from '../db/models.ts';
import type { User, UserWithPassword } from '../models/userModel.ts';

function formatTimestamp(value: Date | string | null | undefined): string {
  if (!value) return '';
  return value instanceof Date ? value.toISOString() : String(value);
}

function toPublicUser(row: UserInstance): User {
  return {
    user_id: row.user_id,
    username: row.username,
    created_at: formatTimestamp(row.created_at),
  };
}

function toUserWithPassword(row: UserInstance): UserWithPassword {
  return {
    ...toPublicUser(row),
    password_hash: row.password_hash,
  };
}

async function findByUsername(username: string): Promise<UserWithPassword | undefined> {
  const row = await UserModel.findOne({ where: { username } });
  return row ? toUserWithPassword(row) : undefined;
}

async function findById(userId: number): Promise<User | undefined> {
  const row = await UserModel.findByPk(userId);
  return row ? toPublicUser(row) : undefined;
}

async function create(username: string, passwordHash: string): Promise<User> {
  const created = await UserModel.create({
    username,
    password_hash: passwordHash,
  });
  return toPublicUser(created);
}

export const userRepository = {
  findByUsername,
  findById,
  create,
};
