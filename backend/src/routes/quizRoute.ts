import { Router } from 'express';
import { getQuizzes, getQuizById, createQuiz, updateQuiz } from '../controllers/quizController.ts';

export const quizRouter = Router();

quizRouter.get('/', getQuizzes);
quizRouter.get('/:id', getQuizById);
quizRouter.post('/', createQuiz);
quizRouter.put('/:id', updateQuiz);
