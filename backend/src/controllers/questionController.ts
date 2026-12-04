import type { Request, Response } from 'express';
import { ensureOwnedQuiz, getAuthenticatedUserId } from '../middleware/requireAuth.ts';
import { questionRepository } from '../repositories/questionRepository.ts';

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    return err.message;
  } else {
    return fallback;
  }
}

export async function getQuestions(req: Request, res: Response) {
  const hostUserId = getAuthenticatedUserId(req);
  const quizIdParam = req.query.quiz_id;
  try {
    if (quizIdParam !== undefined) {
      const quizId = Number(quizIdParam);
      if (!Number.isInteger(quizId) || quizId <= 0) {
        return res.status(400).json({ error: 'Invalid quiz_id' });
      }
      const ownedQuiz = await ensureOwnedQuiz(quizId, hostUserId, res);
      if (!ownedQuiz) return;
      const questions = await questionRepository.findByQuizId(quizId);
      return res.json(questions);
    }
    const questions = await questionRepository.findByHostUserId(hostUserId);
    return res.json(questions);
  } catch (err) {
    return res.status(500).json({ error: getErrorMessage(err, 'Failed to fetch questions') });
  }
}

export async function createQuestion(req: Request, res: Response) {
  const {
    quiz_id,
    prompt_word = '',
    question_order,
    time_limit_sec = 20,
    base_points = 1000,
    image_data = null,
  } = req.body ?? {};

  const quizId = Number(quiz_id);
  if (!Number.isInteger(quizId) || quizId <= 0) {
    return res.status(400).json({ error: 'Valid quiz_id is required' });
  }
  if (typeof prompt_word !== 'string') {
    return res.status(400).json({ error: 'prompt_word must be a string' });
  }
  if (image_data !== null && typeof image_data !== 'string') {
    return res.status(400).json({ error: 'image_data must be a string or null' });
  }

  let orderValue: number | undefined;
  if (question_order !== undefined) {
    orderValue = Number(question_order);
    if (!Number.isInteger(orderValue) || orderValue <= 0) {
      return res.status(400).json({ error: 'question_order must be a positive integer' });
    }
  }

  try {
    const ownedQuiz = await ensureOwnedQuiz(quizId, getAuthenticatedUserId(req), res);
    if (!ownedQuiz) return;

    const created = await questionRepository.create({
      quiz_id: quizId,
      prompt_word,
      question_order: orderValue,
      time_limit_sec: Number(time_limit_sec),
      base_points: Number(base_points),
      image_data,
    });
    return res.status(201).json(created);
  } catch (err) {
    return res.status(400).json({ error: getErrorMessage(err, 'Failed to create question') });
  }
}

export async function updateQuestion(req: Request, res: Response) {
  const questionId = Number(req.params.id);
  if (!Number.isInteger(questionId) || questionId <= 0) {
    return res.status(400).json({ error: 'Invalid question id' });
  }

  try {
    const existing = await questionRepository.findById(questionId);
    if (!existing) {
      return res.status(404).json({ error: 'Question not found' });
    }
    const ownedQuiz = await ensureOwnedQuiz(existing.quiz_id, getAuthenticatedUserId(req), res);
    if (!ownedQuiz) return;

    const promptWord = req.body?.prompt_word ?? existing.prompt_word;

    let questionOrder: number;
    if (req.body?.question_order !== undefined) {
      questionOrder = Number(req.body.question_order);
    } else {
      questionOrder = existing.question_order;
    }

    let timeLimitSec: number;
    if (req.body?.time_limit_sec !== undefined) {
      timeLimitSec = Number(req.body.time_limit_sec);
    } else {
      timeLimitSec = existing.time_limit_sec;
    }

    let basePoints: number;
    if (req.body?.base_points !== undefined) {
      basePoints = Number(req.body.base_points);
    } else {
      basePoints = existing.base_points;
    }

    let imageData: string | null;
    if (req.body?.image_data !== undefined) {
      if (req.body.image_data !== null && typeof req.body.image_data !== 'string') {
        return res.status(400).json({ error: 'image_data must be a string or null' });
      }
      imageData = req.body.image_data;
    } else {
      imageData = existing.image_data;
    }

    if (typeof promptWord !== 'string') {
      return res.status(400).json({ error: 'prompt_word must be a string' });
    }
    if (!Number.isInteger(questionOrder) || questionOrder <= 0) {
      return res.status(400).json({ error: 'question_order must be a positive integer' });
    }

    const updated = await questionRepository.update(questionId, {
      prompt_word: promptWord,
      question_order: questionOrder,
      time_limit_sec: timeLimitSec,
      base_points: basePoints,
      image_data: imageData,
    });
    return res.json(updated);
  } catch (err) {
    return res.status(400).json({ error: getErrorMessage(err, 'Failed to update question') });
  }
}

export async function deleteQuestion(req: Request, res: Response) {
  const questionId = Number(req.params.id);
  if (!Number.isInteger(questionId) || questionId <= 0) {
    return res.status(400).json({ error: 'Invalid question id' });
  }

  try {
    const existing = await questionRepository.findById(questionId);
    if (!existing) {
      return res.status(404).json({ error: 'Question not found' });
    }
    const ownedQuiz = await ensureOwnedQuiz(existing.quiz_id, getAuthenticatedUserId(req), res);
    if (!ownedQuiz) return;

    await questionRepository.deleteById(questionId);
    return res.json({
      deleted: true,
      question_id: questionId,
    });
  } catch (err) {
    return res.status(500).json({ error: getErrorMessage(err, 'Failed to delete question') });
  }
}
