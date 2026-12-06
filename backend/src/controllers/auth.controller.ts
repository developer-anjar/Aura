import type { Request, Response } from 'express';
import { sendSuccess } from '../utils/response.utils.js';

export function getCurrentUser(req: Request, res: Response): void {
  const user = req.user!;
  sendSuccess(res, {
    id: user.id,
    email: user.email,
    name: String(user.user_metadata.name ?? user.email?.split('@')[0] ?? 'AURA User'),
  });
}
