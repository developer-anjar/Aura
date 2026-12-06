import { useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle2, FolderKanban } from 'lucide-react';
import { Project, Task, TeamMember } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';

interface ProjectCardProps {
  project: Project;
  tasks: Task[];
  teamMembers: TeamMember[];
  layout?: 'grid' | 'list';
}

export function ProjectCard({
  project,
  tasks,
  teamMembers,
  layout = 'grid',
}: ProjectCardProps) {
  const navigate = useNavigate();
  const projectTasks = tasks.filter((t) => t.projectId === project.id);
  const completedCount = projectTasks.filter((t) => t.status === 'completed').length;
  const owner = teamMembers.find((m) => m.id === project.ownerId);
  const members = teamMembers.filter((m) => project.memberIds.includes(m.id));
  const isOrange = project.accent === 'orange';

  if (layout === 'list') {
    return (
      <div
        onClick={() => navigate(`/projects/${project.id}`)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') navigate(`/projects/${project.id}`);
        }}
        className="flex flex-col gap-4 rounded-card border border-aura-border bg-aura-card p-4 transition-colors hover:border-[#3A3A44] hover:bg-[#17171B] sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
              isOrange
                ? 'border-aura-orange/30 bg-aura-orange/10 text-aura-orange'
                : 'border-aura-lavender/30 bg-aura-lavender-bg text-aura-lavender'
            )}
          >
            <FolderKanban className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-sm font-semibold text-aura-text">
                {project.name}
              </h3>
              <Badge variant={isOrange ? 'orange' : 'lavender'}>
                {project.description}
              </Badge>
            </div>
            <p className="mt-0.5 truncate text-xs text-aura-text-secondary">
              Owner: {owner?.name ?? 'Team'} • {completedCount}/{projectTasks.length} tasks completed
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 sm:shrink-0">
          <div className="flex -space-x-2">
            {members.map((m) => (
              <div
                key={m.id}
                title={m.name}
                className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-aura-card bg-aura-card-secondary text-[10px] font-semibold text-aura-text"
              >
                {m.avatarInitials}
              </div>
            ))}
          </div>

          <div className="w-36">
            <div className="mb-1 flex justify-between text-[11px] text-aura-text-secondary">
              <span>Progress</span>
              <span className="font-semibold text-aura-text">{project.progress}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-aura-card-secondary">
              <div
                className={cn(
                  'h-full rounded-full',
                  isOrange ? 'bg-aura-orange' : 'bg-aura-lavender'
                )}
                style={{ width: `${project.progress}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-aura-text-muted">
            <Calendar className="h-3.5 w-3.5" />
            <span>{project.dueDate || 'No target date'}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => navigate(`/projects/${project.id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') navigate(`/projects/${project.id}`);
      }}
      className={cn(
        'group flex flex-col justify-between rounded-card border border-aura-border bg-aura-card p-5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#3A3A44] hover:bg-[#17171B]'
      )}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-xl border',
              isOrange
                ? 'border-aura-orange/30 bg-aura-orange/10 text-aura-orange'
                : 'border-aura-lavender/30 bg-aura-lavender-bg text-aura-lavender'
            )}
          >
            <FolderKanban className="h-4 w-4" />
          </div>
          <Badge variant={isOrange ? 'orange' : 'lavender'}>
            {project.description}
          </Badge>
        </div>

        <h3 className="mt-4 text-base font-semibold text-aura-text group-hover:text-white">
          {project.name}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-aura-text-secondary">
          {project.summary}
        </p>
      </div>

      <div className="mt-5 space-y-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-aura-text-secondary">
              <CheckCircle2 className="h-3.5 w-3.5 text-aura-text-muted" />
              {completedCount}/{projectTasks.length} tasks done
            </span>
            <span className="font-semibold text-aura-text">{project.progress}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-aura-card-secondary">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-300',
                isOrange ? 'bg-aura-orange' : 'bg-aura-lavender'
              )}
              style={{ width: `${project.progress}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-aura-border pt-3.5">
          <div className="flex items-center gap-2">
            <div className="flex -space-x-2">
              {members.map((m) => (
                <div
                  key={m.id}
                  title={m.name}
                  className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-aura-card bg-aura-card-secondary text-[10px] font-semibold text-aura-text"
                >
                  {m.avatarInitials}
                </div>
              ))}
            </div>
            <span className="text-[11px] text-aura-text-muted">
              {owner?.name.split(' ')[0]}
            </span>
          </div>

          <div className="flex items-center gap-1 text-[11px] text-aura-text-muted">
            <Calendar className="h-3.5 w-3.5" />
            <span>{project.dueDate || 'No target date'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
