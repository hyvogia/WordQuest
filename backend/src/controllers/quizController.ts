import type { Request, Response } from 'express';
import { quizRepository } from '../repositories/quizRepository.ts';

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    return err.message;
  } else {
    return fallback;
  }
}

export function getQuizzes(_req: Request, res: Response) {
  const quizzes = quizRepository.findAll();
  res.json(quizzes);
}

export function getQuizById(req: Request, res: Response) {
  const quizId = Number(req.params.id);
  if (!Number.isInteger(quizId) || quizId <= 0) {
    return res.status(400).json({ error: 'Invalid quiz id' });
  }
  const quiz = quizRepository.findById(quizId);
  if (!quiz) {
    return res.status(404).json({ error: 'Quiz not found' });
  }
  return res.json(quiz);
}

export function createQuiz(req: Request, res: Response) {
  const hostUserId = Number(req.body?.host_user_id ?? 1);
  if (!Number.isInteger(hostUserId) || hostUserId <= 0) {
    return res.status(400).json({ error: 'Valid host_user_id is required' });
  }

  let title = 'Untitled Quiz';
  if (req.body?.title !== undefined) {
    if (typeof req.body.title !== 'string') {
      return res.status(400).json({ error: 'title must be a string' });
    }
    if (req.body.title.trim().length > 0) {
      title = req.body.title.trim();
    }
  }

  let description: string | null = null;
  if (req.body?.description !== undefined) {
    if (req.body.description !== null && typeof req.body.description !== 'string') {
      return res.status(400).json({ error: 'description must be a string or null' });
    }
    description = req.body.description;
  }

  let coverImage: string | null = null;
  if (req.body?.cover_image !== undefined) {
    if (req.body.cover_image !== null && typeof req.body.cover_image !== 'string') {
      return res.status(400).json({ error: 'cover_image must be a string or null' });
    }
    coverImage = req.body.cover_image;
  }

  try {
    const created = quizRepository.create({
      host_user_id: hostUserId,
      title,
      description,
      cover_image: coverImage,
    });
    return res.status(201).json(created);
  } catch (err) {
    return res.status(400).json({ error: getErrorMessage(err, 'Failed to create quiz') });
  }
}

export function updateQuiz(req: Request, res: Response) {
  const quizId = Number(req.params.id);
  if (!Number.isInteger(quizId) || quizId <= 0) {
    return res.status(400).json({ error: 'Invalid quiz id' });
  }
  const existing = quizRepository.findById(quizId);
  if (!existing) {
    return res.status(404).json({ error: 'Quiz not found' });
  }

  let title: string;
  if (req.body?.title !== undefined) {
    if (typeof req.body.title !== 'string' || req.body.title.trim().length === 0) {
      return res.status(400).json({ error: 'title must be a non-empty string' });
    }
    title = req.body.title.trim();
  } else {
    title = existing.title;
  }

  let description: string | null;
  if (req.body?.description !== undefined) {
    if (req.body.description !== null && typeof req.body.description !== 'string') {
      return res.status(400).json({ error: 'description must be a string or null' });
    }
    description = req.body.description;
  } else {
    description = existing.description;
  }

  let coverImage: string | null;
  if (req.body?.cover_image !== undefined) {
    if (req.body.cover_image !== null && typeof req.body.cover_image !== 'string') {
      return res.status(400).json({ error: 'cover_image must be a string or null' });
    }
    coverImage = req.body.cover_image;
  } else {
    coverImage = existing.cover_image;
  }

  try {
    const updated = quizRepository.update(quizId, {
      title,
      description,
      cover_image: coverImage,
    });
    return res.json(updated);
  } catch (err) {
    return res.status(400).json({ error: getErrorMessage(err, 'Failed to update quiz') });
  }
}
