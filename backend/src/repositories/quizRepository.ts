import { withTransaction } from '../db/database.ts';
import { QuestionModel, QuizModel, UserModel } from '../db/models.ts';
import type { QuestionInstance, QuizInstance, UserInstance } from '../db/models.ts';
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

type QuizWithRelations = QuizInstance & {
  host?: Pick<UserInstance, 'username'>;
  questions?: Array<Pick<QuestionInstance, 'question_id'>>;
};

function formatTimestamp(value: Date | string | null | undefined): string {
  if (!value) return '';
  return value instanceof Date ? value.toISOString() : String(value);
}

function toQuizDto(row: QuizWithRelations): Quiz {
  return {
    quiz_id: row.quiz_id,
    host_user_id: row.host_user_id,
    host_username: row.host?.username ?? '',
    title: row.title,
    description: row.description,
    cover_image: row.cover_image,
    question_count: row.questions ? row.questions.length : 0,
    created_at: formatTimestamp(row.created_at),
  };
}

const QUIZ_INCLUDES = [
  { model: UserModel, as: 'host', attributes: ['username'] },
  { model: QuestionModel, as: 'questions', attributes: ['question_id'] },
];

async function findAll(): Promise<Quiz[]> {
  const rows = (await QuizModel.findAll({
    include: QUIZ_INCLUDES,
    order: [['quiz_id', 'ASC']],
  })) as QuizWithRelations[];
  return rows.map(toQuizDto);
}

async function findByHostUserId(hostUserId: number): Promise<Quiz[]> {
  const rows = (await QuizModel.findAll({
    where: { host_user_id: hostUserId },
    include: QUIZ_INCLUDES,
    order: [['quiz_id', 'ASC']],
  })) as QuizWithRelations[];
  return rows.map(toQuizDto);
}

async function findById(quizId: number): Promise<Quiz | undefined> {
  const row = (await QuizModel.findByPk(quizId, {
    include: QUIZ_INCLUDES,
  })) as QuizWithRelations | null;
  return row ? toQuizDto(row) : undefined;
}

async function create(input: CreateQuizInput): Promise<Quiz> {
  const quizId = await withTransaction(async (transaction) => {
    const createdQuiz = await QuizModel.create(
      {
        host_user_id: input.host_user_id,
        title: input.title,
        description: input.description,
        cover_image: input.cover_image,
      },
      { transaction }
    );

    await QuestionModel.create(
      {
        quiz_id: createdQuiz.quiz_id,
        prompt_word: '',
        question_order: 1,
        time_limit_sec: 20,
        base_points: 1000,
        image_data: null,
      },
      { transaction }
    );

    return createdQuiz.quiz_id;
  });

  const created = await findById(quizId);
  if (!created) {
    throw new Error('Failed to load created quiz');
  }
  return created;
}

async function update(quizId: number, input: UpdateQuizInput): Promise<Quiz> {
  await QuizModel.update(
    {
      title: input.title,
      description: input.description,
      cover_image: input.cover_image,
    },
    { where: { quiz_id: quizId } }
  );

  const updated = await findById(quizId);
  if (!updated) {
    throw new Error('Failed to load updated quiz');
  }
  return updated;
}

export const quizRepository = {
  findAll,
  findByHostUserId,
  findById,
  create,
  update,
};
