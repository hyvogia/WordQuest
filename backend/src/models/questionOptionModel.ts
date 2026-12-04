export type OptionKey = 'A' | 'B' | 'C' | 'D';

export interface QuestionOption {
  option_id: number;
  question_id: number;
  option_key: OptionKey;
  option_text: string;
  is_correct: number;
}
