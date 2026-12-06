import { useMemo, useState } from 'react';
import {
  CheckSquare,
  Kanban,
  List,
  Plus,
  Search,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { TaskCard } from '@/components/tasks/TaskCard';
import { KanbanBoard } from '@/components/tasks/KanbanBoard';
import { useWorkspace } from '@/context/WorkspaceContext';
import { TaskPriority, TaskStatus } from '@/types';
import { cn } from '@/utils/cn';

export function TasksPage() {
  const { tasks, teamMembers, settings, openCreateTaskModal } = useWorkspace();

  const [viewMode, setViewMode] = useState<'list' | 'kanban'>(
    settings.workspace.defaultTaskView
  );
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      const matchesSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === 'all' ? true : t.status === statusFilter;
      const matchesPriority =
        priorityFilter === 'all' ? true : t.priority === priorityFilter;
      const matchesAssignee =
        assigneeFilter === 'all' ? true : t.assigneeId === assigneeFilter;
      return matchesSearch && matchesStatus && matchesPriority && matchesAssignee;
    });
  }, [tasks, search, statusFilter, priorityFilter, assigneeFilter]);

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setAssigneeFilter('all');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-aura-text">
            Tasks
          </h1>
          <p className="mt-1 text-sm text-aura-text-secondary">
            Manage deliverables across list and Kanban views. Drag cards or update
            statuses directly.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          onClick={() => openCreateTaskModal()}
        >
          <Plus className="h-4 w-4" />
          Add Task
        </Button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 rounded-card border border-aura-border bg-aura-card p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-aura-text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="h-9 w-full rounded-btn border border-aura-border bg-aura-input pl-9 pr-3 text-sm text-aura-text placeholder:text-aura-text-muted focus:border-aura-orange/60 focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | TaskStatus)}
            aria-label="Filter by status"
            className="h-9 rounded-btn border border-aura-border bg-aura-input px-3 text-xs text-aura-text focus:border-aura-orange/60 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="todo">To Do</option>
            <option value="in-progress">In Progress</option>
            <option value="review">Review</option>
            <option value="completed">Completed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as 'all' | TaskPriority)
            }
            aria-label="Filter by priority"
            className="h-9 rounded-btn border border-aura-border bg-aura-input px-3 text-xs text-aura-text focus:border-aura-orange/60 focus:outline-none"
          >
            <option value="all">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            aria-label="Filter by assignee"
            className="h-9 rounded-btn border border-aura-border bg-aura-input px-3 text-xs text-aura-text focus:border-aura-orange/60 focus:outline-none"
          >
            <option value="all">All Assignees</option>
            {teamMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        {/* View Toggle */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-aura-text-muted">
            {filteredTasks.length} {filteredTasks.length === 1 ? 'task' : 'tasks'}
          </span>
          <div className="flex items-center rounded-btn border border-aura-border bg-aura-input p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
                viewMode === 'list'
                  ? 'bg-aura-card-secondary text-aura-orange'
                  : 'text-aura-text-muted hover:text-aura-text'
              )}
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
                viewMode === 'kanban'
                  ? 'bg-aura-card-secondary text-aura-orange'
                  : 'text-aura-text-muted hover:text-aura-text'
              )}
            >
              <Kanban className="h-3.5 w-3.5" />
              <span>Kanban</span>
            </button>
          </div>
        </div>
      </div>

      {/* View Content */}
      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-5 w-5" />}
          title="No tasks match these filters"
          description="Adjust your search or create a new task to get started."
          action={
            <Button type="button" variant="secondary" onClick={resetFilters}>
              Clear Filters
            </Button>
          }
        />
      ) : viewMode === 'kanban' ? (
        <KanbanBoard tasks={filteredTasks} />
      ) : (
        <div className="space-y-2.5">
          {filteredTasks.map((task) => (
            <TaskCard key={task.id} task={task} variant="list" />
          ))}
        </div>
      )}
    </div>
  );
}
