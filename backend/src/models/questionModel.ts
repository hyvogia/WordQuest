export interface Question {
  question_id: number;
  quiz_id: number;
  prompt_word: string;
  question_order: number;
  time_limit_sec: number;
  base_points: number;
  image_data: string | null;
}
