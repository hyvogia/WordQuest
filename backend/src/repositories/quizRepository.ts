import { db } from '../db/database.ts';
import type { Quiz } from '../models/quizModel.ts';

export interface UpdateQuizInput {
  title: string;
  description: string | null;
  cover_image: string | null;
}

const listAllQuizzes = db.prepare(`
  SELECT
    q.quiz_id,
    q.host_user_id,
    u.username AS host_username,
    q.title,
    q.description,
    q.cover_image,
    COUNT(qs.question_id) AS question_count,
    q.created_at
  FROM quizzes q
  JOIN users u ON u.user_id = q.host_user_id
  LEFT JOIN questions qs ON qs.quiz_id = q.quiz_id
  GROUP BY q.quiz_id
  ORDER BY q.quiz_id
`);
const findQuizById = db.prepare(`
  SELECT
    q.quiz_id,
    q.host_user_id,
    u.username AS host_username,
    q.title,
    q.description,
    q.cover_image,
    COUNT(qs.question_id) AS question_count,
    q.created_at
  FROM quizzes q
  JOIN users u ON u.user_id = q.host_user_id
  LEFT JOIN questions qs ON qs.quiz_id = q.quiz_id
  WHERE q.quiz_id = ?
  GROUP BY q.quiz_id
`);
const updateQuizStmt = db.prepare(`
  UPDATE quizzes
  SET
    title = ?,
    description = ?,
    cover_image = ?
  WHERE quiz_id = ?
`);

function findAll(): Quiz[] {
  return listAllQuizzes.all() as unknown as Quiz[];
}

function findById(quizId: number): Quiz | undefined {
  return findQuizById.get(quizId) as unknown as Quiz | undefined;
}

function update(quizId: number, input: UpdateQuizInput): Quiz {
  updateQuizStmt.run(
    input.title,
    input.description,
    input.cover_image,
    quizId
  );
  return findQuizById.get(quizId) as unknown as Quiz;
}

export const quizRepository = {
  findAll,
  findById,
  update,
};
