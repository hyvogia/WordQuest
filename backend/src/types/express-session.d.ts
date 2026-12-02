import 'express-session';
import type { User } from '../models/userModel.ts';

declare module 'express-session' {
  interface SessionData {
    user?: User;
    expiresAt?: number;
  }
}
