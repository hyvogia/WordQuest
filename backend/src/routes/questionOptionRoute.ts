import { Router } from 'express';
import { getQuestionOptions, saveOptionsForQuestion } from '../controllers/questionOptionController.ts';
import { requireAuth } from '../middleware/requireAuth.ts';

export const questionOptionRouter = Router();

questionOptionRouter.use(requireAuth);
questionOptionRouter.get('/', getQuestionOptions);
questionOptionRouter.put('/question/:questionId', saveOptionsForQuestion);
