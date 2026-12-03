import { Router } from 'express';
import {
  createGameSession,
  getGameSession,
  joinGameSession,
  startGameSession,
} from '../controllers/gameSessionController.ts';
import { requireAuth } from '../middleware/requireAuth.ts';

export const gameSessionRouter = Router();

gameSessionRouter.post('/join', joinGameSession);
gameSessionRouter.post('/', requireAuth, createGameSession);
gameSessionRouter.get('/:id', requireAuth, getGameSession);
gameSessionRouter.put('/:id/start', requireAuth, startGameSession);
