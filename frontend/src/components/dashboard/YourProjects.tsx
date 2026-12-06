import { useNavigate } from 'react-router-dom';
import { ArrowRight, FolderKanban, Plus } from 'lucide-react';
import { useWorkspace } from '@/context/WorkspaceContext';
import { cn } from '@/utils/cn';

export function YourProjects() {
  const navigate = useNavigate();
  const { projects, openCreateProjectModal } = useWorkspace();
  const displayed = projects.slice(0, 4);

  return (
    <section>
      <div className="mb-3.5 flex items-center justify-between">
        <h3 className="text-base font-semibold text-aura-text">Your Projects</h3>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openCreateProjectModal}
            className="inline-flex items-center gap-1 text-xs font-medium text-aura-text-secondary transition-colors hover:text-aura-orange"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="inline-flex items-center gap-1 text-xs font-medium text-aura-lavender transition-colors hover:text-aura-text"
          >
            <span>View All</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {displayed.map((project, index) => {
          const isOrange = project.accent === 'orange';
          return (
            <button
              key={project.id}
              type="button"
              onClick={() => navigate(`/projects/${project.id}`)}
              className={cn(
                'group rounded-card border bg-aura-card p-4 text-left transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#17171B]',
                index === 0
                  ? 'border-aura-orange/45 hover:border-aura-orange/70'
                  : 'border-aura-border hover:border-[#3A3A44]'
              )}
            >
              <div className="flex items-start gap-3">
                <div
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border',
                    isOrange
                      ? 'border-aura-orange/30 bg-aura-orange/10 text-aura-orange'
                      : 'border-aura-lavender/30 bg-aura-lavender-bg text-aura-lavender'
                  )}
                >
                  <FolderKanban className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-aura-text group-hover:text-white">
                    {project.name}
                  </div>
                  <div className="truncate text-xs text-aura-text-secondary">
                    {project.description}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-aura-card-secondary">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-300',
                      isOrange ? 'bg-aura-orange' : 'bg-aura-lavender'
                    )}
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
                <span className="text-xs font-semibold tabular-nums text-aura-text-secondary">
                  {project.progress}%
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
