import { z } from 'zod';

export const chatSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  projectId: z.union([z.string().uuid(), z.literal('all')]).optional().default('all'),
  repoUrl: z.string().trim().min(1).max(500).optional(),
  conversationId: z.string().trim().min(1).max(100).optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      }),
    )
    .max(20)
    .optional()
    .default([]),
});
