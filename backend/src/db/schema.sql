PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  user_id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quizzes (
  quiz_id INTEGER PRIMARY KEY AUTOINCREMENT,
  host_user_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  cover_image TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (host_user_id) REFERENCES users (user_id)
);

CREATE TABLE IF NOT EXISTS questions (
  question_id INTEGER PRIMARY KEY AUTOINCREMENT,
  quiz_id INTEGER NOT NULL,
  prompt_word TEXT NOT NULL,
  question_order INTEGER NOT NULL,
  time_limit_sec INTEGER NOT NULL DEFAULT 20,
  base_points INTEGER NOT NULL DEFAULT 1000,
  image_data TEXT,
  FOREIGN KEY (quiz_id) REFERENCES quizzes (quiz_id),
  UNIQUE (quiz_id, question_order)
);

CREATE TABLE IF NOT EXISTS question_options (
  option_id INTEGER PRIMARY KEY AUTOINCREMENT,
  question_id INTEGER NOT NULL,
  option_key TEXT NOT NULL CHECK (option_key IN ('A', 'B', 'C', 'D')),
  option_text TEXT NOT NULL,
  is_correct INTEGER NOT NULL DEFAULT 0 CHECK (is_correct IN (0, 1)),
  FOREIGN KEY (question_id) REFERENCES questions (question_id),
  UNIQUE (question_id, option_key)
);

CREATE TABLE IF NOT EXISTS game_sessions (
  session_id INTEGER PRIMARY KEY AUTOINCREMENT,
  quiz_id INTEGER NOT NULL,
  host_user_id INTEGER NOT NULL,
  game_pin TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'LOBBY' CHECK (status IN ('LOBBY', 'IN_PROGRESS', 'FINISHED')),
  current_question_index INTEGER NOT NULL DEFAULT 0,
  question_phase TEXT NOT NULL DEFAULT 'QUESTION' CHECK (question_phase IN ('QUESTION', 'RESULTS', 'SCOREBOARD')),
  question_started_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at TEXT,
  FOREIGN KEY (quiz_id) REFERENCES quizzes (quiz_id),
  FOREIGN KEY (host_user_id) REFERENCES users (user_id)
);

CREATE TABLE IF NOT EXISTS session_players (
  session_player_id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL,
  user_id INTEGER,
  nickname TEXT NOT NULL,
  total_score INTEGER NOT NULL DEFAULT 0,
  current_streak INTEGER NOT NULL DEFAULT 0,
  is_connected INTEGER NOT NULL DEFAULT 1 CHECK (is_connected IN (0, 1)),
  joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES game_sessions (session_id),
  FOREIGN KEY (user_id) REFERENCES users (user_id),
  UNIQUE (session_id, nickname)
);

CREATE TABLE IF NOT EXISTS player_answers (
  answer_id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_player_id INTEGER NOT NULL,
  question_id INTEGER NOT NULL,
  selected_option_id INTEGER NOT NULL,
  is_correct INTEGER NOT NULL CHECK (is_correct IN (0, 1)),
  response_time_ms INTEGER NOT NULL,
  points_awarded INTEGER NOT NULL DEFAULT 0,
  answered_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_player_id) REFERENCES session_players (session_player_id),
  FOREIGN KEY (question_id) REFERENCES questions (question_id),
  FOREIGN KEY (selected_option_id) REFERENCES question_options (option_id),
  UNIQUE (session_player_id, question_id)
);
