import { Router } from 'express';
import { getQuestionOptions, saveOptionsForQuestion } from '../controllers/questionOptionController.ts';

export const questionOptionRouter = Router();

questionOptionRouter.get('/', getQuestionOptions);
questionOptionRouter.put('/question/:questionId', saveOptionsForQuestion);
