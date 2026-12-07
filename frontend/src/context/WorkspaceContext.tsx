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
import { generateAssistantReply } from '@/services/assistantService';
import { buildOperationsReport } from '@/services/reportService';
import { loadLocalWorkspace, saveLocalWorkspace } from '@/services/localStore';
import {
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

function recalculateProjectProgress(projects: Project[], tasks: Task[]): Project[] {
  return projects.map((project) => {
    const scoped = tasks.filter((task) => task.projectId === project.id);
    const completed = scoped.filter((task) => task.status === 'completed').length;
    return { ...project, progress: scoped.length ? Math.round((completed / scoped.length) * 100) : 0 };
  });
}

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
  const [initialWorkspace] = useState(() => loadLocalWorkspace());
  const [projects, setProjects] = useState<Project[]>(initialWorkspace.projects);
  const [tasks, setTasks] = useState<Task[]>(initialWorkspace.tasks);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(initialWorkspace.teamMembers);
  const [activities, setActivities] = useState<Activity[]>(initialWorkspace.activities);
  const [conversations, setConversations] = useState<Conversation[]>(initialWorkspace.conversations);
  const [activeConversationId, setActiveConversationId] = useState<string>(initialWorkspace.conversations[0]?.id ?? '');
  const [dashboardMessages, setDashboardMessages] = useState<ChatMessage[]>([]);
  const [integrations, setIntegrations] = useState<Integration[]>(initialWorkspace.integrations);
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialWorkspace.notifications);
  const [settings, setSettings] = useState<AppSettings>(initialWorkspace.settings);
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
    setSettings((current) => ({
      ...current,
      profile: {
        ...current.profile,
        name: String(user?.user_metadata.name ?? user?.email?.split('@')[0] ?? current.profile.name),
        email: user?.email ?? current.profile.email,
      },
    }));
    setIsConversationHistoryLoading(false);
  }, [user]);

  useEffect(() => {
    saveLocalWorkspace({
      projects, tasks, teamMembers, activities, conversations,
      integrations, notifications, settings,
    });
  }, [projects, tasks, teamMembers, activities, conversations, integrations, notifications, settings]);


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
      const now = new Date().toISOString().slice(0, 10);
      const newTask: Task = {
        id: `task-local-${Date.now()}`,
        title: input.title.trim(),
        description: input.description.trim(),
        projectId: input.projectId,
        assigneeId: input.assigneeId,
        priority: input.priority,
        status: input.status,
        dueDate: input.dueDate,
        tags: input.tags ?? [],
        createdAt: now,
        updatedAt: now,
      };
      const nextTasks = [newTask, ...tasks];
      setTasks(nextTasks);
      setProjects((current) => recalculateProjectProgress(current, nextTasks));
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
        description: `"${newTask.title}" added${assignee ? ` and assigned to ${assignee.name}` : ''}. Local demo data saved.`,
        variant: 'success',
      });
      return newTask;
    },
    [tasks, teamMembers, settings.profile.name, prependActivity, addToast]
  );

  const updateTask = useCallback(
    async (id: string, patch: Partial<Task>): Promise<boolean> => {
      const target = tasks.find((task) => task.id === id);
      if (!target) return false;
      const updatedTask = { ...target, ...patch, updatedAt: new Date().toISOString().slice(0, 10) };
      const nextTasks = tasks.map((task) => task.id === id ? updatedTask : task);
      setTasks(nextTasks);
      setProjects((current) => recalculateProjectProgress(current, nextTasks));
      setSelectedTask((current) => current?.id === id ? updatedTask : current);
      addToast({
        title: 'Task updated',
        description: `"${updatedTask.title}" changes saved locally.`,
        variant: 'success',
      });
      return true;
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
      const target = tasks.find((task) => task.id === id);
      const nextTasks = tasks.filter((task) => task.id !== id);
      setTasks(nextTasks);
      setProjects((current) => recalculateProjectProgress(current, nextTasks));
      setSelectedTask((current) => current?.id === id ? null : current);
      if (target) addToast({
        title: 'Task removed',
        description: `"${target.title}" was deleted from local demo data.`,
        variant: 'success',
      });
      return Boolean(target);
    },
    [tasks, addToast]
  );

  const createProject = useCallback(
    async (input: CreateProjectInput): Promise<Project | null> => {
      const ownerId = teamMembers[0]?.id ?? 'member-anjar';
      const newProject: Project = {
        id: `project-local-${Date.now()}`,
        name: input.name.trim(),
        description: input.description.trim(),
        summary: input.summary.trim(),
        ownerId,
        memberIds: [ownerId],
        progress: 0,
        status: 'active',
        dueDate: '',
        accent: input.accent,
        tags: input.tags ?? [],
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setProjects((current) => [newProject, ...current]);
      prependActivity({
        actorName: settings.profile.name.split(' ')[0],
        actorType: 'member',
        action: 'created project',
        targetTitle: newProject.name,
        projectId: newProject.id,
        accent: newProject.accent,
      });
      addToast({ title: 'Project created', description: `"${newProject.name}" is now in your local workspace.`, variant: 'success' });
      return newProject;
    },
    [teamMembers, settings.profile.name, prependActivity, addToast]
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
      setConversations((prev) => prev.map((conversation) =>
        conversation.id === id
          ? { ...conversation, title: 'New Conversation', updatedAt: getTimeNowLabel(), messages: [] }
          : conversation
      ));
      addToast({ title: 'Conversation cleared', description: 'Local chat history was cleared.' });
      return true;
    },
    [addToast]
  );

  const sendAssistantMessage = useCallback(
    async (prompt: string, projectId: string | 'all'): Promise<boolean> => {
      const trimmed = prompt.trim();
      if (!trimmed) return false;
      const currentConversation = conversations.find((conversation) => conversation.id === activeConversationId);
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
        const result = await generateAssistantReply(
          { prompt: trimmed, projectId, conversationId: conversation.id,
            messages: conversation.messages.map(({ role, content }) => ({ role, content })) },
          { projects, tasks, teamMembers },
        );
        if (result.taskChanges.length) {
          let nextTasks = [...tasks];
          for (const change of result.taskChanges) {
            nextTasks = change.operation === 'created'
              ? [change.task, ...nextTasks]
              : nextTasks.map((task) => task.id === change.task.id ? change.task : task);
            addToast({
              title: change.operation === 'created' ? 'Task created' : 'Task updated',
              description: `"${change.task.title}" saved in local demo data.`,
              variant: 'success',
            });
          }
          setTasks(nextTasks);
          setProjects((current) => recalculateProjectProgress(current, nextTasks));
          setSelectedTask((current) => {
            const changed = result.taskChanges.find((change) => change.task.id === current?.id);
            return changed ? changed.task : current;
          });
        }
        setConversations((prev) => {
          const exists = prev.some((item) => item.id === conversation.id);
          const updated = prev.map((item) => item.id === conversation.id ? {
            ...item,
            title: item.messages.length === 0 ? trimmed.slice(0, 38) + (trimmed.length > 38 ? '...' : '') : item.title,
            projectId,
            updatedAt: getTimeNowLabel(),
            messages: [...item.messages, userMsg, result.message],
          } : item);
          return exists ? updated : [{ ...conversation, title: trimmed.slice(0, 38), projectId, updatedAt: getTimeNowLabel(), messages: [userMsg, result.message] }, ...updated];
        });
        setConversationHistoryError(null);
        return true;
      } catch (error) {
        addToast({ title: 'AURA request failed', description: error instanceof Error ? error.message : 'Please try again.', variant: 'error' });
        return false;
      } finally {
        setIsAiThinking(false);
      }
    },
    [activeConversationId, conversations, projects, tasks, teamMembers, addToast]
  );

  const sendDashboardMessage = useCallback(
    async (prompt: string): Promise<boolean> => {
      const trimmed = prompt.trim();
      if (!trimmed) return false;
      const userMsg: ChatMessage = { id: `dmsg-${Date.now()}-u`, role: 'user', content: trimmed, timestamp: getTimeNowLabel() };
      setIsDashboardThinking(true);
      try {
        const result = await generateAssistantReply(
          { prompt: trimmed, projectId: 'all', messages: dashboardMessages.map(({ role, content }) => ({ role, content })) },
          { projects, tasks, teamMembers },
        );
        if (result.taskChanges.length) {
          let nextTasks = [...tasks];
          for (const change of result.taskChanges) {
            nextTasks = change.operation === 'created'
              ? [change.task, ...nextTasks]
              : nextTasks.map((task) => task.id === change.task.id ? change.task : task);
          }
          setTasks(nextTasks);
          setProjects((current) => recalculateProjectProgress(current, nextTasks));
        }
        setDashboardMessages((prev) => [...prev, userMsg, result.message]);
        return true;
      } catch (error) {
        addToast({ title: 'AURA request failed', description: error instanceof Error ? error.message : 'Please try again.', variant: 'error' });
        return false;
      } finally {
        setIsDashboardThinking(false);
      }
    },
    [dashboardMessages, projects, tasks, teamMembers, addToast]
  );

  const connectGitHubRepository = useCallback(async (repoUrl: string) => {
    const normalizedUrl = normalizeGitHubRepositoryUrl(repoUrl);
    setIsGitHubLoading(true);
    try {
      rememberGitHubRepository(normalizedUrl);
      setGitHubRepositoryUrl(normalizedUrl);
      const sampleCommits: GitHubCommit[] = [
        { author: 'Anjar Alam', message: 'Build local demo workspace and mock project data', date: '2026-12-07T08:45:00.000Z', url: normalizedUrl },
        { author: 'Atharv Bhoyar', message: 'Polish AURA dashboard and responsive task views', date: '2026-12-06T15:20:00.000Z', url: normalizedUrl },
        { author: 'Srushti Ghule', message: 'Add project activity and reporting workflow samples', date: '2026-12-06T11:10:00.000Z', url: normalizedUrl },
      ];
      setGithubCommits(sampleCommits);
      setHasLoadedGitHubRepository(true);
      addToast({
        title: 'Repository selected',
        description: 'Repository selected. The activity below is sample data for this frontend demo.',
        variant: 'default',
      });
      return [];
    } finally {
      setIsGitHubLoading(false);
    }
  }, [addToast]);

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
    const report = buildOperationsReport(projects, tasks, teamMembers);
    setGeneratedReport(report);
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
      description: 'Compiled project metrics from local demo data.',
      variant: 'success',
    });
    return report;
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
