import bcrypt from 'bcrypt';
import type { Request, Response } from 'express';
import { clearSessionCookie } from '../middleware/requireAuth.ts';
import { userRepository } from '../repositories/userRepository.ts';

const SALT_ROUNDS = 10;
export const SESSION_DURATION_MS = 30 * 60 * 1000;

export async function signup(req: Request, res: Response) {
  const rawUsername = req.body?.username;
  const rawPassword = req.body?.password;

  if (typeof rawUsername !== 'string' || rawUsername.trim().length === 0) {
    return res.status(400).json({ error: 'Username is required' });
  }
  if (typeof rawPassword !== 'string' || rawPassword.length === 0) {
    return res.status(400).json({ error: 'Password is required' });
  }

  const username = rawUsername.trim();
  try {
    const existing = await userRepository.findByUsername(username);
    if (existing) {
      return res.status(409).json({ error: 'Username already exists' });
    }

    const passwordHash = await bcrypt.hash(rawPassword, SALT_ROUNDS);
    const created = await userRepository.create(username, passwordHash);
    return res.status(201).json(created);
  } catch (err) {
    console.error('Signup error:', err);
    return res.status(500).json({ error: 'Failed to create user' });
  }
}

export async function login(req: Request, res: Response) {
  const rawIdentifier = req.body?.username ?? req.body?.email;
  const rawPassword = req.body?.password;

  if (typeof rawIdentifier !== 'string' || rawIdentifier.trim().length === 0) {
    return res.status(400).json({ error: 'Username or email is required' });
  }
  if (typeof rawPassword !== 'string' || rawPassword.length === 0) {
    return res.status(400).json({ error: 'Password is required' });
  }

  const identifier = rawIdentifier.trim();
  try {
    const user = await userRepository.findByUsername(identifier);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const matches = await bcrypt.compare(rawPassword, user.password_hash);
    if (!matches) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const publicUser = {
      user_id: user.user_id,
      username: user.username,
      created_at: user.created_at,
    };
    const expiresAt = Date.now() + SESSION_DURATION_MS;

    req.session.user = publicUser;
    req.session.expiresAt = expiresAt;

    return req.session.save((saveErr) => {
      if (saveErr) {
        console.error('Session save error:', saveErr);
        return res.status(500).json({ error: 'Failed to start session' });
      }
      return res.json({ user: publicUser, expiresAt });
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Failed to verify credentials' });
  }
}

export function getSession(req: Request, res: Response) {
  const sessionUser = req.session.user;
  const expiresAt = req.session.expiresAt;

  if (!sessionUser) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  if (typeof expiresAt === 'number' && Date.now() >= expiresAt) {
    return req.session.destroy((err) => {
      if (err) {
        console.error('Expired session destroy error:', err);
      }
      clearSessionCookie(res);
      return res.status(401).json({ error: 'Session expired' });
    });
  }

  return res.json({ user: sessionUser, expiresAt: expiresAt ?? null });
}

export function logout(req: Request, res: Response) {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
      return res.status(500).json({ error: 'Failed to log out' });
    }
    clearSessionCookie(res);
    return res.json({ message: 'Logged out' });
  });
}
