import { db } from '../db/database.ts';
import type { Quiz } from '../models/quizModel.ts';

export interface CreateQuizInput {
  host_user_id: number;
  title: string;
  description: string | null;
  cover_image: string | null;
}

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
const listQuizzesByHost = db.prepare(`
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
  WHERE q.host_user_id = ?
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
const insertQuizStmt = db.prepare(`
  INSERT INTO quizzes (
    host_user_id,
    title,
    description,
    cover_image
  )
  VALUES (?, ?, ?, ?)
`);
const insertInitialQuestionStmt = db.prepare(`
  INSERT INTO questions (
    quiz_id,
    prompt_word,
    question_order,
    time_limit_sec,
    base_points
  )
  VALUES (?, '', 1, 20, 1000)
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

function findByHostUserId(hostUserId: number): Quiz[] {
  return listQuizzesByHost.all(hostUserId) as unknown as Quiz[];
}

function findById(quizId: number): Quiz | undefined {
  return findQuizById.get(quizId) as unknown as Quiz | undefined;
}

function create(input: CreateQuizInput): Quiz {
  try {
    db.exec('BEGIN');
    const result = insertQuizStmt.run(
      input.host_user_id,
      input.title,
      input.description,
      input.cover_image
    );
    const quizId = Number(result.lastInsertRowid);
    insertInitialQuestionStmt.run(quizId);
    db.exec('COMMIT');
    return findQuizById.get(quizId) as unknown as Quiz;
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch { /* ignore rollback error */ }
    throw err;
  }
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
  findByHostUserId,
  findById,
  create,
  update,
};
