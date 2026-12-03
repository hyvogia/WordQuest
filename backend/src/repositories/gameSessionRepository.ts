import { db } from '../db/database.ts';
import type { GameSession, PlayerAnswer, QuestionPhase, SessionPlayer } from '../models/gameSessionModel.ts';
import type { OptionKey } from '../models/questionOptionModel.ts';

const findSessionByIdStmt = db.prepare(`
  SELECT
    session_id,
    quiz_id,
    host_user_id,
    game_pin,
    status,
    current_question_index,
    question_phase,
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
    question_phase,
    question_started_at,
    created_at,
    ended_at
  FROM game_sessions
  WHERE game_pin = ?
`);

const insertSessionStmt = db.prepare(`
  INSERT INTO game_sessions (quiz_id, host_user_id, game_pin, status, question_phase)
  VALUES (?, ?, ?, 'LOBBY', 'QUESTION')
`);

const startSessionStmt = db.prepare(`
  UPDATE game_sessions
  SET
    status = 'IN_PROGRESS',
    current_question_index = 0,
    question_phase = 'QUESTION',
    question_started_at = ?
  WHERE session_id = ?
`);

const setQuestionPhaseStmt = db.prepare(`
  UPDATE game_sessions
  SET question_phase = ?
  WHERE session_id = ?
`);

const advanceQuestionStmt = db.prepare(`
  UPDATE game_sessions
  SET
    current_question_index = ?,
    question_phase = 'QUESTION',
    question_started_at = ?
  WHERE session_id = ?
`);

