import { Router } from 'express';
import { getSession, login, logout, signup } from '../controllers/userController.ts';

export const userRouter = Router();

userRouter.post('/signup', signup);
userRouter.post('/login', login);
userRouter.get('/session', getSession);
userRouter.post('/logout', logout);
