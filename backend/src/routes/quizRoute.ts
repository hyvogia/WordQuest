import { Router } from 'express';
import { getQuizzes, getQuizById, updateQuiz } from '../controllers/quizController.ts';

export const quizRouter = Router();

quizRouter.get('/', getQuizzes);
quizRouter.get('/:id', getQuizById);
quizRouter.put('/:id', updateQuiz);
