import type { Request, Response } from 'express';
import { ensureOwnedQuiz, getAuthenticatedUserId } from '../middleware/requireAuth.ts';
import { gameSessionRepository } from '../repositories/gameSessionRepository.ts';

function generateUniquePin(): string {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = String(Math.floor(100000 + Math.random() * 900000));
    if (!gameSessionRepository.findByPin(candidate)) {
      return candidate;
    }
  }
  throw new Error('Failed to generate unique game PIN');
}

function ensureOwnedSession(sessionId: number, hostUserId: number, res: Response) {
  const session = gameSessionRepository.findById(sessionId);
  if (!session) {
    res.status(404).json({ error: 'Game session not found' });
    return null;
  }
  if (session.host_user_id !== hostUserId) {
    res.status(403).json({ error: 'Forbidden' });
    return null;
  }
  return session;
}

export function createGameSession(req: Request, res: Response) {
  const hostUserId = getAuthenticatedUserId(req);
  const quizId = Number(req.body?.quiz_id);
  if (!Number.isInteger(quizId) || quizId <= 0) {
    return res.status(400).json({ error: 'Valid quiz_id is required' });
  }

  const ownedQuiz = ensureOwnedQuiz(quizId, hostUserId, res);
  if (!ownedQuiz) return;

  try {
    const gamePin = generateUniquePin();
    const session = gameSessionRepository.createSession(quizId, hostUserId, gamePin);
    return res.status(201).json({ session, players: [] });
  } catch (err) {
    console.error('Create game session error:', err);
    return res.status(500).json({ error: 'Failed to create game session' });
  }
}

export function getGameSession(req: Request, res: Response) {
  const sessionId = Number(req.params.id);
  if (!Number.isInteger(sessionId) || sessionId <= 0) {
    return res.status(400).json({ error: 'Invalid session id' });
  }

  const session = ensureOwnedSession(sessionId, getAuthenticatedUserId(req), res);
  if (!session) return;

  const players = gameSessionRepository.listPlayersBySessionId(sessionId);
  return res.json({ session, players });
}

export function startGameSession(req: Request, res: Response) {
  const sessionId = Number(req.params.id);
  if (!Number.isInteger(sessionId) || sessionId <= 0) {
    return res.status(400).json({ error: 'Invalid session id' });
  }

  const session = ensureOwnedSession(sessionId, getAuthenticatedUserId(req), res);
  if (!session) return;

  const updated = gameSessionRepository.updateStatus(sessionId, 'IN_PROGRESS');
  const players = gameSessionRepository.listPlayersBySessionId(sessionId);
  return res.json({ session: updated, players });
}

export function joinGameSession(req: Request, res: Response) {
  const rawNickname = req.body?.nickname;
  const rawPin = req.body?.game_pin ?? req.body?.pin;

  if (typeof rawNickname !== 'string' || rawNickname.trim().length === 0) {
    return res.status(400).json({ error: 'Please enter a nickname.' });
  }
  if (typeof rawPin !== 'string' || rawPin.replace(/\s+/g, '').length === 0) {
    return res.status(400).json({ error: 'Please enter a PIN.' });
  }

  const nickname = rawNickname.trim();
  const normalizedPin = rawPin.replace(/\s+/g, '');

  const session = gameSessionRepository.findByPin(normalizedPin);
  if (!session) {
    return res.status(404).json({ error: 'Game session not found. Check your PIN.' });
  }
  if (session.status !== 'LOBBY') {
    return res.status(400).json({ error: 'This game session has already started or ended.' });
  }

  const duplicate = gameSessionRepository.findPlayerBySessionAndNickname(session.session_id, nickname);
  if (duplicate) {
    return res.status(409).json({ error: 'That nickname is already taken in this room.' });
  }

  try {
    const player = gameSessionRepository.addPlayer(session.session_id, nickname, null);
    return res.status(201).json({
      session: {
        session_id: session.session_id,
        game_pin: session.game_pin,
        status: session.status,
      },
      player,
    });
  } catch (err) {
    console.error('Join game session error:', err);
    return res.status(500).json({ error: 'Failed to join game session' });
  }
}
