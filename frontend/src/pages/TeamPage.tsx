import { Activity as ActivityIcon, CheckCircle2, FileText, Users } from 'lucide-react';
import { MemberCard } from '@/components/team/MemberCard';
import { useWorkspace } from '@/context/WorkspaceContext';
import { cn } from '@/utils/cn';

export function TeamPage() {
  const { teamMembers, tasks, activities, openCreateTaskModal } = useWorkspace();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-aura-text">Team</h1>
        <p className="mt-1 text-sm text-aura-text-secondary">
          Collaborators, assigned task load, and explicit project event updates.
        </p>
      </div>

      {/* Team Members Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {teamMembers.map((member) => (
          <MemberCard
            key={member.id}
            member={member}
            tasks={tasks}
            onAssignTask={(memberId) => openCreateTaskModal({ assigneeId: memberId })}
          />
        ))}
      </div>

      {/* Team Activity Feed (Explicit Project & Task Events Only) */}
      <section className="rounded-card border border-aura-border bg-aura-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ActivityIcon className="h-4 w-4 text-aura-lavender" />
            <h2 className="text-base font-semibold text-aura-text">
              Team Activity
            </h2>
          </div>
          <span className="text-xs text-aura-text-muted">
            Based on explicit task &amp; project events
          </span>
        </div>

        <div className="divide-y divide-aura-border">
          {activities.map((act) => {
            const Icon =
              act.actorType === 'ai'
                ? FileText
                : act.action.includes('marked')
                  ? CheckCircle2
                  : Users;

            return (
              <div
                key={act.id}
                className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border',
                      act.accent === 'orange'
                        ? 'border-aura-orange/35 bg-aura-orange/10 text-aura-orange'
                        : 'border-aura-lavender/35 bg-aura-lavender-bg text-aura-lavender'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <p className="text-sm text-aura-text-secondary">
                    <span className="font-medium text-aura-text">
                      {act.actorName}
                    </span>{' '}
                    {act.action}{' '}
                    <span className="font-medium text-aura-text">
                      &ldquo;{act.targetTitle}&rdquo;
                    </span>
                    {act.action === 'marked' ? ' as completed.' : '.'}
                  </p>
                </div>

                <span className="shrink-0 text-xs text-aura-text-muted">
                  {act.relativeTime}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
