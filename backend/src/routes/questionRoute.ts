import { Router } from 'express';
import { getQuestions, createQuestion, updateQuestion, deleteQuestion } from '../controllers/questionController.ts';
import { requireAuth } from '../middleware/requireAuth.ts';

export const questionRouter = Router();

questionRouter.use(requireAuth);
questionRouter.get('/', getQuestions);
questionRouter.post('/', createQuestion);
questionRouter.put('/:id', updateQuestion);
questionRouter.delete('/:id', deleteQuestion);
