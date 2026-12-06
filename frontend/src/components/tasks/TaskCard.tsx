import React from 'react';
import { Calendar, Check, MoreHorizontal } from 'lucide-react';
import { Task, TaskStatus } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Dropdown } from '@/components/ui/Dropdown';
import { useWorkspace } from '@/context/WorkspaceContext';
import { formatShortDate, isTaskOverdue, STATUS_LABELS } from '@/utils/formatters';
import { cn } from '@/utils/cn';

interface TaskCardProps {
  task: Task;
  variant?: 'list' | 'kanban';
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent<HTMLDivElement>, taskId: string) => void;
}

const ALL_STATUSES: TaskStatus[] = ['todo', 'in-progress', 'review', 'completed'];

export function TaskCard({
  task,
  variant = 'list',
  draggable = false,
  onDragStart,
}: TaskCardProps) {
  const {
    projects,
    teamMembers,
    toggleTaskCompletion,
    updateTaskStatus,
    openTaskDetail,
  } = useWorkspace();

  const project = projects.find((p) => p.id === task.projectId);
  const assignee = teamMembers.find((m) => m.id === task.assigneeId);
  const isCompleted = task.status === 'completed';
  const overdue = isTaskOverdue(task);

  const priorityBadge = (
    <Badge
      variant={
        task.priority === 'high'
          ? 'orange'
          : task.priority === 'medium'
            ? 'lavender'
            : 'default'
      }
      className="capitalize"
    >
      {task.priority}
    </Badge>
  );

  if (variant === 'kanban') {
    return (
      <div
        draggable={draggable}
        onDragStart={(e) => onDragStart?.(e, task.id)}
        className={cn(
          'group rounded-xl border border-aura-border bg-aura-card p-3.5 transition-colors hover:border-[#3A3A44] hover:bg-[#17171B]',
          draggable && 'cursor-grab active:cursor-grabbing'
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {priorityBadge}
            {overdue && <Badge variant="error">Overdue</Badge>}
          </div>

          <Dropdown
            trigger={
              <button
                type="button"
                aria-label="Move task status"
                className="rounded-md p-1 text-aura-text-muted hover:bg-aura-card-secondary hover:text-aura-text"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>
            }
            items={[
              {
                label: 'Open Details',
                onClick: () => openTaskDetail(task),
              },
              ...ALL_STATUSES.filter((s) => s !== task.status).map((s) => ({
                label: `Move to ${STATUS_LABELS[s]}`,
                onClick: () => updateTaskStatus(task.id, s),
              })),
            ]}
          />
        </div>

        <button
          type="button"
          onClick={() => openTaskDetail(task)}
          className="mt-2.5 block w-full text-left"
        >
          <h4
            className={cn(
              'text-sm font-medium text-aura-text group-hover:text-white',
              isCompleted && 'line-through text-aura-text-muted'
            )}
          >
            {task.title}
          </h4>
          <p className="mt-1 line-clamp-2 text-xs text-aura-text-secondary">
            {task.description}
          </p>
        </button>

        <div className="mt-3 flex items-center justify-between border-t border-aura-border pt-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div
              title={assignee?.name}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-aura-border bg-aura-card-secondary text-[10px] font-semibold text-aura-text"
            >
              {assignee?.avatarInitials ?? 'TM'}
            </div>
            <span className="truncate text-[11px] text-aura-text-muted">
              {project?.name}
            </span>
          </div>
          <span
            className={cn(
              'shrink-0 text-[11px]',
              overdue ? 'text-aura-error' : 'text-aura-text-muted'
            )}
          >
            {task.dueLabel ?? formatShortDate(task.dueDate)}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-card border border-aura-border bg-aura-card p-4 transition-colors hover:border-[#3A3A44] hover:bg-[#17171B] sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <button
          type="button"
          onClick={() => toggleTaskCompletion(task.id)}
          aria-label={`Toggle completion for ${task.title}`}
          className={cn(
            'mt-0.5 flex h-4.5 w-4.5 h-[18px] w-[18px] shrink-0 items-center justify-center rounded border transition-colors',
            isCompleted
              ? 'border-aura-orange bg-aura-orange text-[#0B0B0D]'
              : 'border-[#3E3E48] bg-aura-input hover:border-aura-orange'
          )}
        >
          {isCompleted && <Check className="h-3 w-3 stroke-[3]" />}
        </button>

        <button
          type="button"
          onClick={() => openTaskDetail(task)}
          className="min-w-0 flex-1 text-left"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'text-sm font-medium text-aura-text',
                isCompleted && 'line-through text-aura-text-muted'
              )}
            >
              {task.title}
            </span>
            {overdue && <Badge variant="error">Overdue</Badge>}
          </div>
          <p className="mt-0.5 line-clamp-1 text-xs text-aura-text-secondary">
            {task.description}
          </p>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pl-7 sm:shrink-0 sm:pl-0">
        {project && (
          <span className="rounded-md border border-aura-border bg-aura-card-secondary px-2 py-0.5 text-[11px] text-aura-text-secondary">
            {project.name}
          </span>
        )}

        {priorityBadge}

        <select
          value={task.status}
          onChange={(e) => updateTaskStatus(task.id, e.target.value as TaskStatus)}
          aria-label={`Status for ${task.title}`}
          className="h-7 rounded-md border border-aura-border bg-aura-input px-2 text-xs text-aura-text focus:border-aura-orange/60 focus:outline-none"
        >
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5 text-xs text-aura-text-muted">
          <Calendar className="h-3.5 w-3.5" />
          <span className={overdue ? 'text-aura-error' : ''}>
            {task.dueLabel ?? formatShortDate(task.dueDate)}
          </span>
        </div>

        <div
          title={assignee?.name}
          className="flex h-7 w-7 items-center justify-center rounded-full border border-aura-border bg-aura-card-secondary text-[10px] font-semibold text-aura-text"
        >
          {assignee?.avatarInitials ?? 'TM'}
        </div>
      </div>
    </div>
  );
}
