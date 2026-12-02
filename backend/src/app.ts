import dotenv from 'dotenv';
import express from 'express';
import './db/database.ts';
import { quizRouter } from './routes/quizRoute.ts';
import { questionRouter } from './routes/questionRoute.ts';
import { questionOptionRouter } from './routes/questionOptionRoute.ts';

dotenv.config();

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.use('/quizzes', quizRouter);
app.use('/questions', questionRouter);
app.use('/question-options', questionOptionRouter);

const port = process.env.PORT ?? 3000;
app.listen(port, () => console.log(`Listening on http://localhost:${port}`));
