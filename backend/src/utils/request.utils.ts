import type { Request } from 'express';
import { z } from 'zod';
import { AppError } from './errors.js';

export function routeParam(req: Request, name: string): string {
  const value = req.params[name];
  if (typeof value !== 'string' || !z.string().uuid().safeParse(value).success) {
    throw new AppError(400, 'VALIDATION_ERROR', `A valid ${name} is required.`);
  }
  return value;
}
