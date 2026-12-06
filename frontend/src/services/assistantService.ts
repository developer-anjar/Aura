import { ChatMessage, Conversation, Task } from '@/types';
import { apiRequest } from '@/services/apiClient';
import { mapTaskFromApi, type TaskApiRecord } from '@/services/workspaceService';
import { getTimeNowLabel } from '@/utils/formatters';

export interface AssistantContextPayload {
  prompt: string;
  projectId: string | 'all';
  repoUrl?: string;
  conversationId?: string;
  messages?: Pick<ChatMessage, 'role' | 'content'>[];
}

interface ApiToolResult {
  tool: string;
  success: boolean;
  data?: Record<string, unknown>;
}

interface ChatApiResponse {
  success: true;
  message: string;
  data: ApiToolResult[];
  conversationId: string;
  historySaved: boolean | null;
  persistenceWarning?: string;
}

export interface AssistantResponseResult {
  message: ChatMessage;
  taskChanges: Array<{ operation: 'created' | 'updated'; task: Task }>;
  conversationId: string;
  historySaved: boolean | null;
  persistenceWarning?: string;
}

interface ConversationApiRecord {
  id: string;
  title: string;
  project_id: string;
  updated_at: string;
  messages: Array<{
    id: string;
    role: 'user' | 'assistant';
    content: string;
    project_id: string | null;
    created_at: string;
  }>;
}

function isTaskApiRecord(value: Record<string, unknown>): value is Record<string, unknown> & TaskApiRecord {
  return (
    typeof value.id === 'string' &&
    typeof value.project_id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.description === 'string' &&
    typeof value.created_at === 'string' &&
    typeof value.updated_at === 'string' &&
    (value.assigned_to === null || typeof value.assigned_to === 'string') &&
    (value.due_date === null || typeof value.due_date === 'string') &&
    (value.status === 'todo' || value.status === 'in_progress' || value.status === 'in-progress' ||
      value.status === 'review' || value.status === 'completed') &&
    (value.priority === 'low' || value.priority === 'medium' || value.priority === 'high')
  );
}

export async function generateAssistantReply(
  payload: AssistantContextPayload
): Promise<AssistantResponseResult> {
  const response = await apiRequest<ChatApiResponse>('/chat', {
    method: 'POST',
    body: {
      message: payload.prompt,
      projectId: payload.projectId,
      repoUrl: payload.repoUrl,
      conversationId: payload.conversationId,
      messages: payload.messages?.slice(-10) ?? [],
    },
  });

  const taskChanges = response.data.flatMap((result) => {
    if (!result.success || !result.data) return [];
    if (result.tool !== 'create_task' && result.tool !== 'update_task') return [];
    if (!isTaskApiRecord(result.data)) return [];
    const task = mapTaskFromApi(result.data);
    return [{ operation: result.tool === 'create_task' ? 'created' as const : 'updated' as const, task }];
  });
  const report = response.data.find(
    (result) => result.tool === 'generate_project_report' && result.success
  )?.data;
  const stats =
    report && typeof report.stats === 'object' && report.stats !== null
      ? report.stats as Record<string, unknown>
      : null;
  const highlights = stats &&
    typeof stats.completionPercentage === 'number' &&
    typeof stats.completedTasks === 'number' &&
    typeof stats.totalTasks === 'number' &&
    typeof stats.pendingTasks === 'number' &&
    typeof stats.inProgressTasks === 'number' &&
    typeof stats.overdueTasks === 'number'
    ? [
        { label: 'Completion', value: `${stats.completionPercentage}%` },
        { label: 'Completed', value: `${stats.completedTasks}/${stats.totalTasks}` },
        { label: 'Pending', value: String(stats.pendingTasks) },
        { label: 'In Progress', value: String(stats.inProgressTasks) },
        { label: 'Overdue', value: String(stats.overdueTasks) },
      ]
    : undefined;

  return {
    message: {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      content: response.message,
      timestamp: getTimeNowLabel(),
      projectId: payload.projectId === 'all' ? undefined : payload.projectId,
      highlights,
    },
    taskChanges,
    conversationId: response.conversationId,
    historySaved: response.historySaved,
    persistenceWarning: response.persistenceWarning,
  };
}

export async function loadAssistantConversations(): Promise<Conversation[]> {
  const response = await apiRequest<{ success: true; data: ConversationApiRecord[] }>(
    '/chat/conversations'
  );
  return response.data.map((conversation) => ({
    id: conversation.id,
    title: conversation.title,
    projectId: conversation.project_id,
    updatedAt: formatHistoryDate(conversation.updated_at),
    messages: conversation.messages.map((message) => ({
      id: message.id,
      role: message.role,
      content: message.content,
      timestamp: formatHistoryTime(message.created_at),
      projectId: message.project_id ?? undefined,
    })),
  }));
}

export async function clearAssistantConversation(conversationId: string): Promise<void> {
  await apiRequest<{ success: true }>(
    `/chat/conversations/${encodeURIComponent(conversationId)}/messages`,
    { method: 'DELETE' }
  );
}

function formatHistoryDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatHistoryTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
