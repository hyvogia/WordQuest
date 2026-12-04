-- Default Users
INSERT INTO users (user_id, username, password_hash) VALUES
  (1, 'andrew4821@gmail.com', '$2b$10$F3Zm8tk8HH2Z6vnF9jP3ZePzz8dWIG31fSnKQd3Ao8tIhJDgx0rF2'),
  (2, 'bill7394@gmail.com', '$2b$10$stjeUvKLuUCEtJvjUgPkH.HMA8B5D1AopWRFVMN0dhzxmx5Bv.s0u'),
  (3, 'carol5162@gmail.com', '$2b$10$T/LGjT.BYlwzVKc4HwBYyuEZ/XfkfAcFsnyCNRs1ukBlXoaYvpGXC')
ON CONFLICT (user_id) DO NOTHING;

-- Default Quizzes
INSERT INTO quizzes (quiz_id, host_user_id, title, description) VALUES
  (1, 1, 'US Citizenship Basics', 'Test your knowledge of 4 basic US civics and citizenship questions.'),
  (2, 1, 'Global Geography Quiz', 'Explore world oceans, capitals, continents, and rivers in 4 questions.')
ON CONFLICT (quiz_id) DO NOTHING;

-- Default Questions
INSERT INTO questions (question_id, quiz_id, prompt_word, question_order, time_limit_sec, base_points) VALUES
  (1, 1, 'What is the supreme law of the land in the United States?', 1, 20, 1000),
  (2, 1, 'How many stars are on the United States flag?', 2, 20, 1000),
  (3, 1, 'Who was the first President of the United States?', 3, 20, 1000),
  (4, 1, 'In what month do Americans vote for President?', 4, 20, 1000),
  (5, 2, 'What is the largest ocean on Earth?', 1, 20, 1000),
  (6, 2, 'Which country has the capital city Tokyo?', 2, 20, 1000),
  (7, 2, 'On which continent is the Sahara Desert located?', 3, 20, 1000),
  (8, 2, 'Which river flows through Cairo, Egypt?', 4, 20, 1000)
ON CONFLICT (question_id) DO NOTHING;

-- Default Question Options
INSERT INTO question_options (option_id, question_id, option_key, option_text, is_correct) VALUES
  (1, 1, 'A', 'The Declaration of Independence', 0),
  (2, 1, 'B', 'The Constitution', 1),
  (3, 1, 'C', 'The Bill of Rights', 0),
  (4, 1, 'D', 'The Federalist Papers', 0),

  (5, 2, 'A', '13', 0),
  (6, 2, 'B', '48', 0),
  (7, 2, 'C', '50', 1),
  (8, 2, 'D', '52', 0),

  (9, 3, 'A', 'George Washington', 1),
  (10, 3, 'B', 'Abraham Lincoln', 0),
  (11, 3, 'C', 'Thomas Jefferson', 0),
  (12, 3, 'D', 'John Adams', 0),

  (13, 4, 'A', 'January', 0),
  (14, 4, 'B', 'July', 0),
  (15, 4, 'C', 'October', 0),
  (16, 4, 'D', 'November', 1),

  (17, 5, 'A', 'Atlantic Ocean', 0),
  (18, 5, 'B', 'Pacific Ocean', 1),
  (19, 5, 'C', 'Indian Ocean', 0),
  (20, 5, 'D', 'Arctic Ocean', 0),

  (21, 6, 'A', 'South Korea', 0),
  (22, 6, 'B', 'China', 0),
  (23, 6, 'C', 'Japan', 1),
  (24, 6, 'D', 'Thailand', 0),

  (25, 7, 'A', 'Africa', 1),
  (26, 7, 'B', 'Asia', 0),
  (27, 7, 'C', 'Australia', 0),
  (28, 7, 'D', 'South America', 0),

  (29, 8, 'A', 'Amazon River', 0),
  (30, 8, 'B', 'Danube River', 0),
  (31, 8, 'C', 'Mississippi River', 0),
  (32, 8, 'D', 'Nile River', 1)
ON CONFLICT (option_id) DO NOTHING;

-- Default Sample Game Session
INSERT INTO game_sessions (session_id, quiz_id, host_user_id, game_pin, status, current_question_index) VALUES
  (1, 1, 1, '482910', 'LOBBY', 0)
ON CONFLICT (session_id) DO NOTHING;

-- Default Sample Session Players
INSERT INTO session_players (session_player_id, session_id, user_id, nickname, total_score, current_streak, is_connected) VALUES
  (1, 1, 2, 'Bill', 920, 1, 1),
  (2, 1, NULL, 'GuestStar', 850, 1, 1)
ON CONFLICT (session_player_id) DO NOTHING;

-- Default Sample Player Answers
INSERT INTO player_answers (answer_id, session_player_id, question_id, selected_option_id, is_correct, response_time_ms, points_awarded) VALUES
  (1, 1, 1, 2, 1, 1600, 920),
  (2, 2, 1, 2, 1, 3000, 850)
ON CONFLICT (answer_id) DO NOTHING;
