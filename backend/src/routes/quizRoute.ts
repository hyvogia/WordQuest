import { Router } from 'express';
import { getQuizzes, getQuizById, createQuiz, updateQuiz } from '../controllers/quizController.ts';
import { requireAuth } from '../middleware/requireAuth.ts';

export const quizRouter = Router();

quizRouter.use(requireAuth);
quizRouter.get('/', getQuizzes);
quizRouter.get('/:id', getQuizById);
quizRouter.post('/', createQuiz);
quizRouter.put('/:id', updateQuiz);
