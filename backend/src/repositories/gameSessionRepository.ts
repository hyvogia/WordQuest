import { withTransaction } from '../db/database.ts';
import {
  GameSessionModel,
  PlayerAnswerModel,
  QuestionOptionModel,
  SessionPlayerModel,
} from '../db/models.ts';
import type {
  GameSessionInstance,
  PlayerAnswerInstance,
  QuestionOptionInstance,
  SessionPlayerInstance,
} from '../db/models.ts';
import type { GameSession, PlayerAnswer, QuestionPhase, SessionPlayer } from '../models/gameSessionModel.ts';
import type { OptionKey } from '../models/questionOptionModel.ts';

function formatTimestamp(value: Date | string | null | undefined): string {
  if (!value) return '';
  return value instanceof Date ? value.toISOString() : String(value);
}

function toSessionDto(row: GameSessionInstance): GameSession {
  return {
    session_id: row.session_id,
    quiz_id: row.quiz_id,
    host_user_id: row.host_user_id,
    game_pin: row.game_pin,
    status: row.status,
    current_question_index: row.current_question_index,
    question_phase: row.question_phase,
    question_started_at: row.question_started_at,
    created_at: formatTimestamp(row.created_at),
    ended_at: row.ended_at,
  };
}

function toPlayerDto(row: SessionPlayerInstance): SessionPlayer {
  return {
    session_player_id: row.session_player_id,
    session_id: row.session_id,
    user_id: row.user_id,
    nickname: row.nickname,
    total_score: row.total_score,
    current_streak: row.current_streak,
    is_connected: row.is_connected,
    joined_at: formatTimestamp(row.joined_at),
  };
}

function toAnswerDto(row: PlayerAnswerInstance): PlayerAnswer {
  return {
    answer_id: row.answer_id,
    session_player_id: row.session_player_id,
    question_id: row.question_id,
    selected_option_id: row.selected_option_id,
    is_correct: row.is_correct,
    response_time_ms: row.response_time_ms,
    points_awarded: row.points_awarded,
    answered_at: formatTimestamp(row.answered_at),
  };
}

async function findById(sessionId: number): Promise<GameSession | undefined> {
  const row = await GameSessionModel.findByPk(sessionId);
  return row ? toSessionDto(row) : undefined;
}

async function findByPin(gamePin: string): Promise<GameSession | undefined> {
  const row = await GameSessionModel.findOne({ where: { game_pin: gamePin } });
  return row ? toSessionDto(row) : undefined;
}

async function createSession(quizId: number, hostUserId: number, gamePin: string): Promise<GameSession> {
  const created = await GameSessionModel.create({
    quiz_id: quizId,
    host_user_id: hostUserId,
    game_pin: gamePin,
    status: 'LOBBY',
    question_phase: 'QUESTION',
    question_started_at: null,
    ended_at: null,
  });
  return toSessionDto(created);
}

async function startSession(sessionId: number, startedAtIso: string): Promise<GameSession> {
  await GameSessionModel.update(
    {
      status: 'IN_PROGRESS',
      current_question_index: 0,
      question_phase: 'QUESTION',
      question_started_at: startedAtIso,
    },
    { where: { session_id: sessionId } }
  );
  const updated = await findById(sessionId);
  if (!updated) {
    throw new Error('Failed to load started game session');
  }
  return updated;
}

async function setQuestionPhase(sessionId: number, phase: QuestionPhase): Promise<GameSession> {
  await GameSessionModel.update(
    { question_phase: phase },
    { where: { session_id: sessionId } }
  );
  const updated = await findById(sessionId);
  if (!updated) {
    throw new Error('Failed to load updated game session');
  }
  return updated;
}

async function advanceQuestion(sessionId: number, nextIndex: number, startedAtIso: string): Promise<GameSession> {
  await GameSessionModel.update(
    {
      current_question_index: nextIndex,
      question_phase: 'QUESTION',
      question_started_at: startedAtIso,
    },
    { where: { session_id: sessionId } }
  );
  const updated = await findById(sessionId);
  if (!updated) {
    throw new Error('Failed to load updated game session');
  }
  return updated;
}

