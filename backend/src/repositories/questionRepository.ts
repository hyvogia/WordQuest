import { db } from '../db/database.ts';
import type { Question } from '../models/questionModel.ts';

export interface CreateQuestionInput {
  quiz_id: number;
  prompt_word: string;
  question_order?: number;
  time_limit_sec: number;
  base_points: number;
  image_data: string | null;
}

export interface UpdateQuestionInput {
  prompt_word: string;
  question_order: number;
  time_limit_sec: number;
  base_points: number;
  image_data: string | null;
}

const listAllQuestions = db.prepare(`
  SELECT
    question_id,
    quiz_id,
    prompt_word,
    question_order,
    time_limit_sec,
    base_points,
    image_data
  FROM questions
  ORDER BY quiz_id, question_order, question_id
`);
const listQuestionsByHost = db.prepare(`
  SELECT
    q.question_id,
    q.quiz_id,
    q.prompt_word,
    q.question_order,
    q.time_limit_sec,
    q.base_points,
    q.image_data
  FROM questions q
  JOIN quizzes qz ON qz.quiz_id = q.quiz_id
  WHERE qz.host_user_id = ?
  ORDER BY q.quiz_id, q.question_order, q.question_id
`);
const listQuestionsByQuiz = db.prepare(`
  SELECT
    question_id,
    quiz_id,
    prompt_word,
    question_order,
    time_limit_sec,
    base_points,
    image_data
  FROM questions
  WHERE quiz_id = ?
  ORDER BY question_order, question_id
`);
const findQuestionById = db.prepare(`
  SELECT
    question_id,
    quiz_id,
    prompt_word,
    question_order,
    time_limit_sec,
    base_points,
    image_data
  FROM questions
  WHERE question_id = ?
`);
const getNextQuestionOrder = db.prepare(`
  SELECT
    COALESCE(MAX(question_order), 0) + 1 AS next_order
  FROM questions
  WHERE quiz_id = ?
`);
const shiftOrdersUpTemp = db.prepare(`
  UPDATE questions
  SET question_order = question_order + 100000
  WHERE quiz_id = ? AND question_order >= ?
`);
const shiftOrdersDownFinal = db.prepare(`
  UPDATE questions
  SET question_order = question_order - 99999
  WHERE quiz_id = ? AND question_order >= 100000
`);
const insertQuestion = db.prepare(`
  INSERT INTO questions (
    quiz_id,
    prompt_word,
    question_order,
    time_limit_sec,
    base_points,
    image_data
  )
  VALUES (?, ?, ?, ?, ?, ?)
`);
const updateQuestionStmt = db.prepare(`
  UPDATE questions
  SET
    prompt_word = ?,
    question_order = ?,
    time_limit_sec = ?,
    base_points = ?,
    image_data = ?
  WHERE question_id = ?
`);
const deleteQuestionAnswers = db.prepare(`
  DELETE FROM player_answers
  WHERE question_id = ?
`);
const deleteQuestionOptions = db.prepare(`
  DELETE FROM question_options
  WHERE question_id = ?
`);
const deleteQuestionStmt = db.prepare(`
  DELETE FROM questions
  WHERE question_id = ?
`);

function findAll(): Question[] {
  return listAllQuestions.all() as unknown as Question[];
}

function findByHostUserId(hostUserId: number): Question[] {
  return listQuestionsByHost.all(hostUserId) as unknown as Question[];
}

function findByQuizId(quizId: number): Question[] {
  return listQuestionsByQuiz.all(quizId) as unknown as Question[];
}

function findById(questionId: number): Question | undefined {
  return findQuestionById.get(questionId) as unknown as Question | undefined;
}

function create(input: CreateQuestionInput): Question {
  try {
    db.exec('BEGIN');
    let orderValue: number;
    if (input.question_order !== undefined) {
      orderValue = input.question_order;
      // Two-step shift prevents transient UNIQUE(quiz_id, question_order) collisions in SQLite
      shiftOrdersUpTemp.run(input.quiz_id, orderValue);
      shiftOrdersDownFinal.run(input.quiz_id);
    } else {
      const row = getNextQuestionOrder.get(input.quiz_id) as { next_order: number };
      orderValue = row.next_order;
    }

    const result = insertQuestion.run(
      input.quiz_id,
      input.prompt_word,
      orderValue,
      input.time_limit_sec,
      input.base_points,
      input.image_data
    );
    db.exec('COMMIT');

    return findQuestionById.get(Number(result.lastInsertRowid)) as unknown as Question;
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch { /* ignore rollback error */ }
    throw err;
  }
}

function update(questionId: number, input: UpdateQuestionInput): Question {
  updateQuestionStmt.run(
    input.prompt_word,
    input.question_order,
    input.time_limit_sec,
    input.base_points,
    input.image_data,
    questionId
  );
  return findQuestionById.get(questionId) as unknown as Question;
}

function deleteById(questionId: number): void {
  try {
    db.exec('BEGIN');
    deleteQuestionAnswers.run(questionId);
    deleteQuestionOptions.run(questionId);
    deleteQuestionStmt.run(questionId);
    db.exec('COMMIT');
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch { /* ignore rollback error */ }
    throw err;
  }
}

export const questionRepository = {
  findAll,
  findByHostUserId,
  findByQuizId,
  findById,
  create,
  update,
  deleteById,
};
