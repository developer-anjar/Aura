import { Task, TaskPriority, TaskStatus } from '@/types';

export const TODAY_ISO = '2026-12-06';

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return 'No date';
  if (isoDate === TODAY_ISO) return 'Due Today';
  if (isoDate === '2026-12-07') return 'Due Tomorrow';
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatHeaderDate(): string {
  return new Date(`${TODAY_ISO}T09:41:00`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function isTaskOverdue(task: Task): boolean {
  if (task.status === 'completed') return false;
  return task.dueDate < TODAY_ISO;
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To Do',
  'in-progress': 'In Progress',
  review: 'Review',
  completed: 'Completed',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export function getTimeNowLabel(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}
