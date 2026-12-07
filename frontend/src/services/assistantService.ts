import type { ChatMessage, Conversation, Project, Task, TeamMember } from '@/types';
import { getTimeNowLabel } from '@/utils/formatters';

export interface AssistantContextPayload {
  prompt: string;
  projectId: string | 'all';
  repoUrl?: string;
  conversationId?: string;
  messages?: Pick<ChatMessage, 'role' | 'content'>[];
}

export interface AssistantResponseResult {
  message: ChatMessage;
  taskChanges: Array<{ operation: 'created' | 'updated'; task: Task }>;
  conversationId: string;
  historySaved: boolean | null;
  persistenceWarning?: string;
}

interface LocalAssistantWorkspace {
  projects: Project[];
  tasks: Task[];
  teamMembers: TeamMember[];
}

const today = () => new Date().toISOString().slice(0, 10);
const tomorrow = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
};

function overdueTasks(tasks: Task[]): Task[] {
  const currentDate = today();
  return tasks.filter((task) => task.status !== 'completed' && Boolean(task.dueDate) && task.dueDate < currentDate);
}

function buildLocalReply(payload: AssistantContextPayload, workspace: LocalAssistantWorkspace): {
  content: string;
  highlights?: { label: string; value: string }[];
  taskChanges: AssistantResponseResult['taskChanges'];
} {
  const prompt = payload.prompt.trim();
  const lower = prompt.toLowerCase();
  const selectedProject = workspace.projects.find((project) => project.id === payload.projectId);
  const namedProject = workspace.projects.find((project) => lower.includes(project.name.toLowerCase()));
  const project = selectedProject ?? namedProject;
  const scopedTasks = workspace.tasks.filter((task) => !project || task.projectId === project.id);
  const overdue = overdueTasks(scopedTasks);
  const completed = scopedTasks.filter((task) => task.status === 'completed').length;
  const active = scopedTasks.filter((task) => task.status === 'in-progress').length;
  const pending = scopedTasks.filter((task) => task.status === 'todo' || task.status === 'review').length;
  const changes: AssistantResponseResult['taskChanges'] = [];

  const assignment = lower.match(/assign\s+(?:the\s+)?(.+?)\s+to\s+([a-z][a-z .'-]+?)(?:\s+and\s+set\s+(?:the\s+)?deadline.*)?$/i);
  if (assignment) {
    const taskQuery = assignment[1].replace(/\s+task$/, '').trim();
    const assigneeQuery = assignment[2].trim();
    const targetTask = workspace.tasks.find((task) =>
      task.title.toLowerCase().includes(taskQuery) ||
      taskQuery.split(/\s+/).filter((word) => word.length > 3).some((word) => task.title.toLowerCase().includes(word))
    );
    const member = workspace.teamMembers.find((person) =>
      person.name.toLowerCase().includes(assigneeQuery) ||
      assigneeQuery.includes(person.name.split(' ')[0].toLowerCase())
    );
    if (targetTask && member) {
      const patch: Task = {
        ...targetTask,
        assigneeId: member.id,
        dueDate: /tomorrow/i.test(lower) ? tomorrow() : targetTask.dueDate,
        updatedAt: today(),
      };
      changes.push({ operation: 'updated', task: patch });
      return {
        content: `Done. I assigned “${targetTask.title}” to ${member.name}${/tomorrow/i.test(lower) ? ' and set its deadline to tomorrow' : ''}. The local dashboard has been updated.`,
        highlights: [
          { label: 'Task', value: targetTask.title },
          { label: 'Assignee', value: member.name },
          { label: 'Deadline', value: patch.dueDate || 'Not set' },
          { label: 'Mode', value: 'Local demo' },
        ],
        taskChanges: changes,
      };
    }
    return {
      content: `I couldn't match that request to an existing task and team member. Try naming a task title and one of these members: ${workspace.teamMembers.map((person) => person.name).join(', ')}.`,
      taskChanges: [],
    };
  }

  const completeIntent = /\b(mark|set|move|complete|finish)\b/.test(lower) && /\b(done|complete|completed|finish|finished)\b/.test(lower);
  if (completeIntent) {
    const targetTask = workspace.tasks.find((task) => lower.includes(task.title.toLowerCase()));
    if (targetTask) {
      const updated = { ...targetTask, status: 'completed' as const, updatedAt: today() };
      changes.push({ operation: 'updated', task: updated });
      return {
        content: `Marked “${targetTask.title}” as completed. Your dashboard metrics have been recalculated.`,
        highlights: [{ label: 'Task', value: targetTask.title }, { label: 'Status', value: 'Completed' }],
        taskChanges: changes,
      };
    }
  }

  const createMatch = prompt.match(/(?:create|add)\s+(?:a\s+)?task\s*(?:called|named|:)?\s*(.+)$/i);
  if (createMatch) {
    const title = createMatch[1].trim().replace(/[.!?]+$/, '');
    if (title) {
      const targetProject = project ?? workspace.projects[0];
      if (!targetProject) {
        return { content: 'There is no project in the local demo workspace yet. Create a project first, then try again.', taskChanges: [] };
      }
      const task: Task = {
        id: `task-local-${Date.now()}`,
        title,
        description: 'Created through the AURA local demo assistant.',
        projectId: targetProject.id,
        assigneeId: '',
        status: 'todo',
        priority: 'medium',
        dueDate: '',
        tags: ['AURA', 'Demo'],
        createdAt: today(),
        updatedAt: today(),
      };
      changes.push({ operation: 'created', task });
      return {
        content: `Created “${title}” in ${targetProject.name}. It is currently unassigned and marked as To do.`,
        highlights: [{ label: 'Project', value: targetProject.name }, { label: 'Status', value: 'To do' }],
        taskChanges: changes,
      };
    }
  }

  if (/overdue|late|behind schedule|past due/.test(lower)) {
    return {
      content: overdue.length
        ? `I found ${overdue.length} overdue task(s)${project ? ` in ${project.name}` : ' across the workspace'}:\n\n${overdue.map((task) => {
            const assignee = workspace.teamMembers.find((member) => member.id === task.assigneeId)?.name ?? 'Unassigned';
            return `• ${task.title} — ${assignee} (due ${task.dueDate})`;
          }).join('\n')}\n\nThese items should be reviewed first.`
        : `There are no overdue tasks${project ? ` in ${project.name}` : ' across the workspace'}.`,
      highlights: [{ label: 'Overdue', value: String(overdue.length) }, { label: 'Scope', value: project?.name ?? 'All projects' }],
      taskChanges: [],
    };
  }

  if (/workload|team|who is|assigned to|responsibilit/.test(lower)) {
    const lines = workspace.teamMembers.map((member) => {
      const assigned = workspace.tasks.filter((task) => task.assigneeId === member.id);
      const open = assigned.filter((task) => task.status !== 'completed').length;
      const done = assigned.length - open;
      return `• ${member.name}: ${open} active, ${done} completed`;
    });
    return {
      content: `Here is the current team workload:\n\n${lines.join('\n')}\n\nThis summary is calculated from the local demo dataset.`,
      highlights: [{ label: 'Team members', value: String(workspace.teamMembers.length) }, { label: 'Active tasks', value: String(workspace.tasks.filter((task) => task.status !== 'completed').length) }],
      taskChanges: [],
    };
  }

  if (/standup|daily report|daily update|report/.test(lower)) {
    const lines = workspace.teamMembers.map((member) => {
      const assigned = workspace.tasks.filter((task) => task.assigneeId === member.id);
      const current = assigned.filter((task) => task.status !== 'completed');
      return `• ${member.name}: ${current.length} active task(s)${current.length ? ` — ${current.slice(0, 2).map((task) => task.title).join('; ')}` : ''}`;
    });
    return {
      content: `Daily standup snapshot\n\n${lines.join('\n')}\n\nWorkspace totals: ${workspace.tasks.length} tasks, ${completed} completed in scope, ${overdue.length} overdue. Generated from local demo data.`,
      highlights: [{ label: 'Projects', value: String(workspace.projects.length) }, { label: 'Completed', value: String(completed) }, { label: 'Overdue', value: String(overdue.length) }],
      taskChanges: [],
    };
  }

  if (/project|status|progress|summary|overview/.test(lower)) {
    const projectLines = (project ? [project] : workspace.projects).map((item) => {
      const items = workspace.tasks.filter((task) => task.projectId === item.id);
      const done = items.filter((task) => task.status === 'completed').length;
      const late = overdueTasks(items).length;
      return `• ${item.name}: ${item.progress}% progress, ${done}/${items.length} tasks completed, ${late} overdue`;
    });
    return {
      content: `Project status overview\n\n${projectLines.join('\n')}\n\n${project ? project.summary : 'AURA is tracking all demo projects from the local workspace dataset.'}`,
      highlights: [
        { label: 'Projects', value: String(project ? 1 : workspace.projects.length) },
        { label: 'Completed', value: String(completed) },
        { label: 'In Progress', value: String(active) },
        { label: 'Pending', value: String(pending) },
        { label: 'Overdue', value: String(overdue.length) },
      ],
      taskChanges: [],
    };
  }

  return {
    content: `I can help with project status, overdue tasks, team workload, daily standups, and task actions. Try one of these:\n\n• “Summarize project status”\n• “Show overdue tasks”\n• “Show team workload”\n• “Assign the landing page design task to Atharv”\n• “Mark API Testing as completed”\n\nThis AURA build uses a local rule-based assistant and sample workspace data. No backend or external AI service is connected.`,
    taskChanges: [],
  };
}

export async function generateAssistantReply(
  payload: AssistantContextPayload,
  workspace: LocalAssistantWorkspace,
): Promise<AssistantResponseResult> {
  const response = buildLocalReply(payload, workspace);
  return {
    message: {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      content: response.content,
      timestamp: getTimeNowLabel(),
      projectId: payload.projectId === 'all' ? undefined : payload.projectId,
      highlights: response.highlights,
    },
    taskChanges: response.taskChanges,
    conversationId: payload.conversationId ?? `conv-${Date.now()}`,
    historySaved: true,
  };
}

export async function loadAssistantConversations(): Promise<Conversation[]> {
  return [];
}

export async function clearAssistantConversation(_conversationId: string): Promise<void> {
  // Conversation state is persisted by the frontend local workspace store.
}
