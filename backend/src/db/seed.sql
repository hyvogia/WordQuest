-- Default Users
INSERT OR IGNORE INTO users (user_id, username, password_hash) VALUES
  (1, 'Andrew', '$2b$10$F3Zm8tk8HH2Z6vnF9jP3ZePzz8dWIG31fSnKQd3Ao8tIhJDgx0rF2'),
  (2, 'Bill', '$2b$10$stjeUvKLuUCEtJvjUgPkH.HMA8B5D1AopWRFVMN0dhzxmx5Bv.s0u'),
  (3, 'Carol', '$2b$10$T/LGjT.BYlwzVKc4HwBYyuEZ/XfkfAcFsnyCNRs1ukBlXoaYvpGXC');

-- Default Quizzes
INSERT OR IGNORE INTO quizzes (quiz_id, host_user_id, title, description) VALUES
  (1, 1, 'Everyday Synonyms', 'Core synonym warm-up for quick live multiplayer rounds.'),
  (2, 1, 'Emotion & Action Synonyms', 'Challenge your vocabulary with expressive adjectives and verbs.');

-- Default Questions
INSERT OR IGNORE INTO questions (question_id, quiz_id, prompt_word, question_order, time_limit_sec, base_points) VALUES
  (1, 1, 'happy', 1, 20, 1000),
  (2, 1, 'quick', 2, 20, 1000),
  (3, 1, 'smart', 3, 20, 1000),
  (4, 2, 'brave', 1, 20, 1000),
  (5, 2, 'begin', 2, 20, 1000),
  (6, 2, 'angry', 3, 20, 1000);

-- Default Question Options
INSERT OR IGNORE INTO question_options (option_id, question_id, option_key, option_text, is_correct) VALUES
  (1, 1, 'A', 'Joyful', 1),
  (2, 1, 'B', 'Angry', 0),
  (3, 1, 'C', 'Sad', 0),
  (4, 1, 'D', 'Tired', 0),

  (5, 2, 'A', 'Fast', 1),
  (6, 2, 'B', 'Slow', 0),
  (7, 2, 'C', 'Late', 0),
  (8, 2, 'D', 'Careful', 0),

  (9, 3, 'A', 'Clever', 1),
  (10, 3, 'B', 'Dull', 0),
  (11, 3, 'C', 'Lazy', 0),
  (12, 3, 'D', 'Forgetful', 0),

  (13, 4, 'A', 'Cowardly', 0),
  (14, 4, 'B', 'Fearless', 1),
  (15, 4, 'C', 'Weak', 0),
  (16, 4, 'D', 'Shy', 0),

  (17, 5, 'A', 'Stop', 0),
  (18, 5, 'B', 'Continue', 0),
  (19, 5, 'C', 'Start', 1),
  (20, 5, 'D', 'Delay', 0),

  (21, 6, 'A', 'Calm', 0),
  (22, 6, 'B', 'Furious', 1),
  (23, 6, 'C', 'Happy', 0),
  (24, 6, 'D', 'Relaxed', 0);

-- Default Sample Game Session
INSERT OR IGNORE INTO game_sessions (session_id, quiz_id, host_user_id, game_pin, status, current_question_index) VALUES
  (1, 1, 1, '482910', 'LOBBY', 0);

-- Default Sample Session Players
INSERT OR IGNORE INTO session_players (session_player_id, session_id, user_id, nickname, total_score, current_streak, is_connected) VALUES
  (1, 1, 2, 'Bill', 920, 1, 1),
  (2, 1, NULL, 'GuestStar', 850, 1, 1);

-- Default Sample Player Answers
INSERT OR IGNORE INTO player_answers (answer_id, session_player_id, question_id, selected_option_id, is_correct, response_time_ms, points_awarded) VALUES
  (1, 1, 1, 1, 1, 1600, 920),
  (2, 2, 1, 1, 1, 3000, 850);
