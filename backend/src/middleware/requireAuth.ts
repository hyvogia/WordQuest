import type { NextFunction, Request, Response } from 'express';
import type { Quiz } from '../models/quizModel.ts';
import { quizRepository } from '../repositories/quizRepository.ts';

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const sessionUser = req.session?.user;
  const expiresAt = req.session?.expiresAt;

  if (!sessionUser) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  if (typeof expiresAt === 'number' && Date.now() >= expiresAt) {
    return req.session.destroy((err) => {
      if (err) {
        console.error('Expired session destroy error:', err);
      }
      res.clearCookie('connect.sid');
      return res.status(401).json({ error: 'Session expired' });
    });
  }

  next();
}

export function getAuthenticatedUserId(req: Request): number {
  return req.session.user!.user_id;
}

/** Ensures a quiz exists and belongs to the authenticated host; sends 404/403 and returns null otherwise. */
export async function ensureOwnedQuiz(quizId: number, hostUserId: number, res: Response): Promise<Quiz | null> {
  const quiz = await quizRepository.findById(quizId);
  if (!quiz) {
    res.status(404).json({ error: 'Quiz not found' });
    return null;
  }
  if (quiz.host_user_id !== hostUserId) {
    res.status(403).json({ error: 'Forbidden' });
    return null;
  }
  return quiz;
}
