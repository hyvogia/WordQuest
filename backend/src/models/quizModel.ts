export interface Quiz {
  quiz_id: number;
  host_user_id: number;
  host_username: string;
  title: string;
  description: string | null;
  cover_image: string | null;
  question_count: number;
  created_at: string;
}
