import { Router } from 'express';
import {
  createGameSession,
  endQuestion,
  getGameSession,
  getPlayerSessionState,
  joinGameSession,
  nextQuestion,
  startGameSession,
  submitPlayerAnswer,
} from '../controllers/gameSessionController.ts';
import { requireAuth } from '../middleware/requireAuth.ts';

export const gameSessionRouter = Router();

gameSessionRouter.post('/join', joinGameSession);
gameSessionRouter.get('/public/:sessionId/player/:playerId', getPlayerSessionState);
gameSessionRouter.post('/public/:sessionId/answer', submitPlayerAnswer);
gameSessionRouter.post('/', requireAuth, createGameSession);
gameSessionRouter.get('/:id', requireAuth, getGameSession);
gameSessionRouter.put('/:id/start', requireAuth, startGameSession);
gameSessionRouter.put('/:id/end-question', requireAuth, endQuestion);
gameSessionRouter.put('/:id/next', requireAuth, nextQuestion);
