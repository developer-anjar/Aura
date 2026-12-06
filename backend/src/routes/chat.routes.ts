import { Router } from 'express';
import { clearConversation, getConversations } from '../controllers/chat-history.controller.js';
import { postChat } from '../controllers/chat.controller.js';
import { chatRateLimit } from '../middleware/rateLimit.middleware.js';

export const chatRouter = Router();
chatRouter.get('/conversations', getConversations);
chatRouter.delete('/conversations/:conversationId/messages', clearConversation);
chatRouter.post('/', chatRateLimit, postChat);
