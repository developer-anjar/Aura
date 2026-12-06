import { useMemo, useState } from 'react';
import { FolderKanban, LayoutGrid, List, Plus, Search } from 'lucide-react';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useWorkspace } from '@/context/WorkspaceContext';
import { cn } from '@/utils/cn';

export function ProjectsPage() {
  const { projects, tasks, teamMembers, settings, openCreateProjectModal } =
    useWorkspace();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'high-progress'>(
    'all'
  );
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(
    settings.workspace.defaultProjectView
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q);

      const matchesFilter =
        statusFilter === 'all'
          ? true
          : statusFilter === 'high-progress'
            ? p.progress >= 80
            : p.status === 'active';

      return matchesSearch && matchesFilter;
    });
  }, [projects, search, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-aura-text">
            Projects
          </h1>
          <p className="mt-1 text-sm text-aura-text-secondary">
            Track milestones, owners, and task completion across team initiatives.
          </p>
        </div>
        <Button type="button" variant="primary" onClick={openCreateProjectModal}>
          <Plus className="h-4 w-4" />
          New Project
        </Button>
      </div>

      {/* Filters & Controls */}
      <div className="flex flex-col gap-3 rounded-card border border-aura-border bg-aura-card p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-aura-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter projects..."
            className="h-9 w-full rounded-btn border border-aura-border bg-aura-input pl-9 pr-3 text-sm text-aura-text placeholder:text-aura-text-muted focus:border-aura-orange/60 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'active', 'high-progress'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setStatusFilter(filter)}
              className={cn(
                'rounded-btn border px-3 py-1.5 text-xs font-medium transition-colors',
                statusFilter === filter
                  ? 'border-aura-orange/40 bg-aura-orange/15 text-aura-orange'
                  : 'border-aura-border bg-aura-card-secondary text-aura-text-secondary hover:text-aura-text'
              )}
            >
              {filter === 'all'
                ? 'All Projects'
                : filter === 'active'
                  ? 'Active'
                  : 'Near Launch (80%+)'}
            </button>
          ))}

          <div className="ml-1 flex items-center rounded-btn border border-aura-border bg-aura-input p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={cn(
                'rounded-lg p-1.5 transition-colors',
                viewMode === 'grid'
                  ? 'bg-aura-card-secondary text-aura-orange'
                  : 'text-aura-text-muted hover:text-aura-text'
              )}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={cn(
                'rounded-lg p-1.5 transition-colors',
                viewMode === 'list'
                  ? 'bg-aura-card-secondary text-aura-orange'
                  : 'text-aura-text-muted hover:text-aura-text'
              )}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Project Grid or List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="No matching projects"
          description="Try clearing your filter or create a new workspace project."
          action={
            <Button type="button" variant="secondary" onClick={() => setSearch('')}>
              Reset Filter
            </Button>
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              tasks={tasks}
              teamMembers={teamMembers}
              layout="grid"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              tasks={tasks}
              teamMembers={teamMembers}
              layout="list"
            />
          ))}
        </div>
      )}
    </div>
  );
}
