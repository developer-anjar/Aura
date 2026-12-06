import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Clock,
  FolderKanban,
  ListTodo,
} from 'lucide-react';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { AssistantHero } from '@/components/dashboard/AssistantHero';
import { YourProjects } from '@/components/dashboard/YourProjects';
import { RightRail } from '@/components/dashboard/RightRail';
import { useWorkspace } from '@/context/WorkspaceContext';
import { formatHeaderDate } from '@/utils/formatters';

export function DashboardPage() {
  const navigate = useNavigate();
  const { projects, tasks, settings } = useWorkspace();

  const firstName = settings.profile.name.split(' ')[0] || 'Anjar';
  const totalTasks = tasks.length;
  const inProgressCount = tasks.filter((t) => t.status === 'in-progress').length;
  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const completionPct =
    totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Main Content Column (8/12 on XL) */}
      <div className="space-y-6 xl:col-span-8">
        {/* Greeting Section */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-aura-text sm:text-[26px]">
              Good Morning, <span className="text-aura-orange">{firstName}</span>
            </h1>
            <p className="mt-1 text-sm text-aura-text-secondary">
              Here&apos;s your project overview and what AURA recommends for today.
            </p>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-btn border border-aura-border bg-aura-card px-3.5 py-2 text-xs font-medium text-aura-text-secondary">
            <Calendar className="h-3.5 w-3.5 text-aura-lavender" />
            <span>{formatHeaderDate()}</span>
          </div>
        </div>

        {/* Four Compact KPI Cards */}
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <MetricCard
            label="Projects"
            value={projects.length}
            supporting="+1 this week"
            icon={<FolderKanban className="h-4 w-4" />}
            accent="lavender"
            onClick={() => navigate('/projects')}
          />
          <MetricCard
            label="Total Tasks"
            value={totalTasks}
            supporting="+6 this week"
            icon={<ListTodo className="h-4 w-4" />}
            accent="orange"
            onClick={() => navigate('/tasks')}
          />
          <MetricCard
            label="In Progress"
            value={inProgressCount}
            supporting="Active sprint"
            icon={<Clock className="h-4 w-4" />}
            accent="lavender"
            onClick={() => navigate('/tasks')}
          />
          <MetricCard
            label="Completed"
            value={completedCount}
            supporting={`${completionPct}%`}
            icon={<CheckCircle2 className="h-4 w-4" />}
            accent="orange"
            onClick={() => navigate('/reports')}
          />
        </div>

        {/* Central AI Assistant Hero */}
        <AssistantHero />

        {/* Your Projects Section */}
        <YourProjects />
      </div>

      {/* Right Sidebar Column (4/12 on XL) */}
      <div className="xl:col-span-4">
        <RightRail />
      </div>
    </div>
  );
}
