import { DataTypes, Sequelize } from 'sequelize';
import type { CreationOptional, InferAttributes, InferCreationAttributes, Model } from 'sequelize';
import { sequelize } from './database.ts';
import type { QuestionPhase, SessionStatus } from '../models/gameSessionModel.ts';
import type { OptionKey } from '../models/questionOptionModel.ts';

export interface UserInstance
  extends Model<InferAttributes<UserInstance>, InferCreationAttributes<UserInstance>> {
  user_id: CreationOptional<number>;
  username: string;
  password_hash: string;
  created_at: CreationOptional<Date | null>;
}

export interface QuizInstance
  extends Model<InferAttributes<QuizInstance>, InferCreationAttributes<QuizInstance>> {
  quiz_id: CreationOptional<number>;
  host_user_id: number;
  title: string;
  description: string | null;
  cover_image: string | null;
  created_at: CreationOptional<Date | null>;
}

export interface QuestionInstance
  extends Model<InferAttributes<QuestionInstance>, InferCreationAttributes<QuestionInstance>> {
  question_id: CreationOptional<number>;
  quiz_id: number;
  prompt_word: string;
  question_order: number;
  time_limit_sec: CreationOptional<number>;
  base_points: CreationOptional<number>;
  image_data: string | null;
}

export interface QuestionOptionInstance
  extends Model<InferAttributes<QuestionOptionInstance>, InferCreationAttributes<QuestionOptionInstance>> {
  option_id: CreationOptional<number>;
  question_id: number;
  option_key: OptionKey;
  option_text: string;
  is_correct: CreationOptional<number>;
}

export interface GameSessionInstance
  extends Model<InferAttributes<GameSessionInstance>, InferCreationAttributes<GameSessionInstance>> {
  session_id: CreationOptional<number>;
  quiz_id: number;
  host_user_id: number;
  game_pin: string;
  status: CreationOptional<SessionStatus>;
  current_question_index: CreationOptional<number>;
  question_phase: CreationOptional<QuestionPhase>;
  question_started_at: string | null;
  created_at: CreationOptional<Date | null>;
  ended_at: string | null;
}

export interface SessionPlayerInstance
  extends Model<InferAttributes<SessionPlayerInstance>, InferCreationAttributes<SessionPlayerInstance>> {
  session_player_id: CreationOptional<number>;
  session_id: number;
  user_id: number | null;
  nickname: string;
  total_score: CreationOptional<number>;
  current_streak: CreationOptional<number>;
  is_connected: CreationOptional<number>;
  joined_at: CreationOptional<Date | null>;
}

export interface PlayerAnswerInstance
  extends Model<InferAttributes<PlayerAnswerInstance>, InferCreationAttributes<PlayerAnswerInstance>> {
  answer_id: CreationOptional<number>;
  session_player_id: number;
  question_id: number;
  selected_option_id: number;
  is_correct: number;
  response_time_ms: number;
  points_awarded: CreationOptional<number>;
  answered_at: CreationOptional<Date | null>;
}

export const UserModel = sequelize.define<UserInstance>(
  'User',
  {
    user_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    username: { type: DataTypes.STRING(255), allowNull: false, unique: true },
    password_hash: { type: DataTypes.STRING(255), allowNull: false },
    created_at: { type: DataTypes.DATE, allowNull: true, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
  },
  { tableName: 'users', timestamps: false }
);

export const QuizModel = sequelize.define<QuizInstance>(
  'Quiz',
  {
    quiz_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    host_user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: UserModel, key: 'user_id' },
    },
    title: { type: DataTypes.STRING(255), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    cover_image: { type: DataTypes.TEXT, allowNull: true },
    created_at: { type: DataTypes.DATE, allowNull: true, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
  },
  { tableName: 'quizzes', timestamps: false }
);

export const QuestionModel = sequelize.define<QuestionInstance>(
  'Question',
  {
    question_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    quiz_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: QuizModel, key: 'quiz_id' },
    },
    prompt_word: { type: DataTypes.TEXT, allowNull: false },
    question_order: { type: DataTypes.INTEGER, allowNull: false },
    time_limit_sec: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 20 },
    base_points: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1000 },
    image_data: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    tableName: 'questions',
    timestamps: false,
    indexes: [{ unique: true, fields: ['quiz_id', 'question_order'] }],
  }
);

export const QuestionOptionModel = sequelize.define<QuestionOptionInstance>(
  'QuestionOption',
  {
    option_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    question_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: QuestionModel, key: 'question_id' },
    },
    option_key: {
      type: DataTypes.STRING(1),
      allowNull: false,
      validate: { isIn: [['A', 'B', 'C', 'D']] },
    },
    option_text: { type: DataTypes.TEXT, allowNull: false },
    is_correct: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: { isIn: [[0, 1]] },
    },
  },
  {
    tableName: 'question_options',
    timestamps: false,
    indexes: [{ unique: true, fields: ['question_id', 'option_key'] }],
  }
);

