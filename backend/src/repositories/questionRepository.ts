import { Op } from 'sequelize';
import { withTransaction } from '../db/database.ts';
import { PlayerAnswerModel, QuestionModel, QuestionOptionModel, QuizModel } from '../db/models.ts';
import type { QuestionInstance } from '../db/models.ts';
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

function toQuestionDto(row: QuestionInstance): Question {
  return {
    question_id: row.question_id,
    quiz_id: row.quiz_id,
    prompt_word: row.prompt_word,
    question_order: row.question_order,
    time_limit_sec: row.time_limit_sec,
    base_points: row.base_points,
    image_data: row.image_data,
  };
}

async function findAll(): Promise<Question[]> {
  const rows = await QuestionModel.findAll({
    order: [
      ['quiz_id', 'ASC'],
      ['question_order', 'ASC'],
      ['question_id', 'ASC'],
    ],
  });
  return rows.map(toQuestionDto);
}

async function findByHostUserId(hostUserId: number): Promise<Question[]> {
  const rows = await QuestionModel.findAll({
    include: [
      {
        model: QuizModel,
        as: 'quiz',
        required: true,
        where: { host_user_id: hostUserId },
        attributes: [],
      },
    ],
    order: [
      ['quiz_id', 'ASC'],
      ['question_order', 'ASC'],
      ['question_id', 'ASC'],
    ],
  });
  return rows.map(toQuestionDto);
}

async function findByQuizId(quizId: number): Promise<Question[]> {
  const rows = await QuestionModel.findAll({
    where: { quiz_id: quizId },
    order: [
      ['question_order', 'ASC'],
      ['question_id', 'ASC'],
    ],
  });
  return rows.map(toQuestionDto);
}

async function findById(questionId: number): Promise<Question | undefined> {
  const row = await QuestionModel.findByPk(questionId);
  return row ? toQuestionDto(row) : undefined;
}

async function create(input: CreateQuestionInput): Promise<Question> {
  const created = await withTransaction(async (transaction) => {
    let orderValue: number;
    if (input.question_order !== undefined) {
      orderValue = input.question_order;
      // Two-step shift prevents transient UNIQUE(quiz_id, question_order) collisions
      await QuestionModel.increment('question_order', {
        by: 100000,
        where: {
          quiz_id: input.quiz_id,
          question_order: { [Op.gte]: orderValue },
        },
        transaction,
      });
      await QuestionModel.decrement('question_order', {
        by: 99999,
        where: {
          quiz_id: input.quiz_id,
          question_order: { [Op.gte]: 100000 },
        },
        transaction,
      });
    } else {
      const maxOrder = await QuestionModel.max<number, QuestionInstance>('question_order', {
        where: { quiz_id: input.quiz_id },
        transaction,
      });
      orderValue = (Number.isFinite(maxOrder) ? Number(maxOrder) : 0) + 1;
    }

    return QuestionModel.create(
      {
        quiz_id: input.quiz_id,
        prompt_word: input.prompt_word,
        question_order: orderValue,
        time_limit_sec: input.time_limit_sec,
        base_points: input.base_points,
        image_data: input.image_data,
      },
      { transaction }
    );
  });

  return toQuestionDto(created);
}

async function update(questionId: number, input: UpdateQuestionInput): Promise<Question> {
  await QuestionModel.update(
    {
      prompt_word: input.prompt_word,
      question_order: input.question_order,
      time_limit_sec: input.time_limit_sec,
      base_points: input.base_points,
      image_data: input.image_data,
    },
    { where: { question_id: questionId } }
  );

  const updated = await findById(questionId);
  if (!updated) {
    throw new Error('Failed to load updated question');
  }
  return updated;
}

async function deleteById(questionId: number): Promise<void> {
  await withTransaction(async (transaction) => {
    await PlayerAnswerModel.destroy({ where: { question_id: questionId }, transaction });
    await QuestionOptionModel.destroy({ where: { question_id: questionId }, transaction });
    await QuestionModel.destroy({ where: { question_id: questionId }, transaction });
  });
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
