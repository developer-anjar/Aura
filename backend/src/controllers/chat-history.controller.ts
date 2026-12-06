import type { Request, Response } from 'express';
import { z } from 'zod';
import { ChatHistoryService } from '../services/chat-history.service.js';

export async function getConversations(req: Request, res: Response): Promise<void> {
  const conversations = await new ChatHistoryService().listConversations(req.user!);
  res.json({ success: true, data: conversations });
}

export async function clearConversation(req: Request, res: Response): Promise<void> {
  const conversationId = z.string().trim().min(1).max(100).parse(req.params.conversationId);
  await new ChatHistoryService().clearConversation(req.user!, conversationId);
  res.json({ success: true });
}
