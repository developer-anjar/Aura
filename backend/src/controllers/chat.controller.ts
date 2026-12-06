import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { chatSchema } from '../schemas/chat.schema.js';
import { AgentService } from '../services/agent.service.js';
import { ChatHistoryService } from '../services/chat-history.service.js';
import { AppError } from '../utils/errors.js';

export async function postChat(req: Request, res: Response): Promise<void> {
  const parsed = chatSchema.parse(req.body);
  const user = req.user!;
  const result = await new AgentService().respond(user, parsed);
  const conversationId = parsed.conversationId ?? randomUUID();
  let historySaved: boolean | null = null;
  let persistenceWarning: string | undefined;

  if (parsed.conversationId) {
    try {
      await new ChatHistoryService().saveMessagePair(
        user.id,
        conversationId,
        parsed.projectId,
        parsed.message,
        result.message,
      );
      historySaved = true;
    } catch (error) {
      if (!(error instanceof AppError) || error.code !== 'CHAT_HISTORY_UNAVAILABLE') throw error;
      historySaved = false;
      persistenceWarning = 'AURA replied, but chat history could not be saved. Apply the chat history migration and try again.';
    }
  }

  res.json({
    success: true,
    message: result.message,
    data: result.data,
    conversationId,
    historySaved,
    persistenceWarning,
  });
}
