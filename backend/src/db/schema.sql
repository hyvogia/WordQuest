CREATE TABLE IF NOT EXISTS users (
  user_id SERIAL PRIMARY KEY,
  username VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quizzes (
  quiz_id SERIAL PRIMARY KEY,
  host_user_id INTEGER NOT NULL REFERENCES users (user_id),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  cover_image TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS questions (
  question_id SERIAL PRIMARY KEY,
  quiz_id INTEGER NOT NULL REFERENCES quizzes (quiz_id),
  prompt_word TEXT NOT NULL,
  question_order INTEGER NOT NULL,
  time_limit_sec INTEGER NOT NULL DEFAULT 20,
  base_points INTEGER NOT NULL DEFAULT 1000,
  image_data TEXT,
  UNIQUE (quiz_id, question_order)
);

CREATE TABLE IF NOT EXISTS question_options (
  option_id SERIAL PRIMARY KEY,
  question_id INTEGER NOT NULL REFERENCES questions (question_id),
  option_key VARCHAR(1) NOT NULL CHECK (option_key IN ('A', 'B', 'C', 'D')),
  option_text TEXT NOT NULL,
  is_correct INTEGER NOT NULL DEFAULT 0 CHECK (is_correct IN (0, 1)),
  UNIQUE (question_id, option_key)
);

CREATE TABLE IF NOT EXISTS game_sessions (
  session_id SERIAL PRIMARY KEY,
  quiz_id INTEGER NOT NULL REFERENCES quizzes (quiz_id),
  host_user_id INTEGER NOT NULL REFERENCES users (user_id),
  game_pin VARCHAR(16) NOT NULL UNIQUE,
  status VARCHAR(20) NOT NULL DEFAULT 'LOBBY' CHECK (status IN ('LOBBY', 'IN_PROGRESS', 'FINISHED')),
  current_question_index INTEGER NOT NULL DEFAULT 0,
  question_phase VARCHAR(20) NOT NULL DEFAULT 'QUESTION' CHECK (question_phase IN ('QUESTION', 'RESULTS', 'SCOREBOARD')),
  question_started_at VARCHAR(64),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  ended_at VARCHAR(64)
);

CREATE TABLE IF NOT EXISTS session_players (
  session_player_id SERIAL PRIMARY KEY,
  session_id INTEGER NOT NULL REFERENCES game_sessions (session_id),
  user_id INTEGER REFERENCES users (user_id),
  nickname VARCHAR(100) NOT NULL,
  total_score INTEGER NOT NULL DEFAULT 0,
  current_streak INTEGER NOT NULL DEFAULT 0,
  is_connected INTEGER NOT NULL DEFAULT 1 CHECK (is_connected IN (0, 1)),
  joined_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (session_id, nickname)
);

CREATE TABLE IF NOT EXISTS player_answers (
  answer_id SERIAL PRIMARY KEY,
  session_player_id INTEGER NOT NULL REFERENCES session_players (session_player_id),
  question_id INTEGER NOT NULL REFERENCES questions (question_id),
  selected_option_id INTEGER NOT NULL REFERENCES question_options (option_id),
  is_correct INTEGER NOT NULL CHECK (is_correct IN (0, 1)),
  response_time_ms INTEGER NOT NULL,
  points_awarded INTEGER NOT NULL DEFAULT 0,
  answered_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (session_player_id, question_id)
);