export const GameSessionModel = sequelize.define<GameSessionInstance>(
  'GameSession',
  {
    session_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    quiz_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: QuizModel, key: 'quiz_id' },
    },
    host_user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: UserModel, key: 'user_id' },
    },
    game_pin: { type: DataTypes.STRING(16), allowNull: false, unique: true },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'LOBBY',
      validate: { isIn: [['LOBBY', 'IN_PROGRESS', 'FINISHED']] },
    },
    current_question_index: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    question_phase: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'QUESTION',
      validate: { isIn: [['QUESTION', 'RESULTS', 'SCOREBOARD']] },
    },
    question_started_at: { type: DataTypes.STRING(64), allowNull: true },
    created_at: { type: DataTypes.DATE, allowNull: true, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    ended_at: { type: DataTypes.STRING(64), allowNull: true },
  },
  { tableName: 'game_sessions', timestamps: false }
);

export const SessionPlayerModel = sequelize.define<SessionPlayerInstance>(
  'SessionPlayer',
  {
    session_player_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    session_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: GameSessionModel, key: 'session_id' },
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: UserModel, key: 'user_id' },
    },
    nickname: { type: DataTypes.STRING(100), allowNull: false },
    total_score: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    current_streak: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    is_connected: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: { isIn: [[0, 1]] },
    },
    joined_at: { type: DataTypes.DATE, allowNull: true, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
  },
  {
    tableName: 'session_players',
    timestamps: false,
    indexes: [{ unique: true, fields: ['session_id', 'nickname'] }],
  }
);

export const PlayerAnswerModel = sequelize.define<PlayerAnswerInstance>(
  'PlayerAnswer',
  {
    answer_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    session_player_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: SessionPlayerModel, key: 'session_player_id' },
    },
    question_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: QuestionModel, key: 'question_id' },
    },
    selected_option_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: QuestionOptionModel, key: 'option_id' },
    },
    is_correct: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { isIn: [[0, 1]] },
    },
    response_time_ms: { type: DataTypes.INTEGER, allowNull: false },
    points_awarded: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    answered_at: { type: DataTypes.DATE, allowNull: true, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
  },
  {
    tableName: 'player_answers',
    timestamps: false,
    indexes: [{ unique: true, fields: ['session_player_id', 'question_id'] }],
  }
);

// Associations
UserModel.hasMany(QuizModel, { as: 'quizzes', foreignKey: 'host_user_id' });
QuizModel.belongsTo(UserModel, { as: 'host', foreignKey: 'host_user_id' });

QuizModel.hasMany(QuestionModel, { as: 'questions', foreignKey: 'quiz_id' });
QuestionModel.belongsTo(QuizModel, { as: 'quiz', foreignKey: 'quiz_id' });

QuestionModel.hasMany(QuestionOptionModel, { as: 'options', foreignKey: 'question_id' });
QuestionOptionModel.belongsTo(QuestionModel, { as: 'question', foreignKey: 'question_id' });

QuizModel.hasMany(GameSessionModel, { as: 'sessions', foreignKey: 'quiz_id' });
GameSessionModel.belongsTo(QuizModel, { as: 'quiz', foreignKey: 'quiz_id' });

UserModel.hasMany(GameSessionModel, { as: 'hostedSessions', foreignKey: 'host_user_id' });
GameSessionModel.belongsTo(UserModel, { as: 'host', foreignKey: 'host_user_id' });

GameSessionModel.hasMany(SessionPlayerModel, { as: 'players', foreignKey: 'session_id' });
SessionPlayerModel.belongsTo(GameSessionModel, { as: 'session', foreignKey: 'session_id' });

SessionPlayerModel.hasMany(PlayerAnswerModel, { as: 'answers', foreignKey: 'session_player_id' });
PlayerAnswerModel.belongsTo(SessionPlayerModel, { as: 'player', foreignKey: 'session_player_id' });

QuestionModel.hasMany(PlayerAnswerModel, { as: 'answers', foreignKey: 'question_id' });
PlayerAnswerModel.belongsTo(QuestionModel, { as: 'question', foreignKey: 'question_id' });

QuestionOptionModel.hasMany(PlayerAnswerModel, { as: 'answers', foreignKey: 'selected_option_id' });
PlayerAnswerModel.belongsTo(QuestionOptionModel, { as: 'selectedOption', foreignKey: 'selected_option_id' });
