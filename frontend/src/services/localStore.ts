import {
  DEFAULT_SETTINGS,
  INITIAL_ACTIVITIES,
  INITIAL_CONVERSATIONS,
  INITIAL_INTEGRATIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROJECTS,
  INITIAL_TASKS,
  INITIAL_TEAM_MEMBERS,
} from '@/data/mockData';
import type {
  Activity, AppSettings, Conversation, Integration, NotificationItem,
  Project, Task, TeamMember,
} from '@/types';

const KEY = 'aura.localDemo.v1';

export interface LocalWorkspace {
  projects: Project[];
  tasks: Task[];
  teamMembers: TeamMember[];
  activities: Activity[];
  conversations: Conversation[];
  integrations: Integration[];
  notifications: NotificationItem[];
  settings: AppSettings;
}

function freshWorkspace(): LocalWorkspace {
  return {
    projects: structuredClone(INITIAL_PROJECTS),
    tasks: structuredClone(INITIAL_TASKS),
    teamMembers: structuredClone(INITIAL_TEAM_MEMBERS),
    activities: structuredClone(INITIAL_ACTIVITIES),
    conversations: structuredClone(INITIAL_CONVERSATIONS),
    integrations: structuredClone(INITIAL_INTEGRATIONS),
    notifications: structuredClone(INITIAL_NOTIFICATIONS),
    settings: structuredClone(DEFAULT_SETTINGS),
  };
}

export function loadLocalWorkspace(): LocalWorkspace {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      const initial = freshWorkspace();
      saveLocalWorkspace(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<LocalWorkspace>;
    const defaults = freshWorkspace();
    return {
      ...defaults,
      ...parsed,
      projects: Array.isArray(parsed.projects) ? parsed.projects : defaults.projects,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : defaults.tasks,
      teamMembers: Array.isArray(parsed.teamMembers) ? parsed.teamMembers : defaults.teamMembers,
      activities: Array.isArray(parsed.activities) ? parsed.activities : defaults.activities,
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : defaults.conversations,
      integrations: Array.isArray(parsed.integrations) ? parsed.integrations : defaults.integrations,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : defaults.notifications,
      settings: parsed.settings ?? defaults.settings,
    };
  } catch {
    const initial = freshWorkspace();
    saveLocalWorkspace(initial);
    return initial;
  }
}

export function saveLocalWorkspace(workspace: LocalWorkspace): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(workspace));
  } catch (error) {
    console.warn('AURA demo data could not be saved to localStorage:', error);
  }
}

export function resetLocalWorkspace(): LocalWorkspace {
  const fresh = freshWorkspace();
  saveLocalWorkspace(fresh);
  return fresh;
}
