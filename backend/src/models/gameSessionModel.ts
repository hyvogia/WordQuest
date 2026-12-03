export type SessionStatus = 'LOBBY' | 'IN_PROGRESS' | 'FINISHED';
export type QuestionPhase = 'QUESTION' | 'RESULTS' | 'SCOREBOARD';

export interface GameSession {
  session_id: number;
  quiz_id: number;
  host_user_id: number;
  game_pin: string;
  status: SessionStatus;
  current_question_index: number;
  question_phase: QuestionPhase;
  question_started_at: string | null;
  created_at: string;
  ended_at: string | null;
}

export interface SessionPlayer {
  session_player_id: number;
  session_id: number;
  user_id: number | null;
  nickname: string;
  total_score: number;
  current_streak: number;
  is_connected: number;
  joined_at: string;
}

export interface PlayerAnswer {
  answer_id: number;
  session_player_id: number;
  question_id: number;
  selected_option_id: number;
  is_correct: number;
  response_time_ms: number;
  points_awarded: number;
  answered_at: string;
}
