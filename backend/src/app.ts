import dotenv from 'dotenv';
import express from 'express';
import session from 'express-session';
import { initDatabase } from './db/database.ts';
import { getSessionCookieOptions, isCrossSiteHttps } from './middleware/requireAuth.ts';
import { quizRouter } from './routes/quizRoute.ts';
import { questionRouter } from './routes/questionRoute.ts';
import { questionOptionRouter } from './routes/questionOptionRoute.ts';
import { userRouter } from './routes/userRoute.ts';
import { gameSessionRouter } from './routes/gameSessionRoute.ts';

dotenv.config();

const SESSION_MAX_AGE_MS = 30 * 60 * 1000;

const app = express();
if (isCrossSiteHttps()) {
  app.set('trust proxy', 1);
}
app.use(express.json({ limit: '10mb' }));
app.use((req, res, next) => {
  const allowedOrigin = req.headers.origin || process.env.FRONTEND_URL || 'http://localhost:5173';
  res.header('Access-Control-Allow-Origin', allowedOrigin);
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Vary', 'Origin');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'wordquest-dev-session-secret',
    resave: false,
    saveUninitialized: false,
    rolling: false,
    cookie: {
      ...getSessionCookieOptions(),
      maxAge: SESSION_MAX_AGE_MS,
    },
  })
);

app.use('/quizzes', quizRouter);
app.use('/questions', questionRouter);
app.use('/question-options', questionOptionRouter);
app.use('/users', userRouter);
app.use('/game-sessions', gameSessionRouter);

const port = process.env.PORT ?? 3000;
await initDatabase();
app.listen(port, () => console.log(`Listening on http://localhost:${port}`));
