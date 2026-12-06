import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  Activity,
  AppSettings,
  ChatMessage,
  Conversation,
  Integration,
  NotificationItem,
  Project,
  Report,
  Task,
  TaskPriority,
  TaskStatus,
  TeamMember,
  ToastMessage,
} from '@/types';
import {
  DEFAULT_SETTINGS,
  INITIAL_INTEGRATIONS,
  INITIAL_NOTIFICATIONS,
} from '@/data/mockData';
import {
  clearAssistantConversation,
  generateAssistantReply,
  loadAssistantConversations,
} from '@/services/assistantService';
import { buildOperationsReport } from '@/services/reportService';
import {
  loadWorkspace,
  mapTaskFromApi,
  type TaskApiRecord,
} from '@/services/workspaceService';
import { apiRequest } from '@/services/apiClient';
import {
  fetchGitHubCommits,
  getActiveGitHubRepository,
  normalizeGitHubRepositoryUrl,
  rememberGitHubRepository,
  type GitHubCommit,
} from '@/services/githubService';
import { useAuth } from '@/context/AuthContext';
import { getTimeNowLabel } from '@/utils/formatters';

export interface CreateTaskInput {
  title: string;
  description: string;
  projectId: string;
  assigneeId: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  tags?: string[];
}

export interface CreateProjectInput {
  name: string;
  description: string;
  summary: string;
  accent: 'orange' | 'lavender';
  tags?: string[];
}

interface WorkspaceContextValue {
  projects: Project[];
  tasks: Task[];
  teamMembers: TeamMember[];
  activities: Activity[];
  conversations: Conversation[];
  activeConversationId: string;
  dashboardMessages: ChatMessage[];
  integrations: Integration[];
  notifications: NotificationItem[];
  settings: AppSettings;
  toasts: ToastMessage[];
  searchQuery: string;
  isAiThinking: boolean;
  isDashboardThinking: boolean;
  isConversationHistoryLoading: boolean;
  conversationHistoryError: string | null;
  generatedReport: Report | null;
  githubRepositoryUrl: string;
  githubCommits: GitHubCommit[];
  isGitHubLoading: boolean;
  hasLoadedGitHubRepository: boolean;

  // Modals state
  isCreateTaskOpen: boolean;
  taskModalDefaults: Partial<CreateTaskInput> | null;
  isCreateProjectOpen: boolean;
  selectedTask: Task | null;
  isReportModalOpen: boolean;
  isProModalOpen: boolean;

  // Actions
  setSearchQuery: (q: string) => void;
  setActiveConversationId: (id: string) => void;
  createConversation: (projectId?: string | 'all') => string;
  clearConversation: (id: string) => Promise<boolean>;
  sendAssistantMessage: (prompt: string, projectId: string | 'all') => Promise<boolean>;
  sendDashboardMessage: (prompt: string) => Promise<boolean>;
  connectGitHubRepository: (repoUrl: string) => Promise<GitHubCommit[]>;
  clearDashboardMessages: () => void;

  createTask: (input: CreateTaskInput) => Promise<Task | null>;
  updateTask: (id: string, patch: Partial<Task>) => Promise<boolean>;
  updateTaskStatus: (id: string, status: TaskStatus) => Promise<void>;
  toggleTaskCompletion: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<boolean>;

  createProject: (input: CreateProjectInput) => Promise<Project | null>;
  toggleIntegration: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (patch: Partial<AppSettings>) => void;

