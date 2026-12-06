import { CheckCircle2, Layers } from 'lucide-react';
import { Task, TeamMember } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';

interface MemberCardProps {
  member: TeamMember;
  tasks: Task[];
  onAssignTask: (memberId: string) => void;
}

export function MemberCard({ member, tasks, onAssignTask }: MemberCardProps) {
  const assigned = tasks.filter((t) => t.assigneeId === member.id);
  const completed = assigned.filter((t) => t.status === 'completed').length;
  const active = assigned.length - completed;
  // Reasonable visual workload score against a 6-active-task capacity benchmark
  const workloadPct = Math.min(100, Math.round((active / 5) * 100));
  const isOrange = member.accentColor === 'orange';

  return (
    <div className="flex flex-col justify-between rounded-card border border-aura-border bg-aura-card p-5 transition-colors hover:border-[#3A3A44]">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'flex h-11 w-11 items-center justify-center rounded-full border text-sm font-semibold text-aura-text',
                isOrange
                  ? 'border-aura-orange/40 bg-aura-orange/15'
                  : 'border-aura-lavender/40 bg-aura-lavender-bg'
              )}
            >
              {member.avatarInitials}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-aura-text">{member.name}</h3>
              <p className="text-xs text-aura-text-secondary">{member.role}</p>
            </div>
          </div>

          <Badge
            variant={
              member.status === 'focus'
                ? 'lavender'
                : member.status === 'online'
                  ? 'success'
                  : 'default'
            }
          >
            {member.status === 'focus'
              ? 'In Focus'
              : member.status === 'online'
                ? 'Online'
                : 'Presence unavailable'}
          </Badge>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-aura-border bg-aura-card-secondary/60 p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-aura-text-muted">
              <Layers className="h-3.5 w-3.5 text-aura-orange" />
              <span>Assigned</span>
            </div>
            <div className="mt-1 text-lg font-semibold text-aura-text">
              {assigned.length}
            </div>
          </div>
          <div className="rounded-xl border border-aura-border bg-aura-card-secondary/60 p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-aura-text-muted">
              <CheckCircle2 className="h-3.5 w-3.5 text-aura-success" />
              <span>Completed</span>
            </div>
            <div className="mt-1 text-lg font-semibold text-aura-text">
              {completed}
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-aura-text-secondary">Current Workload</span>
            <span className="font-medium text-aura-text">
              {active} active ({workloadPct}%)
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-aura-card-secondary">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-300',
                workloadPct > 80
                  ? 'bg-aura-orange'
                  : isOrange
                    ? 'bg-aura-orange'
                    : 'bg-aura-lavender'
              )}
              style={{ width: `${workloadPct}%` }}
            />
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onAssignTask(member.id)}
        className="mt-5 w-full rounded-btn border border-aura-border bg-aura-card-secondary py-2 text-xs font-medium text-aura-text-secondary transition-colors hover:border-aura-orange/50 hover:text-aura-text"
      >
        Assign Task to {member.name.split(' ')[0]}
      </button>
    </div>
  );
}
