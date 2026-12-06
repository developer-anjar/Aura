import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { Task, TaskStatus } from '@/types';
import { TaskCard } from '@/components/tasks/TaskCard';
import { useWorkspace } from '@/context/WorkspaceContext';
import { cn } from '@/utils/cn';

interface KanbanBoardProps {
  tasks: Task[];
}

const COLUMNS: { id: TaskStatus; title: string; dotClass: string }[] = [
  { id: 'todo', title: 'To Do', dotClass: 'bg-aura-text-muted' },
  { id: 'in-progress', title: 'In Progress', dotClass: 'bg-aura-orange' },
  { id: 'review', title: 'Review', dotClass: 'bg-aura-lavender' },
  { id: 'completed', title: 'Completed', dotClass: 'bg-aura-success' },
];

export function KanbanBoard({ tasks }: KanbanBoardProps) {
  const { updateTaskStatus, openCreateTaskModal } = useWorkspace();
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, status: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    setDragOverColumn(null);
    if (taskId) {
      updateTaskStatus(taskId, status);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {COLUMNS.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.id);
        const isOver = dragOverColumn === col.id;

        return (
          <div
            key={col.id}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverColumn(col.id);
            }}
            onDragLeave={() => setDragOverColumn(null)}
            onDrop={(e) => handleDrop(e, col.id)}
            className={cn(
              'flex min-h-[380px] flex-col rounded-card border bg-aura-sidebar p-3.5 transition-colors',
              isOver ? 'border-aura-orange/70 bg-aura-orange/[0.04]' : 'border-aura-border'
            )}
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className={cn('h-2 w-2 rounded-full', col.dotClass)} />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-aura-text">
                  {col.title}
                </h3>
                <span className="rounded-md bg-aura-card-secondary px-1.5 py-0.5 text-[11px] font-medium text-aura-text-muted">
                  {colTasks.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => openCreateTaskModal({ status: col.id })}
                title={`Add task to ${col.title}`}
                aria-label={`Add task to ${col.title}`}
                className="rounded-md p-1 text-aura-text-muted hover:bg-aura-card-secondary hover:text-aura-text"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex-1 space-y-2.5">
              {colTasks.length === 0 ? (
                <div className="flex h-28 items-center justify-center rounded-xl border border-dashed border-aura-border text-xs text-aura-text-muted">
                  Drop tasks here
                </div>
              ) : (
                colTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    variant="kanban"
                    draggable
                    onDragStart={handleDragStart}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
