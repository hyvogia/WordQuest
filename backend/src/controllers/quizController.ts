import type { Request, Response } from 'express';
import { ensureOwnedQuiz, getAuthenticatedUserId } from '../middleware/requireAuth.ts';
import { quizRepository } from '../repositories/quizRepository.ts';

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    return err.message;
  } else {
    return fallback;
  }
}

export async function getQuizzes(req: Request, res: Response) {
  try {
    const hostUserId = getAuthenticatedUserId(req);
    const quizzes = await quizRepository.findByHostUserId(hostUserId);
    return res.json(quizzes);
  } catch (err) {
    return res.status(500).json({ error: getErrorMessage(err, 'Failed to fetch quizzes') });
  }
}

export async function getQuizById(req: Request, res: Response) {
  const quizId = Number(req.params.id);
  if (!Number.isInteger(quizId) || quizId <= 0) {
    return res.status(400).json({ error: 'Invalid quiz id' });
  }
  try {
    const existing = await ensureOwnedQuiz(quizId, getAuthenticatedUserId(req), res);
    if (!existing) return;
    return res.json(existing);
  } catch (err) {
    return res.status(500).json({ error: getErrorMessage(err, 'Failed to fetch quiz') });
  }
}

export async function createQuiz(req: Request, res: Response) {
  const hostUserId = getAuthenticatedUserId(req);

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
    const created = await quizRepository.create({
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

export async function updateQuiz(req: Request, res: Response) {
  const quizId = Number(req.params.id);
  if (!Number.isInteger(quizId) || quizId <= 0) {
    return res.status(400).json({ error: 'Invalid quiz id' });
  }

  try {
    const existing = await ensureOwnedQuiz(quizId, getAuthenticatedUserId(req), res);
    if (!existing) return;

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

    const updated = await quizRepository.update(quizId, {
      title,
      description,
      cover_image: coverImage,
    });
    return res.json(updated);
  } catch (err) {
    return res.status(400).json({ error: getErrorMessage(err, 'Failed to update quiz') });
  }
}