  generateReport: () => Promise<Report | null>;
  openCreateTaskModal: (defaults?: Partial<CreateTaskInput>) => void;
  closeCreateTaskModal: () => void;
  openCreateProjectModal: () => void;
  closeCreateProjectModal: () => void;
  openTaskDetail: (task: Task) => void;
  closeTaskDetail: () => void;
  closeReportModal: () => void;
  setProModalOpen: (open: boolean) => void;

  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

function makeLocalConversation(projectId: string | 'all' = 'all'): Conversation {
  return {
    id: globalThis.crypto.randomUUID(),
    title: 'New Conversation',
    projectId,
    updatedAt: getTimeNowLabel(),
    messages: [],
  };
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string>('');
  const [dashboardMessages, setDashboardMessages] = useState<ChatMessage[]>([]);
  const [integrations, setIntegrations] = useState<Integration[]>(INITIAL_INTEGRATIONS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [isDashboardThinking, setIsDashboardThinking] = useState(false);
  const [isConversationHistoryLoading, setIsConversationHistoryLoading] = useState(false);
  const [conversationHistoryError, setConversationHistoryError] = useState<string | null>(null);
  const [generatedReport, setGeneratedReport] = useState<Report | null>(null);
  const [githubRepositoryUrl, setGitHubRepositoryUrl] = useState(getActiveGitHubRepository);
  const [githubCommits, setGitHubCommits] = useState<GitHubCommit[]>([]);
  const [isGitHubLoading, setIsGitHubLoading] = useState(false);
  const [hasLoadedGitHubRepository, setHasLoadedGitHubRepository] = useState(false);

  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [taskModalDefaults, setTaskModalDefaults] =
    useState<Partial<CreateTaskInput> | null>(null);
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isProModalOpen, setProModalOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.appearance.theme);
  }, [settings.appearance.theme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast]
  );

  useEffect(() => {
    if (!user) return;
    let active = true;
    const localConversation = makeLocalConversation();
    setConversations([localConversation]);
    setActiveConversationId(localConversation.id);
    setDashboardMessages([]);
    setConversationHistoryError(null);
    setIsConversationHistoryLoading(true);

    void loadWorkspace()
      .then((workspace) => {
        if (!active) return;
        setProjects(workspace.projects);
        setTasks(workspace.tasks);
        setTeamMembers(workspace.teamMembers);
        setActivities([]);
        setSettings((current) => ({
          ...current,
          profile: {
            ...current.profile,
            name: String(user.user_metadata.name ?? user.email?.split('@')[0] ?? 'AURA User'),
            email: user.email ?? '',
          },
        }));
      })
      .catch((error: unknown) => {
        if (!active) return;
        addToast({
          title: 'Workspace unavailable',
          description: error instanceof Error ? error.message : 'Could not load workspace data.',
          variant: 'error',
        });
      });

    void loadAssistantConversations()
      .then((loadedConversations) => {
        if (!active) return;
        if (loadedConversations.length > 0) {
          setConversations(loadedConversations);
          setActiveConversationId(loadedConversations[0].id);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof Error
          ? error.message
          : 'Saved conversations could not be loaded.';
        setConversationHistoryError(message);
        addToast({
          title: 'Chat history unavailable',
          description: message,
          variant: 'error',
        });
      })
      .finally(() => {
        if (active) setIsConversationHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, addToast]);

  const prependActivity = useCallback((activity: Omit<Activity, 'id' | 'timestamp' | 'relativeTime'>) => {
    const newActivity: Activity = {
      ...activity,
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
      relativeTime: 'Just now',
    };
    setActivities((prev) => [newActivity, ...prev]);
  }, []);

  const createTask = useCallback(
    async (input: CreateTaskInput): Promise<Task | null> => {
      try {
        const response = await apiRequest<{ data: TaskApiRecord }>('/tasks', {
          method: 'POST',
          body: {
            projectId: input.projectId,
            title: input.title,
            description: input.description,
            priority: input.priority,
            status: input.status === 'in-progress' ? 'in_progress' : input.status,
            assignedTo: input.assigneeId || null,
            dueDate: input.dueDate || null,
          },
        });
        const newTask = mapTaskFromApi(response.data);
        const nextTasks = [newTask, ...tasks];
        setTasks(nextTasks);
        setProjects((current) =>
          current.map((project) => {
            const scoped = nextTasks.filter((task) => task.projectId === project.id);
            return {
              ...project,
              progress: scoped.length
                ? Math.round((scoped.filter((task) => task.status === 'completed').length / scoped.length) * 100)
                : 0,
            };
          })
        );
        const assignee = teamMembers.find((member) => member.id === newTask.assigneeId);
        prependActivity({
          actorName: settings.profile.name.split(' ')[0],
          actorType: 'member',
          action: 'created',
          targetTitle: newTask.title,
          projectId: newTask.projectId,
          accent: 'orange',
        });
        addToast({
          title: 'Task created',
          description: `"${newTask.title}" added${assignee ? ` and assigned to ${assignee.name}` : ''}.`,
          variant: 'success',
        });
        return newTask;
      } catch (error) {
        addToast({
          title: 'Task creation failed',
          description: error instanceof Error ? error.message : 'Please try again.',
          variant: 'error',
        });
        return null;
      }
    },
    [tasks, teamMembers, settings.profile.name, prependActivity, addToast]
  );

  const updateTask = useCallback(
    async (id: string, patch: Partial<Task>): Promise<boolean> => {
      const requestPatch: Record<string, unknown> = {};
      if (patch.title !== undefined) requestPatch.title = patch.title;
      if (patch.description !== undefined) requestPatch.description = patch.description;
      if (patch.status !== undefined) {
        requestPatch.status = patch.status === 'in-progress' ? 'in_progress' : patch.status;
      }
      if (patch.priority !== undefined) requestPatch.priority = patch.priority;
      if (patch.assigneeId !== undefined) requestPatch.assignedTo = patch.assigneeId || null;
      if (patch.dueDate !== undefined) requestPatch.dueDate = patch.dueDate || null;
      try {
        const response = await apiRequest<{ data: TaskApiRecord }>(`/tasks/${id}`, {
          method: 'PATCH',
          body: requestPatch,
        });
        const updatedTask = mapTaskFromApi(response.data);
        const nextTasks = tasks.map((task) => task.id === id ? updatedTask : task);
        setTasks(nextTasks);
        setProjects((current) =>
          current.map((project) => {
            const scoped = nextTasks.filter((task) => task.projectId === project.id);
            return {
              ...project,
              progress: scoped.length
                ? Math.round((scoped.filter((task) => task.status === 'completed').length / scoped.length) * 100)
                : 0,
            };
          })
        );
        setSelectedTask((prev) => prev?.id === id ? updatedTask : prev);
        addToast({
          title: 'Task updated',
          description: `"${updatedTask.title}" changes saved.`,
          variant: 'success',
        });
        return true;
      } catch (error) {
        addToast({
          title: 'Task update failed',
          description: error instanceof Error ? error.message : 'Please try again.',
          variant: 'error',
        });
        return false;
      }
    },
    [tasks, addToast]
  );

  const updateTaskStatus = useCallback(
    async (id: string, status: TaskStatus): Promise<void> => {
      const target = tasks.find((t) => t.id === id);
      if (!target || target.status === status) return;
      const updated = await updateTask(id, { status });
      if (!updated) return;

      const assignee = teamMembers.find((member) => member.id === target.assigneeId);
      prependActivity({
        actorName: assignee?.name.split(' ')[0] ?? settings.profile.name.split(' ')[0],
        actorType: 'member',
        action: status === 'completed' ? 'completed' : `moved to ${status.replace('-', ' ')}`,
        targetTitle: target.title,
        projectId: target.projectId,
        accent: status === 'completed' ? 'orange' : 'lavender',
      });
    },
    [tasks, teamMembers, settings.profile.name, updateTask, prependActivity]
  );

  const toggleTaskCompletion = useCallback(
    async (id: string): Promise<void> => {
      const target = tasks.find((t) => t.id === id);
      if (!target) return;
      const nextStatus: TaskStatus =
        target.status === 'completed' ? 'in-progress' : 'completed';
      await updateTaskStatus(id, nextStatus);
    },
    [tasks, updateTaskStatus]
  );

  const deleteTask = useCallback(
    async (id: string): Promise<boolean> => {
      const target = tasks.find((t) => t.id === id);
      try {
        await apiRequest(`/tasks/${id}`, { method: 'DELETE', body: { confirm: true } });
        const nextTasks = tasks.filter((task) => task.id !== id);
        setTasks(nextTasks);
        setProjects((current) =>
          current.map((project) => {
            const scoped = nextTasks.filter((task) => task.projectId === project.id);
            return {
              ...project,
              progress: scoped.length
                ? Math.round((scoped.filter((task) => task.status === 'completed').length / scoped.length) * 100)
                : 0,
            };
          })
        );
        setSelectedTask((prev) => (prev && prev.id === id ? null : prev));
        if (target) {
          addToast({
            title: 'Task removed',
            description: `"${target.title}" was deleted.`,
            variant: 'success',
          });
        }
        return true;
      } catch (error) {
        addToast({
          title: 'Task deletion failed',
          description: error instanceof Error ? error.message : 'Please try again.',
          variant: 'error',
        });
        return false;
      }
    },
    [tasks, addToast]
  );

  const createProject = useCallback(
    async (input: CreateProjectInput): Promise<Project | null> => {
      try {
        const response = await apiRequest<{
          data: { id: string; name: string; description: string; owner_id: string; created_at: string };
        }>('/projects', {
          method: 'POST',
          body: {
            name: input.name,
            description: `${input.description}\n\n${input.summary}`.trim(),
          },
        });
        const newProject: Project = {
          id: response.data.id,
          name: response.data.name,
          description: input.description,
          summary: input.summary,
          ownerId: response.data.owner_id,
          memberIds: [response.data.owner_id],
          progress: 0,
          status: 'active',
          dueDate: '',
          accent: input.accent,
          tags: input.tags ?? [],
          createdAt: response.data.created_at.slice(0, 10),
        };
        setProjects((prev) => [newProject, ...prev]);
        prependActivity({
          actorName: settings.profile.name.split(' ')[0],
          actorType: 'member',
          action: 'created project',
          targetTitle: newProject.name,
          projectId: newProject.id,
          accent: newProject.accent,
        });
        addToast({
          title: 'Project created',
          description: `"${newProject.name}" is now active.`,
          variant: 'success',
        });
        return newProject;
      } catch (error) {
        addToast({
          title: 'Project creation failed',
          description: error instanceof Error ? error.message : 'Please try again.',
          variant: 'error',
        });
        return null;
      }
    },
    [settings.profile.name, prependActivity, addToast]
  );

  const createConversation = useCallback(
    (projectId: string | 'all' = 'all'): string => {
      const newConv = makeLocalConversation(projectId);
      setConversations((prev) => [newConv, ...prev]);
      setActiveConversationId(newConv.id);
      return newConv.id;
    },
    []
  );

  const clearConversation = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        await clearAssistantConversation(id);
        setConversations((prev) =>
          prev.map((conversation) =>
            conversation.id === id
              ? { ...conversation, title: 'New Conversation', updatedAt: getTimeNowLabel(), messages: [] }
              : conversation
          )
        );
        addToast({ title: 'Conversation cleared' });
        return true;
      } catch (error) {
        addToast({
          title: 'Could not clear conversation',
          description: error instanceof Error ? error.message : 'Please try again.',
          variant: 'error',
        });
        return false;
      }
    },
    [addToast]
  );

  const sendAssistantMessage = useCallback(
    async (prompt: string, projectId: string | 'all'): Promise<boolean> => {
      const trimmed = prompt.trim();
      if (!trimmed) return false;
      const currentConversation = conversations.find((c) => c.id === activeConversationId);
      const conversation = currentConversation ?? makeLocalConversation(projectId);
      if (!currentConversation) {
        setConversations((prev) => [conversation, ...prev]);
        setActiveConversationId(conversation.id);
      }
      const userMsg: ChatMessage = {
        id: `msg-${Date.now()}-u`,
        role: 'user',
        content: trimmed,
        timestamp: getTimeNowLabel(),
        projectId: projectId === 'all' ? undefined : projectId,
      };

      setIsAiThinking(true);
      try {
        const result = await generateAssistantReply({
          prompt: trimmed,
          projectId,
          repoUrl: githubRepositoryUrl || undefined,
          conversationId: conversation.id,
          messages: conversation.messages.map(({ role, content }) => ({ role, content })),
        });

        if (result.taskChanges.length > 0) {
          const nextTasks = [...tasks];
          for (const change of result.taskChanges) {
            const index = nextTasks.findIndex((task) => task.id === change.task.id);
            if (index >= 0) nextTasks[index] = change.task;
            else nextTasks.unshift(change.task);
            setSelectedTask((selected) =>
              selected?.id === change.task.id ? change.task : selected
            );
            addToast({
              title: change.operation === 'created' ? 'Task created' : 'Task updated',
              description: `"${change.task.title}" was saved successfully.`,
              variant: 'success',
            });
          }
          setTasks(nextTasks);
          setProjects((currentProjects) =>
            currentProjects.map((project) => {
              const projectTasks = nextTasks.filter((task) => task.projectId === project.id);
              const completed = projectTasks.filter((task) => task.status === 'completed').length;
              return {
                ...project,
                progress: projectTasks.length
                  ? Math.round((completed / projectTasks.length) * 100)
                  : 0,
              };
            })
          );
        }
        setConversations((prev) =>
          prev.map((item) => item.id === conversation.id
            ? {
                ...item,
                title: item.messages.length === 0
                  ? trimmed.slice(0, 38) + (trimmed.length > 38 ? '...' : '')
                  : item.title,
                projectId,
                updatedAt: getTimeNowLabel(),
                messages: [...item.messages, userMsg, result.message],
              }
            : item
          )
        );
        if (result.historySaved === false) {
          const warning = result.persistenceWarning ?? 'AURA replied, but the conversation was not saved.';
          setConversationHistoryError(warning);
          addToast({ title: 'Chat history not saved', description: warning, variant: 'error' });
        } else if (result.historySaved === true) {
          setConversationHistoryError(null);
        }
        return true;
      } catch (error) {
        addToast({
          title: 'AURA request failed',
          description: error instanceof Error ? error.message : 'Please try again.',
          variant: 'error',
        });
        return false;
      } finally {
        setIsAiThinking(false);
      }
    },
    [activeConversationId, conversations, tasks, githubRepositoryUrl, addToast]
  );

  const sendDashboardMessage = useCallback(
    async (prompt: string): Promise<boolean> => {
      const trimmed = prompt.trim();
      if (!trimmed) return false;

      const userMsg: ChatMessage = {
        id: `dmsg-${Date.now()}-u`,
        role: 'user',
        content: trimmed,
        timestamp: getTimeNowLabel(),
      };

      setIsDashboardThinking(true);
      try {
        const result = await generateAssistantReply({
          prompt: trimmed,
          projectId: 'all',
          repoUrl: githubRepositoryUrl || undefined,
          messages: dashboardMessages.map(({ role, content }) => ({ role, content })),
        });
        if (result.taskChanges.length > 0) {
          const nextTasks = [...tasks];
          for (const change of result.taskChanges) {
            const index = nextTasks.findIndex((task) => task.id === change.task.id);
            if (index >= 0) nextTasks[index] = change.task;
            else nextTasks.unshift(change.task);
            addToast({
              title: change.operation === 'created' ? 'Task created' : 'Task updated',
              description: `"${change.task.title}" was saved successfully.`,
              variant: 'success',
            });
          }
          setTasks(nextTasks);
          setProjects((currentProjects) =>
            currentProjects.map((project) => {
              const projectTasks = nextTasks.filter((task) => task.projectId === project.id);
              const completed = projectTasks.filter((task) => task.status === 'completed').length;
              return {
                ...project,
                progress: projectTasks.length
                  ? Math.round((completed / projectTasks.length) * 100)
                  : 0,
              };
            })
          );
        }
        setDashboardMessages((prev) => [...prev, userMsg, result.message]);
        return true;
      } catch (error) {
        addToast({
          title: 'AURA request failed',
          description: error instanceof Error ? error.message : 'Please try again.',
          variant: 'error',
        });
        return false;
      } finally {
        setIsDashboardThinking(false);
      }
    },
    [dashboardMessages, tasks, githubRepositoryUrl, addToast]
  );

  const connectGitHubRepository = useCallback(async (repoUrl: string) => {
    const normalizedUrl = normalizeGitHubRepositoryUrl(repoUrl);
    setIsGitHubLoading(true);
    try {
      const commits = await fetchGitHubCommits(normalizedUrl);
      rememberGitHubRepository(normalizedUrl);
      setGitHubRepositoryUrl(normalizedUrl);
      setGitHubCommits(commits);
      setHasLoadedGitHubRepository(true);
      return commits;
    } finally {
      setIsGitHubLoading(false);
    }
  }, []);

  const clearDashboardMessages = useCallback(() => {
    setDashboardMessages([]);
  }, []);

  const toggleIntegration = useCallback(
    (id: string) => {
      setIntegrations((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const nextConnected = !item.connected;
          addToast({
            title: nextConnected
              ? `${item.name} connected`
              : `${item.name} disconnected`,
            description: nextConnected
              ? 'Sync triggers are now active for your workspace.'
              : 'Integration paused.',
            variant: nextConnected ? 'success' : 'default',
          });
          return {
            ...item,
            connected: nextConnected,
            lastSync: nextConnected ? 'Just now' : undefined,
          };
        })
      );
    },
    [addToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    addToast({ title: 'All notifications marked as read' });
  }, [addToast]);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((prev) => ({
        profile: { ...prev.profile, ...patch.profile },
        workspace: { ...prev.workspace, ...patch.workspace },
        notifications: { ...prev.notifications, ...patch.notifications },
        appearance: { ...prev.appearance, ...patch.appearance },
      }));
      addToast({
        title: 'Settings saved',
        description: 'Workspace preferences updated.',
        variant: 'success',
      });
    },
    [addToast]
  );

  const generateReport = useCallback(async (): Promise<Report | null> => {
    try {
      const reports = await Promise.all(
        projects.map(async (project) => {
          const response = await apiRequest<{
            data: {
              stats: {
                totalTasks: number;
                completedTasks: number;
                pendingTasks: number;
                inProgressTasks: number;
                overdueTasks: number;
                completionPercentage: number;
              };
            };
          }>(`/projects/${project.id}/report`);
          return response.data.stats;
        })
      );
      const stats = reports.reduce(
        (total, current) => ({
          totalTasks: total.totalTasks + current.totalTasks,
          completedTasks: total.completedTasks + current.completedTasks,
          inProgressTasks: total.inProgressTasks + current.inProgressTasks,
          overdueTasks: total.overdueTasks + current.overdueTasks,
        }),
        { totalTasks: 0, completedTasks: 0, inProgressTasks: 0, overdueTasks: 0 }
      );
      const report = buildOperationsReport(projects, tasks, teamMembers);
      const completionRate = stats.totalTasks
        ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
        : 0;
      const authoritativeReport: Report = {
        ...report,
        metrics: {
          totalProjects: projects.length,
          totalTasks: stats.totalTasks,
          completedTasks: stats.completedTasks,
          completionRate,
          inProgressTasks: stats.inProgressTasks,
          overdueTasks: stats.overdueTasks,
        },
        summary: `Team completion rate stands at ${completionRate}% (${stats.completedTasks} of ${stats.totalTasks} tasks completed) across ${projects.length} active projects. ${stats.inProgressTasks} tasks are in progress and ${stats.overdueTasks} are overdue.`,
      };
      setGeneratedReport(authoritativeReport);
      setIsReportModalOpen(true);
      prependActivity({
        actorName: 'AURA',
        actorType: 'ai',
        action: 'generated',
        targetTitle: 'Operations Report',
        accent: 'lavender',
      });
      addToast({
        title: 'Report generated',
        description: 'Compiled project metrics from the backend.',
        variant: 'success',
      });
      return authoritativeReport;
    } catch (error) {
      addToast({
        title: 'Report generation failed',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'error',
      });
      return null;
    }
  }, [projects, tasks, teamMembers, prependActivity, addToast]);

  const openCreateTaskModal = useCallback((defaults?: Partial<CreateTaskInput>) => {
    setTaskModalDefaults(defaults ?? null);
    setIsCreateTaskOpen(true);
  }, []);

  const closeCreateTaskModal = useCallback(() => {
    setIsCreateTaskOpen(false);
    setTaskModalDefaults(null);
  }, []);

  const openCreateProjectModal = useCallback(() => setIsCreateProjectOpen(true), []);
  const closeCreateProjectModal = useCallback(() => setIsCreateProjectOpen(false), []);
  const openTaskDetail = useCallback((task: Task) => setSelectedTask(task), []);
  const closeTaskDetail = useCallback(() => setSelectedTask(null), []);
  const closeReportModal = useCallback(() => setIsReportModalOpen(false), []);

  return (
    <WorkspaceContext.Provider
      value={{
        projects,
        tasks,
        teamMembers,
        activities,
        conversations,
        activeConversationId,
        dashboardMessages,
        integrations,
        notifications,
        settings,
        toasts,
        searchQuery,
        isAiThinking,
        isDashboardThinking,
        isConversationHistoryLoading,
        conversationHistoryError,
        generatedReport,
        githubRepositoryUrl,
        githubCommits,
        isGitHubLoading,
        hasLoadedGitHubRepository,
        isCreateTaskOpen,
        taskModalDefaults,
        isCreateProjectOpen,
        selectedTask,
        isReportModalOpen,
        isProModalOpen,
        setSearchQuery,
        setActiveConversationId,
        createConversation,
        clearConversation,
        sendAssistantMessage,
        sendDashboardMessage,
        connectGitHubRepository,
        clearDashboardMessages,
        createTask,
        updateTask,
        updateTaskStatus,
        toggleTaskCompletion,
        deleteTask,
        createProject,
        toggleIntegration,
        markNotificationRead,
        markAllNotificationsRead,
        updateSettings,
        generateReport,
        openCreateTaskModal,
        closeCreateTaskModal,
        openCreateProjectModal,
        closeCreateProjectModal,
        openTaskDetail,
        closeTaskDetail,
        closeReportModal,
        setProModalOpen,
        addToast,
        dismissToast,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}
