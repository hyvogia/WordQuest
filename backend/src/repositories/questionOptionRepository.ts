import { withTransaction } from '../db/database.ts';
import { QuestionModel, QuestionOptionModel, QuizModel } from '../db/models.ts';
import type { QuestionOptionInstance } from '../db/models.ts';
import type { OptionKey, QuestionOption } from '../models/questionOptionModel.ts';

export interface UpsertQuestionOptionInput {
  option_key: OptionKey;
  option_text: string;
  is_correct: number;
}

function toOptionDto(row: QuestionOptionInstance): QuestionOption {
  return {
    option_id: row.option_id,
    question_id: row.question_id,
    option_key: row.option_key,
    option_text: row.option_text,
    is_correct: row.is_correct,
  };
}

async function findAll(): Promise<QuestionOption[]> {
  const rows = await QuestionOptionModel.findAll({
    order: [
      ['question_id', 'ASC'],
      ['option_key', 'ASC'],
    ],
  });
  return rows.map(toOptionDto);
}

async function findByHostUserId(hostUserId: number): Promise<QuestionOption[]> {
  const rows = await QuestionOptionModel.findAll({
    include: [
      {
        model: QuestionModel,
        as: 'question',
        required: true,
        attributes: [],
        include: [
          {
            model: QuizModel,
            as: 'quiz',
            required: true,
            where: { host_user_id: hostUserId },
            attributes: [],
          },
        ],
      },
    ],
    order: [
      [{ model: QuestionModel, as: 'question' }, 'quiz_id', 'ASC'],
      [{ model: QuestionModel, as: 'question' }, 'question_order', 'ASC'],
      ['option_key', 'ASC'],
    ],
  });
  return rows.map(toOptionDto);
}

async function findByQuestionId(questionId: number): Promise<QuestionOption[]> {
  const rows = await QuestionOptionModel.findAll({
    where: { question_id: questionId },
    order: [['option_key', 'ASC']],
  });
  return rows.map(toOptionDto);
}

async function findByQuizId(quizId: number): Promise<QuestionOption[]> {
  const rows = await QuestionOptionModel.findAll({
    include: [
      {
        model: QuestionModel,
        as: 'question',
        required: true,
        where: { quiz_id: quizId },
        attributes: [],
      },
    ],
    order: [
      [{ model: QuestionModel, as: 'question' }, 'question_order', 'ASC'],
      ['option_key', 'ASC'],
    ],
  });
  return rows.map(toOptionDto);
}

async function upsertManyForQuestion(
  questionId: number,
  options: UpsertQuestionOptionInput[]
): Promise<QuestionOption[]> {
  await withTransaction(async (transaction) => {
    for (const option of options) {
      const existing = await QuestionOptionModel.findOne({
        where: { question_id: questionId, option_key: option.option_key },
        transaction,
      });

      if (existing) {
        await existing.update(
          {
            option_text: option.option_text,
            is_correct: option.is_correct,
          },
          { transaction }
        );
      } else {
        await QuestionOptionModel.create(
          {
            question_id: questionId,
            option_key: option.option_key,
            option_text: option.option_text,
            is_correct: option.is_correct,
          },
          { transaction }
        );
      }
    }
  });

  return findByQuestionId(questionId);
}

export const questionOptionRepository = {
  findAll,
  findByHostUserId,
  findByQuestionId,
  findByQuizId,
  upsertManyForQuestion,
};
