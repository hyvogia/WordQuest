export interface User {
  user_id: number;
  username: string;
  created_at: string;
}

export interface UserWithPassword extends User {
  password_hash: string;
}
