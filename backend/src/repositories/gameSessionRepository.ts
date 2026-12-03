import { db } from '../db/database.ts';
import type { GameSession, SessionPlayer, SessionStatus } from '../models/gameSessionModel.ts';

const findSessionByIdStmt = db.prepare(`
  SELECT
    session_id,
    quiz_id,
    host_user_id,
    game_pin,
    status,
    current_question_index,
    question_started_at,
    created_at,
    ended_at
  FROM game_sessions
  WHERE session_id = ?
`);

const findSessionByPinStmt = db.prepare(`
  SELECT
    session_id,
    quiz_id,
    host_user_id,
    game_pin,
    status,
    current_question_index,
    question_started_at,
    created_at,
    ended_at
  FROM game_sessions
  WHERE game_pin = ?
`);

const insertSessionStmt = db.prepare(`
  INSERT INTO game_sessions (quiz_id, host_user_id, game_pin, status)
  VALUES (?, ?, ?, 'LOBBY')
`);

const updateStatusStmt = db.prepare(`
  UPDATE game_sessions
  SET
    status = ?,
    question_started_at = CASE WHEN ? = 'IN_PROGRESS' THEN CURRENT_TIMESTAMP ELSE question_started_at END,
    ended_at = CASE WHEN ? = 'FINISHED' THEN CURRENT_TIMESTAMP ELSE ended_at END
  WHERE session_id = ?
`);

const listPlayersStmt = db.prepare(`
  SELECT
    session_player_id,
    session_id,
    user_id,
    nickname,
    total_score,
    current_streak,
    is_connected,
    joined_at
  FROM session_players
  WHERE session_id = ?
  ORDER BY session_player_id
`);

const findPlayerByNicknameStmt = db.prepare(`
  SELECT
    session_player_id,
    session_id,
    user_id,
    nickname,
    total_score,
    current_streak,
    is_connected,
    joined_at
  FROM session_players
  WHERE session_id = ? AND nickname = ?
`);

const findPlayerByIdStmt = db.prepare(`
  SELECT
    session_player_id,
    session_id,
    user_id,
    nickname,
    total_score,
    current_streak,
    is_connected,
    joined_at
  FROM session_players
  WHERE session_player_id = ?
`);

const insertPlayerStmt = db.prepare(`
  INSERT INTO session_players (session_id, user_id, nickname)
  VALUES (?, ?, ?)
`);

function findById(sessionId: number): GameSession | undefined {
  return findSessionByIdStmt.get(sessionId) as unknown as GameSession | undefined;
}

function findByPin(gamePin: string): GameSession | undefined {
  return findSessionByPinStmt.get(gamePin) as unknown as GameSession | undefined;
}

function createSession(quizId: number, hostUserId: number, gamePin: string): GameSession {
  const result = insertSessionStmt.run(quizId, hostUserId, gamePin);
  const sessionId = Number(result.lastInsertRowid);
  return findSessionByIdStmt.get(sessionId) as unknown as GameSession;
}

function updateStatus(sessionId: number, status: SessionStatus): GameSession {
  updateStatusStmt.run(status, status, status, sessionId);
  return findSessionByIdStmt.get(sessionId) as unknown as GameSession;
}

function listPlayersBySessionId(sessionId: number): SessionPlayer[] {
  return listPlayersStmt.all(sessionId) as unknown as SessionPlayer[];
}

function findPlayerBySessionAndNickname(sessionId: number, nickname: string): SessionPlayer | undefined {
  return findPlayerByNicknameStmt.get(sessionId, nickname) as unknown as SessionPlayer | undefined;
}

function addPlayer(sessionId: number, nickname: string, userId: number | null = null): SessionPlayer {
  const result = insertPlayerStmt.run(sessionId, userId, nickname);
  const playerId = Number(result.lastInsertRowid);
  return findPlayerByIdStmt.get(playerId) as unknown as SessionPlayer;
}

export const gameSessionRepository = {
  findById,
  findByPin,
  createSession,
  updateStatus,
  listPlayersBySessionId,
  findPlayerBySessionAndNickname,
  addPlayer,
};
