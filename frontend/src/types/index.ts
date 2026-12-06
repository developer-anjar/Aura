export type TaskStatus = 'todo' | 'in-progress' | 'review' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';
export type ProjectStatus = 'active' | 'at-risk' | 'completed' | 'planning';
export type ProjectAccent = 'orange' | 'lavender';

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  title: string;
  email: string;
  avatarInitials: string;
  accentColor: 'orange' | 'lavender';
  capacityHours: number;
  status: 'online' | 'focus' | 'offline';
}

export interface Project {
  id: string;
  name: string;
  description: string;
  summary: string;
  ownerId: string;
  memberIds: string[];
  progress: number;
  status: ProjectStatus;
  dueDate: string;
  accent: ProjectAccent;
  tags: string[];
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  projectId: string;
  assigneeId: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  dueLabel?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  actorName: string;
  actorType: 'member' | 'ai';
  action: string;
  targetTitle: string;
  projectId?: string;
  timestamp: string;
  relativeTime: string;
  accent: 'orange' | 'lavender';
}

export interface ChatActionItem {
  label: string;
  type: 'navigate' | 'create-task' | 'open-report';
  payload?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  projectId?: string;
  highlights?: { label: string; value: string }[];
  actions?: ChatActionItem[];
}

export interface Conversation {
  id: string;
  title: string;
  projectId: string | 'all';
  updatedAt: string;
  messages: ChatMessage[];
}

export interface ReportSection {
  title: string;
  items: string[];
}

export interface Report {
  id: string;
  title: string;
  generatedAt: string;
  generatedBy: string;
  summary: string;
  metrics: {
    totalProjects: number;
    totalTasks: number;
    completedTasks: number;
    completionRate: number;
    inProgressTasks: number;
    overdueTasks: number;
  };
  sections: ReportSection[];
}

export interface Integration {
  id: string;
  name: string;
  category: 'Communication' | 'Engineering' | 'Database' | 'Productivity';
  description: string;
  connected: boolean;
  lastSync?: string;
  accent: 'orange' | 'lavender';
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  type: 'task' | 'ai' | 'project';
}

export type ThemePreset = 'aura-obsidian' | 'aura-slate' | 'aura-contrast';

export interface AppSettings {
  profile: {
    name: string;
    role: string;
    email: string;
    bio: string;
  };
  workspace: {
    name: string;
    defaultProjectView: 'grid' | 'list';
    defaultTaskView: 'list' | 'kanban';
    aiAutoSuggest: boolean;
  };
  notifications: {
    taskAssignments: boolean;
    dailyAiDigest: boolean;
    overdueAlerts: boolean;
    mentions: boolean;
  };
  appearance: {
    theme: ThemePreset;
    compactDensity: boolean;
    reducedMotion: boolean;
  };
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'warning' | 'error';
}
