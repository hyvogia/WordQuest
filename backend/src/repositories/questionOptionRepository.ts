import { db } from '../db/database.ts';
import type { OptionKey, QuestionOption } from '../models/questionOptionModel.ts';

export interface UpsertQuestionOptionInput {
  option_key: OptionKey;
  option_text: string;
  is_correct: number;
}

const listAllOptions = db.prepare(`
  SELECT
    option_id,
    question_id,
    option_key,
    option_text,
    is_correct
  FROM question_options
  ORDER BY question_id, option_key
`);
const listOptionsByHost = db.prepare(`
  SELECT
    qo.option_id,
    qo.question_id,
    qo.option_key,
    qo.option_text,
    qo.is_correct
  FROM question_options qo
  JOIN questions q ON q.question_id = qo.question_id
  JOIN quizzes qz ON qz.quiz_id = q.quiz_id
  WHERE qz.host_user_id = ?
  ORDER BY q.quiz_id, q.question_order, qo.option_key
`);
const listOptionsByQuestion = db.prepare(`
  SELECT
    option_id,
    question_id,
    option_key,
    option_text,
    is_correct
  FROM question_options
  WHERE question_id = ?
  ORDER BY option_key
`);
const listOptionsByQuiz = db.prepare(`
  SELECT
    qo.option_id,
    qo.question_id,
    qo.option_key,
    qo.option_text,
    qo.is_correct
  FROM question_options qo
  JOIN questions q ON q.question_id = qo.question_id
  WHERE q.quiz_id = ?
  ORDER BY q.question_order, qo.option_key
`);
const upsertOptionStmt = db.prepare(`
  INSERT INTO question_options (
    question_id,
    option_key,
    option_text,
    is_correct
  )
  VALUES (?, ?, ?, ?)
  ON CONFLICT(question_id, option_key) DO UPDATE SET
    option_text = excluded.option_text,
    is_correct = excluded.is_correct
`);

function findAll(): QuestionOption[] {
  return listAllOptions.all() as unknown as QuestionOption[];
}

function findByHostUserId(hostUserId: number): QuestionOption[] {
  return listOptionsByHost.all(hostUserId) as unknown as QuestionOption[];
}

function findByQuestionId(questionId: number): QuestionOption[] {
  return listOptionsByQuestion.all(questionId) as unknown as QuestionOption[];
}

function findByQuizId(quizId: number): QuestionOption[] {
  return listOptionsByQuiz.all(quizId) as unknown as QuestionOption[];
}

function upsertManyForQuestion(questionId: number, options: UpsertQuestionOptionInput[]): QuestionOption[] {
  try {
    db.exec('BEGIN');
    for (const option of options) {
      upsertOptionStmt.run(
        questionId,
        option.option_key,
        option.option_text,
        option.is_correct
      );
    }
    db.exec('COMMIT');
    return findByQuestionId(questionId);
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch { /* ignore rollback error */ }
    throw err;
  }
}

export const questionOptionRepository = {
  findAll,
  findByHostUserId,
  findByQuestionId,
  findByQuizId,
  upsertManyForQuestion,
};