async function finishSession(sessionId: number, endedAtIso: string): Promise<GameSession> {
  await GameSessionModel.update(
    {
      status: 'FINISHED',
      ended_at: endedAtIso,
    },
    { where: { session_id: sessionId } }
  );
  const updated = await findById(sessionId);
  if (!updated) {
    throw new Error('Failed to load finished game session');
  }
  return updated;
}

async function listPlayersBySessionId(sessionId: number): Promise<SessionPlayer[]> {
  const rows = await SessionPlayerModel.findAll({
    where: { session_id: sessionId },
    order: [
      ['total_score', 'DESC'],
      ['session_player_id', 'ASC'],
    ],
  });
  return rows.map(toPlayerDto);
}

async function findPlayerById(playerId: number): Promise<SessionPlayer | undefined> {
  const row = await SessionPlayerModel.findByPk(playerId);
  return row ? toPlayerDto(row) : undefined;
}

async function findPlayerBySessionAndNickname(
  sessionId: number,
  nickname: string
): Promise<SessionPlayer | undefined> {
  const row = await SessionPlayerModel.findOne({
    where: { session_id: sessionId, nickname },
  });
  return row ? toPlayerDto(row) : undefined;
}

async function addPlayer(sessionId: number, nickname: string, userId: number | null = null): Promise<SessionPlayer> {
  const created = await SessionPlayerModel.create({
    session_id: sessionId,
    user_id: userId,
    nickname,
  });
  return toPlayerDto(created);
}

async function countAnswersForQuestion(sessionId: number, questionId: number): Promise<number> {
  return PlayerAnswerModel.count({
    where: { question_id: questionId },
    include: [
      {
        model: SessionPlayerModel,
        as: 'player',
        required: true,
        where: { session_id: sessionId },
        attributes: [],
      },
    ],
  });
}

type AnswerWithOption = PlayerAnswerInstance & {
  selectedOption?: Pick<QuestionOptionInstance, 'option_key'>;
};

async function getOptionCountsForQuestion(
  sessionId: number,
  questionId: number
): Promise<Record<OptionKey, number>> {
  const counts: Record<OptionKey, number> = { A: 0, B: 0, C: 0, D: 0 };
  const rows = (await PlayerAnswerModel.findAll({
    where: { question_id: questionId },
    include: [
      {
        model: SessionPlayerModel,
        as: 'player',
        required: true,
        where: { session_id: sessionId },
        attributes: [],
      },
      {
        model: QuestionOptionModel,
        as: 'selectedOption',
        required: true,
        attributes: ['option_key'],
      },
    ],
  })) as AnswerWithOption[];

  for (const row of rows) {
    const key = row.selectedOption?.option_key;
    if (key && key in counts) {
      counts[key] += 1;
    }
  }
  return counts;
}

async function getPlayerRank(sessionId: number, playerId: number): Promise<number> {
  const ranked = await listPlayersBySessionId(sessionId);
  const idx = ranked.findIndex((p) => p.session_player_id === playerId);
  return idx === -1 ? ranked.length : idx + 1;
}

async function findAnswerByPlayerAndQuestion(
  sessionPlayerId: number,
  questionId: number
): Promise<PlayerAnswer | undefined> {
  const row = await PlayerAnswerModel.findOne({
    where: { session_player_id: sessionPlayerId, question_id: questionId },
  });
  return row ? toAnswerDto(row) : undefined;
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

async function submitAnswer(input: SubmitAnswerInput): Promise<{ answer: PlayerAnswer; player: SessionPlayer }> {
  return withTransaction(async (transaction) => {
    const createdAnswer = await PlayerAnswerModel.create(
      {
        session_player_id: input.sessionPlayerId,
        question_id: input.questionId,
        selected_option_id: input.selectedOptionId,
        is_correct: input.isCorrect,
        response_time_ms: input.responseTimeMs,
        points_awarded: input.pointsAwarded,
      },
      { transaction }
    );

    const playerRow = await SessionPlayerModel.findByPk(input.sessionPlayerId, { transaction });
    if (!playerRow) {
      throw new Error('Player not found');
    }

    await playerRow.update(
      {
        total_score: playerRow.total_score + input.pointsAwarded,
        current_streak: input.nextStreak,
      },
      { transaction }
    );

    return {
      answer: toAnswerDto(createdAnswer),
      player: toPlayerDto(playerRow),
    };
  });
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
