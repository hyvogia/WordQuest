import dotenv from 'dotenv';
import express from 'express';
import { db } from './db/database.ts';
import { questionRouter } from './routes/questionRoute.ts';
import { questionOptionRouter } from './routes/questionOptionRoute.ts';

dotenv.config();

// interface User {
//   id: number;
//   name: string;
// }

interface Quiz {
  quiz_id: number;
  host_user_id: number;
  host_username: string;
  title: string;
  description: string | null;
  question_count: number;
  created_at: string;
}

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

// const findUser = db.prepare('SELECT id, name FROM users WHERE id = ?');
//
// app.get('/users/:id', (req, res) => {
//   const user = findUser.get(req.params.id) as User | undefined;
//   if (!user) {
//     return res.status(404).json({ 
//         error: 'User not found' 
//     });
//   }
//   res.json(user);
// });

const listQuizzes = db.prepare(`
  SELECT
    q.quiz_id,
    q.host_user_id,
    u.username AS host_username,
    q.title,
    q.description,
    COUNT(qs.question_id) AS question_count,
    q.created_at
  FROM quizzes q
  JOIN users u ON u.user_id = q.host_user_id
  LEFT JOIN questions qs ON qs.quiz_id = q.quiz_id
  GROUP BY q.quiz_id
  ORDER BY q.quiz_id
`);

app.get('/quizzes', (_req, res) => {
  const quizzes = listQuizzes.all() as unknown as Quiz[];
  res.json(quizzes);
});

app.use('/questions', questionRouter);
app.use('/question-options', questionOptionRouter);

const port = process.env.PORT ?? 3000;
app.listen(port, () => console.log(`Listening on http://localhost:${port}`));
