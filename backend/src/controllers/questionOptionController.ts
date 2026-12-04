import type { Request, Response } from 'express';
import { ensureOwnedQuiz, getAuthenticatedUserId } from '../middleware/requireAuth.ts';
import type { OptionKey } from '../models/questionOptionModel.ts';
import type { UpsertQuestionOptionInput } from '../repositories/questionOptionRepository.ts';
import { questionOptionRepository } from '../repositories/questionOptionRepository.ts';
import { questionRepository } from '../repositories/questionRepository.ts';

const VALID_OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    return err.message;
  } else {
    return fallback;
  }
}

export async function getQuestionOptions(req: Request, res: Response) {
  const hostUserId = getAuthenticatedUserId(req);
  try {
    const questionIdParam = req.query.question_id;
    if (questionIdParam !== undefined) {
      const questionId = Number(questionIdParam);
      if (!Number.isInteger(questionId) || questionId <= 0) {
        return res.status(400).json({ error: 'Invalid question_id' });
      }
      const existingQuestion = await questionRepository.findById(questionId);
      if (!existingQuestion) {
        return res.status(404).json({ error: 'Question not found' });
      }
      const ownedQuiz = await ensureOwnedQuiz(existingQuestion.quiz_id, hostUserId, res);
      if (!ownedQuiz) return;
      return res.json(await questionOptionRepository.findByQuestionId(questionId));
    }

    const quizIdParam = req.query.quiz_id;
    if (quizIdParam !== undefined) {
      const quizId = Number(quizIdParam);
      if (!Number.isInteger(quizId) || quizId <= 0) {
        return res.status(400).json({ error: 'Invalid quiz_id' });
      }
      const ownedQuiz = await ensureOwnedQuiz(quizId, hostUserId, res);
      if (!ownedQuiz) return;
      return res.json(await questionOptionRepository.findByQuizId(quizId));
    }

    return res.json(await questionOptionRepository.findByHostUserId(hostUserId));
  } catch (err) {
    return res.status(500).json({ error: getErrorMessage(err, 'Failed to fetch question options') });
  }
}

export async function saveOptionsForQuestion(req: Request, res: Response) {
  const questionId = Number(req.params.questionId);
  if (!Number.isInteger(questionId) || questionId <= 0) {
    return res.status(400).json({ error: 'Invalid questionId' });
  }

  const rawOptions = req.body?.options;
  if (!Array.isArray(rawOptions) || rawOptions.length === 0) {
    return res.status(400).json({ error: 'options array is required' });
  }

  const normalized: UpsertQuestionOptionInput[] = [];
  for (const item of rawOptions) {
    const key = item?.option_key;
    if (!VALID_OPTION_KEYS.includes(key)) {
      return res.status(400).json({ error: 'option_key must be A, B, C, or D' });
    }
    if (typeof item?.option_text !== 'string') {
      return res.status(400).json({ error: 'option_text must be a string' });
    }

    let isCorrectNum = 0;
    if (item?.is_correct === true || item?.is_correct === 1) {
      isCorrectNum = 1;
    }

    normalized.push({
      option_key: key,
      option_text: item.option_text,
      is_correct: isCorrectNum,
    });
  }

  try {
    const existingQuestion = await questionRepository.findById(questionId);
    if (!existingQuestion) {
      return res.status(404).json({ error: 'Question not found' });
    }
    const ownedQuiz = await ensureOwnedQuiz(existingQuestion.quiz_id, getAuthenticatedUserId(req), res);
    if (!ownedQuiz) return;

    const saved = await questionOptionRepository.upsertManyForQuestion(questionId, normalized);
    return res.json(saved);
  } catch (err) {
    return res.status(400).json({ error: getErrorMessage(err, 'Failed to save question options') });
  }
}
