import type { SupabaseClient, User } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '../config/supabase.js';
import { AppError } from '../utils/errors.js';

interface ConversationRow {
  id: string;
  user_id: string;
  title: string;
  project_id: string;
  updated_at: string;
}

interface MessageRow {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  project_id: string | null;
  created_at: string;
}

export class ChatHistoryService {
  constructor(private readonly supabase: SupabaseClient = getSupabaseAdmin()) {}

  async listConversations(user: User) {
    const { data: conversationData, error: conversationError } = await this.supabase
      .from('chat_conversations')
      .select('id, user_id, title, project_id, updated_at')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(50);

    if (conversationError) throw chatHistoryError('list conversations', conversationError);
    const conversations = (conversationData ?? []) as ConversationRow[];
    if (conversations.length === 0) return [];

    const { data: messageData, error: messageError } = await this.supabase
      .from('chat_messages')
      .select('id, conversation_id, role, content, project_id, created_at')
      .eq('user_id', user.id)
      .in('conversation_id', conversations.map((conversation) => conversation.id))
      .order('created_at', { ascending: true });

    if (messageError) throw chatHistoryError('list messages', messageError);
    const messages = (messageData ?? []) as MessageRow[];

    return conversations.map((conversation) => ({
      ...conversation,
      messages: messages
        .filter((message) => message.conversation_id === conversation.id)
        .map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
          project_id: message.project_id,
          created_at: message.created_at,
        })),
    }));
  }

  async saveMessagePair(
    userId: string,
    conversationId: string,
    projectId: string,
    prompt: string,
    reply: string,
  ): Promise<void> {
    const { data: existing, error: lookupError } = await this.supabase
      .from('chat_conversations')
      .select('id, user_id, title')
      .eq('id', conversationId)
      .maybeSingle();

    if (lookupError) throw chatHistoryError('find conversation', lookupError);
    if (existing && existing.user_id !== userId) {
      throw new AppError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found.');
    }

    const createdAt = new Date();
    const updatedAt = new Date(createdAt.getTime() + 1).toISOString();
    const title = existing?.title && existing.title !== 'New Conversation'
      ? existing.title
      : prompt.slice(0, 100);
    const conversationUpdate = {
      title,
      project_id: projectId,
      updated_at: updatedAt,
    };

    if (existing) {
      const { error: updateError } = await this.supabase
        .from('chat_conversations')
        .update(conversationUpdate)
        .eq('id', conversationId)
        .eq('user_id', userId);
      if (updateError) throw chatHistoryError('update conversation', updateError);
    } else {
      const { error: insertError } = await this.supabase
        .from('chat_conversations')
        .insert({
          id: conversationId,
          user_id: userId,
          ...conversationUpdate,
          created_at: createdAt.toISOString(),
        });
      if (insertError) throw chatHistoryError('create conversation', insertError);
    }

    const { error: messagesError } = await this.supabase
      .from('chat_messages')
      .insert([
        {
          conversation_id: conversationId,
          user_id: userId,
          role: 'user',
          content: prompt,
          project_id: projectId,
          created_at: createdAt.toISOString(),
        },
        {
          conversation_id: conversationId,
          user_id: userId,
          role: 'assistant',
          content: reply,
          project_id: projectId,
          created_at: updatedAt,
        },
      ]);

    if (messagesError) throw chatHistoryError('save messages', messagesError);
  }

  async clearConversation(user: User, conversationId: string): Promise<void> {
    const { data: conversation, error: lookupError } = await this.supabase
      .from('chat_conversations')
      .select('id, user_id')
      .eq('id', conversationId)
      .maybeSingle();

    if (lookupError) throw chatHistoryError('find conversation to clear', lookupError);
    if (!conversation) return;
    if (conversation.user_id !== user.id) {
      throw new AppError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found.');
    }

    const { error: deleteError } = await this.supabase
      .from('chat_messages')
      .delete()
      .eq('conversation_id', conversationId)
      .eq('user_id', user.id);
    if (deleteError) throw chatHistoryError('clear messages', deleteError);

    const { error: updateError } = await this.supabase
      .from('chat_conversations')
      .update({ title: 'New Conversation', updated_at: new Date().toISOString() })
      .eq('id', conversationId)
      .eq('user_id', user.id);
    if (updateError) throw chatHistoryError('update cleared conversation', updateError);
  }
}

function chatHistoryError(
  operation: string,
  error: { code?: string; message?: string },
): AppError {
  console.error('Chat history database operation failed.', {
    operation,
    code: error.code ?? 'unknown',
    message: error.message ?? 'No database error message was provided.',
  });
  return new AppError(
    503,
    'CHAT_HISTORY_UNAVAILABLE',
    'Chat history is unavailable. Apply the chat history migration and try again.',
  );
}
