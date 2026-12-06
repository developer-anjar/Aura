import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FolderKanban,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { TaskCard } from '@/components/tasks/TaskCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { useWorkspace } from '@/context/WorkspaceContext';
import { cn } from '@/utils/cn';

export function ProjectDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    projects,
    tasks,
    teamMembers,
    openCreateTaskModal,
    sendAssistantMessage,
  } = useWorkspace();

  const project = projects.find((p) => p.id === id);

  if (!project) {
    return (
      <EmptyState
        icon={<FolderKanban className="h-5 w-5" />}
        title="Project not found"
        description="The requested project could not be located in this workspace."
        action={
          <Button type="button" variant="primary" onClick={() => navigate('/projects')}>
            Back to Projects
          </Button>
        }
      />
    );
  }

  const projectTasks = tasks.filter((t) => t.projectId === project.id);
  const completedCount = projectTasks.filter((t) => t.status === 'completed').length;
  const owner = teamMembers.find((m) => m.id === project.ownerId);
  const members = teamMembers.filter((m) => project.memberIds.includes(m.id));
  const isOrange = project.accent === 'orange';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/projects')}
          className="inline-flex items-center gap-2 text-xs font-medium text-aura-text-secondary hover:text-aura-text"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Projects</span>
        </button>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="lavender"
            size="sm"
            onClick={() => {
              navigate('/assistant');
              void sendAssistantMessage(
                `Summarize my project status for ${project.name}.`,
                project.id
              );
            }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Ask AURA
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => openCreateTaskModal({ projectId: project.id })}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Task
          </Button>
        </div>
      </div>

      {/* Overview Header Card */}
      <div className="rounded-card border border-aura-border bg-aura-card p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant={isOrange ? 'orange' : 'lavender'}>
                {project.description}
              </Badge>
              <Badge variant="default">{project.dueDate ? `Due ${project.dueDate}` : 'No target date'}</Badge>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-aura-text">
              {project.name}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-aura-text-secondary">
              {project.summary}
            </p>
          </div>

          <div className="w-full rounded-xl border border-aura-border bg-aura-card-secondary/60 p-4 lg:w-72">
            <div className="flex items-center justify-between text-xs">
              <span className="text-aura-text-secondary">Overall Progress</span>
              <span className="font-semibold text-aura-text">{project.progress}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-aura-input">
              <div
                className={cn(
                  'h-full rounded-full',
                  isOrange ? 'bg-aura-orange' : 'bg-aura-lavender'
                )}
                style={{ width: `${project.progress}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="flex items-center gap-1.5 text-aura-text-secondary">
                <CheckCircle2 className="h-3.5 w-3.5 text-aura-success" />
                <span>
                  {completedCount}/{projectTasks.length} Done
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-aura-text-secondary">
                <Calendar className="h-3.5 w-3.5 text-aura-orange" />
                <span>{project.dueDate || 'No target date'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Team Strip */}
        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-aura-border pt-4">
          <div className="flex items-center gap-2 text-xs text-aura-text-secondary">
            <Users className="h-3.5 w-3.5 text-aura-lavender" />
            <span>Owner:</span>
            <span className="font-medium text-aura-text">{owner?.name}</span>
          </div>
          <div className="h-3 w-px bg-aura-border" />
          <div className="flex flex-wrap items-center gap-2">
            {members.map((m) => (
              <span
                key={m.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-aura-border bg-aura-card-secondary px-2.5 py-1 text-xs text-aura-text-secondary"
              >
                <span className="font-semibold text-aura-text">
                  {m.avatarInitials}
                </span>
                <span>{m.name}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Project Tasks */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-aura-text">
            Project Tasks ({projectTasks.length})
          </h2>
        </div>

        {projectTasks.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="h-5 w-5" />}
            title="No tasks in this project yet"
            description="Create the first deliverable to start tracking progress."
            action={
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => openCreateTaskModal({ projectId: project.id })}
              >
                Add Task
              </Button>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {projectTasks.map((task) => (
              <TaskCard key={task.id} task={task} variant="list" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
