import type { Request, Response } from 'express';
import { ensureOwnedQuiz, getAuthenticatedUserId } from '../middleware/requireAuth.ts';
import type { GameSession, PlayerAnswer, QuestionPhase } from '../models/gameSessionModel.ts';
import type { Question } from '../models/questionModel.ts';
import type { OptionKey, QuestionOption } from '../models/questionOptionModel.ts';
import { gameSessionRepository } from '../repositories/gameSessionRepository.ts';
import { questionOptionRepository } from '../repositories/questionOptionRepository.ts';
import { questionRepository } from '../repositories/questionRepository.ts';

async function generateUniquePin(): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = String(Math.floor(100000 + Math.random() * 900000));
    if (!(await gameSessionRepository.findByPin(candidate))) {
      return candidate;
    }
  }
  throw new Error('Failed to generate unique game PIN');
}

async function ensureOwnedSession(sessionId: number, hostUserId: number, res: Response) {
  const session = await gameSessionRepository.findById(sessionId);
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

async function buildHostSessionPayload(session: GameSession) {
  const [players, questions] = await Promise.all([
    gameSessionRepository.listPlayersBySessionId(session.session_id),
    questionRepository.findByQuizId(session.quiz_id),
  ]);
  const totalQuestions = questions.length;

  let currentQuestion: Question | null = null;
  let options: QuestionOption[] = [];
  let answerCount = 0;
  let optionCounts: Record<OptionKey, number> = { A: 0, B: 0, C: 0, D: 0 };

  if (session.status === 'IN_PROGRESS' && questions[session.current_question_index]) {
    currentQuestion = questions[session.current_question_index];
    [options, answerCount, optionCounts] = await Promise.all([
      questionOptionRepository.findByQuestionId(currentQuestion.question_id),
      gameSessionRepository.countAnswersForQuestion(session.session_id, currentQuestion.question_id),
      gameSessionRepository.getOptionCountsForQuestion(session.session_id, currentQuestion.question_id),
    ]);
  }

  return {
    session,
    players,
    currentQuestion,
    options,
    totalQuestions,
    answerCount,
    optionCounts,
  };
}

export async function createGameSession(req: Request, res: Response) {
  const hostUserId = getAuthenticatedUserId(req);
  const quizId = Number(req.body?.quiz_id);
  if (!Number.isInteger(quizId) || quizId <= 0) {
    return res.status(400).json({ error: 'Valid quiz_id is required' });
  }

  try {
    const ownedQuiz = await ensureOwnedQuiz(quizId, hostUserId, res);
    if (!ownedQuiz) return;

    const gamePin = await generateUniquePin();
    const session = await gameSessionRepository.createSession(quizId, hostUserId, gamePin);
    return res.status(201).json(await buildHostSessionPayload(session));
  } catch (err) {
    console.error('Create game session error:', err);
    return res.status(500).json({ error: 'Failed to create game session' });
  }
}

export async function getGameSession(req: Request, res: Response) {
  const sessionId = Number(req.params.id);
  if (!Number.isInteger(sessionId) || sessionId <= 0) {
    return res.status(400).json({ error: 'Invalid session id' });
  }

  try {
    const session = await ensureOwnedSession(sessionId, getAuthenticatedUserId(req), res);
    if (!session) return;

    return res.json(await buildHostSessionPayload(session));
  } catch (err) {
    console.error('Get game session error:', err);
    return res.status(500).json({ error: 'Failed to fetch game session' });
  }
}

export async function startGameSession(req: Request, res: Response) {
  const sessionId = Number(req.params.id);
  if (!Number.isInteger(sessionId) || sessionId <= 0) {
    return res.status(400).json({ error: 'Invalid session id' });
  }

  try {
    const session = await ensureOwnedSession(sessionId, getAuthenticatedUserId(req), res);
    if (!session) return;

    const questions = await questionRepository.findByQuizId(session.quiz_id);
    if (questions.length === 0) {
      return res.status(400).json({ error: 'Quiz has no questions to start' });
    }

    const updated = await gameSessionRepository.startSession(sessionId, new Date().toISOString());
    return res.json(await buildHostSessionPayload(updated));
  } catch (err) {
    console.error('Start game session error:', err);
    return res.status(500).json({ error: 'Failed to start game session' });
  }
}

export async function endQuestion(req: Request, res: Response) {
  const sessionId = Number(req.params.id);
  if (!Number.isInteger(sessionId) || sessionId <= 0) {
    return res.status(400).json({ error: 'Invalid session id' });
  }

  try {
    const session = await ensureOwnedSession(sessionId, getAuthenticatedUserId(req), res);
    if (!session) return;

    if (session.status !== 'IN_PROGRESS') {
      return res.status(400).json({ error: 'Game session is not in progress' });
    }

    const updated = await gameSessionRepository.setQuestionPhase(sessionId, 'RESULTS');
    return res.json(await buildHostSessionPayload(updated));
  } catch (err) {
    console.error('End question error:', err);
    return res.status(500).json({ error: 'Failed to end question' });
  }
}

export async function nextQuestion(req: Request, res: Response) {
  const sessionId = Number(req.params.id);
  if (!Number.isInteger(sessionId) || sessionId <= 0) {
    return res.status(400).json({ error: 'Invalid session id' });
  }

  try {
    const session = await ensureOwnedSession(sessionId, getAuthenticatedUserId(req), res);
    if (!session) return;

    const questions = await questionRepository.findByQuizId(session.quiz_id);
    const nowIso = new Date().toISOString();

    let updated: GameSession;
    if (session.question_phase === 'QUESTION') {
      updated = await gameSessionRepository.setQuestionPhase(sessionId, 'RESULTS');
    } else if (session.question_phase === 'RESULTS') {
      if (session.current_question_index + 1 >= questions.length) {
        updated = await gameSessionRepository.finishSession(sessionId, nowIso);
      } else {
        updated = await gameSessionRepository.setQuestionPhase(sessionId, 'SCOREBOARD');
      }
    } else {
      const nextIndex = session.current_question_index + 1;
      if (nextIndex >= questions.length) {
        updated = await gameSessionRepository.finishSession(sessionId, nowIso);
      } else {
        updated = await gameSessionRepository.advanceQuestion(sessionId, nextIndex, nowIso);
      }
    }

    return res.json(await buildHostSessionPayload(updated));
  } catch (err) {
    console.error('Next question error:', err);
    return res.status(500).json({ error: 'Failed to advance question' });
  }
}

export async function joinGameSession(req: Request, res: Response) {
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

  try {
    const session = await gameSessionRepository.findByPin(normalizedPin);
    if (!session) {
      return res.status(404).json({ error: 'Game session not found. Check your PIN.' });
    }
    if (session.status !== 'LOBBY') {
      return res.status(400).json({ error: 'This game session has already started or ended.' });
    }

    const duplicate = await gameSessionRepository.findPlayerBySessionAndNickname(session.session_id, nickname);
    if (duplicate) {
      return res.status(409).json({ error: 'That nickname is already taken in this room.' });
    }

    const player = await gameSessionRepository.addPlayer(session.session_id, nickname, null);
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

export async function getPlayerSessionState(req: Request, res: Response) {
  const sessionId = Number(req.params.sessionId);
  const playerId = Number(req.params.playerId);
  if (!Number.isInteger(sessionId) || sessionId <= 0 || !Number.isInteger(playerId) || playerId <= 0) {
    return res.status(400).json({ error: 'Invalid session or player id' });
  }

  try {
    const [session, player] = await Promise.all([
      gameSessionRepository.findById(sessionId),
      gameSessionRepository.findPlayerById(playerId),
    ]);
    if (!session) {
      return res.status(404).json({ error: 'Game session not found' });
    }
    if (!player || player.session_id !== sessionId) {
      return res.status(404).json({ error: 'Player not found in this session' });
    }

    const [questions, rank] = await Promise.all([
      questionRepository.findByQuizId(session.quiz_id),
      gameSessionRepository.getPlayerRank(sessionId, playerId),
    ]);
    const activeQuestion = questions[session.current_question_index];

    let currentQuestionId: number | null = null;
    let existingAnswer: PlayerAnswer | undefined;
    if (session.status === 'IN_PROGRESS' && activeQuestion) {
      currentQuestionId = activeQuestion.question_id;
      existingAnswer = await gameSessionRepository.findAnswerByPlayerAndQuestion(
        player.session_player_id,
        activeQuestion.question_id
      );
    }

    return res.json({
      session: {
        session_id: session.session_id,
        status: session.status,
        current_question_index: session.current_question_index,
        question_phase: session.question_phase,
        total_questions: questions.length,
        current_question_id: currentQuestionId,
      },
      player,
      rank,
      has_answered: Boolean(existingAnswer),
      answer: existingAnswer ?? null,
    });
  } catch (err) {
    console.error('Get player session state error:', err);
    return res.status(500).json({ error: 'Failed to fetch player session state' });
  }
}

export async function submitPlayerAnswer(req: Request, res: Response) {
  const sessionId = Number(req.params.sessionId);
  const playerId = Number(req.body?.session_player_id);
  const questionId = Number(req.body?.question_id);
  const optionKey = req.body?.option_key;

  if (!Number.isInteger(sessionId) || sessionId <= 0 || !Number.isInteger(playerId) || playerId <= 0) {
    return res.status(400).json({ error: 'Invalid session or player id' });
  }
  if (!Number.isInteger(questionId) || questionId <= 0) {
    return res.status(400).json({ error: 'Valid question_id is required' });
  }
  if (!['A', 'B', 'C', 'D'].includes(optionKey)) {
    return res.status(400).json({ error: 'option_key must be A, B, C, or D' });
  }

  try {
    const [session, player] = await Promise.all([
      gameSessionRepository.findById(sessionId),
      gameSessionRepository.findPlayerById(playerId),
    ]);
    if (!session) {
      return res.status(404).json({ error: 'Game session not found' });
    }
    if (session.status !== 'IN_PROGRESS' || session.question_phase !== 'QUESTION') {
      return res.status(400).json({ error: 'This question is no longer accepting answers' });
    }
    if (!player || player.session_id !== sessionId) {
      return res.status(404).json({ error: 'Player not found in this session' });
    }

    const questions = await questionRepository.findByQuizId(session.quiz_id);
    const activeQuestion = questions[session.current_question_index];
    if (!activeQuestion || activeQuestion.question_id !== questionId) {
      return res.status(400).json({ error: 'Question is not currently active' });
    }

    const existingAnswer = await gameSessionRepository.findAnswerByPlayerAndQuestion(playerId, questionId);
    if (existingAnswer) {
      return res.status(409).json({ error: 'Answer already submitted for this question' });
    }

    const options = await questionOptionRepository.findByQuestionId(questionId);
    const matchedOption = options.find((opt) => opt.option_key === optionKey);
    if (!matchedOption) {
      return res.status(404).json({ error: 'Option not found for this question' });
    }

    let startedMs = Date.now();
    if (session.question_started_at) {
      const parsed = Date.parse(session.question_started_at);
      if (!Number.isNaN(parsed)) {
        startedMs = parsed;
      }
    }
    const responseTimeMs = Math.max(0, Date.now() - startedMs);

    let pointsAwarded = 0;
    let nextStreak = 0;
    if (matchedOption.is_correct === 1) {
      const limitMs = Math.max(1000, activeQuestion.time_limit_sec * 1000);
      const speedFactor = Math.max(0.5, 1 - Math.min(1, responseTimeMs / limitMs) * 0.5);
      pointsAwarded = Math.round(activeQuestion.base_points * speedFactor);
      nextStreak = player.current_streak + 1;
    }

    const result = await gameSessionRepository.submitAnswer({
      sessionPlayerId: playerId,
      questionId,
      selectedOptionId: matchedOption.option_id,
      isCorrect: matchedOption.is_correct,
      responseTimeMs,
      pointsAwarded,
      nextStreak,
    });
    const [rank, players, answeredCount] = await Promise.all([
      gameSessionRepository.getPlayerRank(sessionId, playerId),
      gameSessionRepository.listPlayersBySessionId(sessionId),
      gameSessionRepository.countAnswersForQuestion(sessionId, questionId),
    ]);

    let nextPhase: QuestionPhase = session.question_phase;
    if (players.length > 0 && answeredCount >= players.length) {
      await gameSessionRepository.setQuestionPhase(sessionId, 'RESULTS');
      nextPhase = 'RESULTS';
    }

    return res.status(201).json({ ...result, rank, question_phase: nextPhase });
  } catch (err) {
    console.error('Submit player answer error:', err);
    return res.status(500).json({ error: 'Failed to submit answer' });
  }
}