const finishSessionStmt = db.prepare(`
  UPDATE game_sessions
  SET
    status = 'FINISHED',
    ended_at = ?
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
  ORDER BY total_score DESC, session_player_id ASC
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

const countAnswersForQuestionStmt = db.prepare(`
  SELECT COUNT(*) AS count
  FROM player_answers pa
  JOIN session_players sp ON sp.session_player_id = pa.session_player_id
  WHERE sp.session_id = ? AND pa.question_id = ?
`);

const countOptionsForQuestionStmt = db.prepare(`
  SELECT qo.option_key AS option_key, COUNT(*) AS count
  FROM player_answers pa
  JOIN session_players sp ON sp.session_player_id = pa.session_player_id
  JOIN question_options qo ON qo.option_id = pa.selected_option_id
  WHERE sp.session_id = ? AND pa.question_id = ?
  GROUP BY qo.option_key
`);

const findAnswerByPlayerAndQuestionStmt = db.prepare(`
  SELECT
    answer_id,
    session_player_id,
    question_id,
    selected_option_id,
    is_correct,
    response_time_ms,
    points_awarded,
    answered_at
  FROM player_answers
  WHERE session_player_id = ? AND question_id = ?
`);

const insertPlayerAnswerStmt = db.prepare(`
  INSERT INTO player_answers (
    session_player_id,
    question_id,
    selected_option_id,
    is_correct,
    response_time_ms,
    points_awarded
  )
  VALUES (?, ?, ?, ?, ?, ?)
`);

const updatePlayerScoreStmt = db.prepare(`
  UPDATE session_players
  SET
    total_score = total_score + ?,
    current_streak = ?
  WHERE session_player_id = ?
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

function startSession(sessionId: number, startedAtIso: string): GameSession {
  startSessionStmt.run(startedAtIso, sessionId);
  return findSessionByIdStmt.get(sessionId) as unknown as GameSession;
}

function setQuestionPhase(sessionId: number, phase: QuestionPhase): GameSession {
  setQuestionPhaseStmt.run(phase, sessionId);
  return findSessionByIdStmt.get(sessionId) as unknown as GameSession;
}

function advanceQuestion(sessionId: number, nextIndex: number, startedAtIso: string): GameSession {
  advanceQuestionStmt.run(nextIndex, startedAtIso, sessionId);
  return findSessionByIdStmt.get(sessionId) as unknown as GameSession;
}

function finishSession(sessionId: number, endedAtIso: string): GameSession {
  finishSessionStmt.run(endedAtIso, sessionId);
  return findSessionByIdStmt.get(sessionId) as unknown as GameSession;
}

function listPlayersBySessionId(sessionId: number): SessionPlayer[] {
  return listPlayersStmt.all(sessionId) as unknown as SessionPlayer[];
}

function findPlayerById(playerId: number): SessionPlayer | undefined {
  return findPlayerByIdStmt.get(playerId) as unknown as SessionPlayer | undefined;
}

function findPlayerBySessionAndNickname(sessionId: number, nickname: string): SessionPlayer | undefined {
  return findPlayerByNicknameStmt.get(sessionId, nickname) as unknown as SessionPlayer | undefined;
}

function addPlayer(sessionId: number, nickname: string, userId: number | null = null): SessionPlayer {
  const result = insertPlayerStmt.run(sessionId, userId, nickname);
  const playerId = Number(result.lastInsertRowid);
  return findPlayerByIdStmt.get(playerId) as unknown as SessionPlayer;
}

function countAnswersForQuestion(sessionId: number, questionId: number): number {
  const row = countAnswersForQuestionStmt.get(sessionId, questionId) as { count: number } | undefined;
  return row ? row.count : 0;
}

function getOptionCountsForQuestion(sessionId: number, questionId: number): Record<OptionKey, number> {
  const counts: Record<OptionKey, number> = { A: 0, B: 0, C: 0, D: 0 };
  const rows = countOptionsForQuestionStmt.all(sessionId, questionId) as Array<{ option_key: OptionKey; count: number }>;
  for (const row of rows) {
    if (row.option_key in counts) {
      counts[row.option_key] = row.count;
    }
  }
  return counts;
}

function getPlayerRank(sessionId: number, playerId: number): number {
  const ranked = listPlayersBySessionId(sessionId);
  const idx = ranked.findIndex((p) => p.session_player_id === playerId);
  return idx === -1 ? ranked.length : idx + 1;
}

function findAnswerByPlayerAndQuestion(sessionPlayerId: number, questionId: number): PlayerAnswer | undefined {
  return findAnswerByPlayerAndQuestionStmt.get(sessionPlayerId, questionId) as unknown as PlayerAnswer | undefined;
}

export interface SubmitAnswerInput {
  sessionPlayerId: number;
  questionId: number;
  selectedOptionId: number;
  isCorrect: number;
  responseTimeMs: number;
  pointsAwarded: number;
  nextStreak: number;
}

function submitAnswer(input: SubmitAnswerInput): { answer: PlayerAnswer; player: SessionPlayer } {
  try {
    db.exec('BEGIN');
    const result = insertPlayerAnswerStmt.run(
      input.sessionPlayerId,
      input.questionId,
      input.selectedOptionId,
      input.isCorrect,
      input.responseTimeMs,
      input.pointsAwarded
    );
    updatePlayerScoreStmt.run(input.pointsAwarded, input.nextStreak, input.sessionPlayerId);
    db.exec('COMMIT');

    const answerId = Number(result.lastInsertRowid);
    const answer = db
      .prepare('SELECT * FROM player_answers WHERE answer_id = ?')
      .get(answerId) as unknown as PlayerAnswer;
    const player = findPlayerByIdStmt.get(input.sessionPlayerId) as unknown as SessionPlayer;
    return { answer, player };
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch { /* ignore rollback error */ }
    throw err;
  }
}

export const gameSessionRepository = {
  findById,
  findByPin,
  createSession,
  startSession,
  setQuestionPhase,
  advanceQuestion,
  finishSession,
  listPlayersBySessionId,
  findPlayerById,
  findPlayerBySessionAndNickname,
  addPlayer,
  countAnswersForQuestion,
  getOptionCountsForQuestion,
  getPlayerRank,
  findAnswerByPlayerAndQuestion,
  submitAnswer,
};
