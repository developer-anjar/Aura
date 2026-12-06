import { useNavigate } from 'react-router-dom';
import {
  Activity as ActivityIcon,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  FileText,
  Sparkles,
  Users,
} from 'lucide-react';
import { useWorkspace } from '@/context/WorkspaceContext';
import { Badge } from '@/components/ui/Badge';
import { formatShortDate } from '@/utils/formatters';
import { cn } from '@/utils/cn';

export function RightRail() {
  const navigate = useNavigate();
  const { tasks, activities, toggleTaskCompletion, openTaskDetail } =
    useWorkspace();

  // Prioritize the 3 featured Anjar tasks, falling back cleanly if deleted
  const featuredIds = ['task-1', 'task-2', 'task-3'];
  const featuredTasks = featuredIds
    .map((id) => tasks.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const myTasks =
    featuredTasks.length >= 3
      ? featuredTasks
      : tasks.filter((t) => t.assigneeId === 'member-anjar').slice(0, 3);

  const recentActivities = activities.slice(0, 3);

  return (
    <aside className="space-y-5">
      {/* My Tasks Card */}
      <div className="rounded-card border border-aura-border bg-aura-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-aura-lavender" />
            <h3 className="text-sm font-semibold text-aura-text">My Tasks</h3>
          </div>
          <button
            type="button"
            onClick={() => navigate('/tasks')}
            className="inline-flex items-center gap-1 text-xs font-medium text-aura-lavender hover:text-aura-text"
          >
            <span>View All</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="space-y-2.5">
          {myTasks.map((task) => {
            const isCompleted = task.status === 'completed';
            return (
              <div
                key={task.id}
                className="group flex items-start gap-3 rounded-xl border border-aura-border bg-aura-card-secondary/50 p-3 transition-colors hover:border-[#3A3A44] hover:bg-aura-card-secondary"
              >
                <button
                  type="button"
                  onClick={() => toggleTaskCompletion(task.id)}
                  aria-label={`Mark "${task.title}" as ${isCompleted ? 'incomplete' : 'completed'}`}
                  className={cn(
                    'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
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
                  <div
                    className={cn(
                      'truncate text-xs font-medium text-aura-text',
                      isCompleted && 'line-through text-aura-text-muted'
                    )}
                  >
                    {task.title}
                  </div>
                  <div className="mt-1 text-[11px] text-aura-text-muted">
                    {task.dueLabel ?? formatShortDate(task.dueDate)}
                  </div>
                </button>

                <Badge
                  variant={
                    task.priority === 'high'
                      ? 'orange'
                      : task.priority === 'medium'
                        ? 'lavender'
                        : 'default'
                  }
                  className="shrink-0 capitalize"
                >
                  {task.priority}
                </Badge>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Activity Card */}
      <div className="rounded-card border border-aura-border bg-aura-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ActivityIcon className="h-4 w-4 text-aura-lavender" />
            <h3 className="text-sm font-semibold text-aura-text">
              Recent Activity
            </h3>
          </div>
          <button
            type="button"
            onClick={() => navigate('/team')}
            className="inline-flex items-center gap-1 text-xs font-medium text-aura-lavender hover:text-aura-text"
          >
            <span>View All</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="relative space-y-4 pl-1">
          <span
            aria-hidden="true"
            className="absolute left-[15px] top-3 bottom-3 w-px bg-aura-border"
          />
          {recentActivities.map((act) => {
            const Icon =
              act.actorType === 'ai'
                ? FileText
                : act.action.includes('marked')
                  ? CheckCircle2
                  : act.action.includes('assigned')
                    ? Users
                    : Sparkles;

            const isOrange = act.accent === 'orange';

            return (
              <div key={act.id} className="relative flex items-start gap-3">
                <div
                  className={cn(
                    'relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border',
                    isOrange
                      ? 'border-aura-orange/35 bg-aura-orange/15 text-aura-orange'
                      : 'border-aura-lavender/35 bg-aura-lavender-bg text-aura-lavender'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                </div>

                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="text-xs leading-relaxed text-aura-text-secondary">
                    {act.actorType === 'ai' ? (
                      <>
                        A daily report was generated by{' '}
                        <span className="font-medium text-aura-lavender">
                          {act.actorName}
                        </span>
                        .
                      </>
                    ) : (
                      <>
                        <span className="font-medium text-aura-text">
                          {act.actorName}
                        </span>{' '}
                        {act.action}{' '}
                        <span className="font-medium text-aura-text">
                          &ldquo;{act.targetTitle}&rdquo;
                        </span>
                        {act.action === 'marked' ? ' as completed.' : '.'}
                      </>
                    )}
                  </p>
                  <span className="mt-0.5 block text-[11px] text-aura-text-muted">
                    {act.relativeTime}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
