import { Router } from 'express';
import {
  getQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
} from '../controllers/questionController.ts';

export const questionRouter = Router();

questionRouter.get('/', getQuestions);
questionRouter.post('/', createQuestion);
questionRouter.put('/:id', updateQuestion);
questionRouter.delete('/:id', deleteQuestion);
