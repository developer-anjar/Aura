import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  CheckCircle2,
  FileBarChart,
  FolderKanban,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { useWorkspace } from '@/context/WorkspaceContext';
import { isTaskOverdue } from '@/utils/formatters';

export function ReportsPage() {
  const { projects, tasks, teamMembers, activities, generateReport, openTaskDetail } =
    useWorkspace();

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const completionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const overdueTasks = tasks.filter((t) => isTaskOverdue(t));
  const avgProgress =
    projects.length > 0
      ? Math.round(
          projects.reduce((sum, p) => sum + p.progress, 0) / projects.length
        )
      : 0;

  const projectChartData = projects.map((p) => {
    const pTasks = tasks.filter((t) => t.projectId === p.id);
    const done = pTasks.filter((t) => t.status === 'completed').length;
    const taskCompletionPct =
      pTasks.length > 0 ? Math.round((done / pTasks.length) * 100) : 0;
    return {
      name: p.name.split(' ')[0],
      progress: p.progress,
      taskRate: taskCompletionPct,
    };
  });

  const workloadChartData = teamMembers.map((m) => {
    const mTasks = tasks.filter((t) => t.assigneeId === m.id);
    return {
      name: m.name.split(' ')[0],
      completed: mTasks.filter((t) => t.status === 'completed').length,
      active: mTasks.filter((t) => t.status !== 'completed').length,
    };
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-aura-text">
            Reports
          </h1>
          <p className="mt-1 text-sm text-aura-text-secondary">
            Live project velocity, completion metrics, and structured AI report
            generation.
          </p>
        </div>

        <Button type="button" variant="primary" onClick={generateReport}>
          <Sparkles className="h-4 w-4" />
          Generate Report
        </Button>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <MetricCard
          label="Completion Rate"
          value={`${completionRate}%`}
          supporting={`${completedTasks}/${totalTasks} tasks`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="orange"
        />
        <MetricCard
          label="Avg Project Progress"
          value={`${avgProgress}%`}
          supporting={`${projects.length} projects`}
          icon={<FolderKanban className="h-4 w-4" />}
          accent="lavender"
        />
        <MetricCard
          label="Overdue Tasks"
          value={overdueTasks.length}
          supporting={overdueTasks.length > 0 ? 'Needs review' : 'On schedule'}
          icon={<AlertCircle className="h-4 w-4" />}
          accent="orange"
        />
        <MetricCard
          label="Logged Events"
          value={activities.length}
          supporting="Workspace stream"
          icon={<FileBarChart className="h-4 w-4" />}
          accent="lavender"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Project Progress Chart */}
        <div className="rounded-card border border-aura-border bg-aura-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-aura-text">
                Project Progress vs Task Completion
              </h2>
              <p className="text-xs text-aura-text-muted">
                Orange: Milestone progress • Lavender: Task completion
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={projectChartData} barGap={6}>
                <CartesianGrid
                  stroke="#29292F"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  stroke="#71717A"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#71717A"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, 100]}
                  unit="%"
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                  contentStyle={{
                    backgroundColor: '#151518',
                    borderColor: '#29292F',
                    borderRadius: '12px',
                    color: '#F5F5F7',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="progress"
                  name="Milestone %"
                  fill="#FF8A24"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="taskRate"
                  name="Tasks Done %"
                  fill="#B99AFF"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Team Workload Chart */}
        <div className="rounded-card border border-aura-border bg-aura-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-aura-text">
                Team Workload Distribution
              </h2>
              <p className="text-xs text-aura-text-muted">
                Orange: Active tasks • Lavender: Completed tasks
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workloadChartData} barGap={6}>
                <CartesianGrid
                  stroke="#29292F"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  stroke="#71717A"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#71717A"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                  contentStyle={{
                    backgroundColor: '#151518',
                    borderColor: '#29292F',
                    borderRadius: '12px',
                    color: '#F5F5F7',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="active"
                  name="Active"
                  fill="#FF8A24"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="completed"
                  name="Completed"
                  fill="#B99AFF"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Overdue Tasks & Recent Activity */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-card border border-aura-border bg-aura-card p-5">
          <h2 className="mb-3 text-sm font-semibold text-aura-text">
            Overdue Tasks ({overdueTasks.length})
          </h2>
          {overdueTasks.length === 0 ? (
            <p className="text-xs text-aura-text-secondary">
              No overdue tasks. All active deliverables are on schedule.
            </p>
          ) : (
            <div className="space-y-2.5">
              {overdueTasks.map((task) => {
                const assignee = teamMembers.find((m) => m.id === task.assigneeId);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => openTaskDetail(task)}
                    className="flex w-full items-center justify-between rounded-xl border border-aura-border bg-aura-card-secondary/60 px-3.5 py-2.5 text-left transition-colors hover:border-aura-orange/50"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-aura-text">
                        {task.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-aura-text-muted">
                        {assignee?.name} • Due {task.dueDate}
                      </div>
                    </div>
                    <Badge variant="error" className="shrink-0">
                      Overdue
                    </Badge>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-card border border-aura-border bg-aura-card p-5">
          <h2 className="mb-3 text-sm font-semibold text-aura-text">
            Recent Activity Log
          </h2>
          <div className="space-y-2.5">
            {activities.slice(0, 5).map((act) => (
              <div
                key={act.id}
                className="flex items-center justify-between rounded-xl border border-aura-border bg-aura-card-secondary/40 px-3.5 py-2.5 text-xs"
              >
                <span className="text-aura-text-secondary">
                  <strong className="font-medium text-aura-text">
                    {act.actorName}
                  </strong>{' '}
                  {act.action} &ldquo;{act.targetTitle}&rdquo;
                </span>
                <span className="ml-2 shrink-0 text-[11px] text-aura-text-muted">
                  {act.relativeTime}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
