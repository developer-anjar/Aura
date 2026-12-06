import { Project, Report, Task, TeamMember } from '@/types';
import { isTaskOverdue } from '@/utils/formatters';

export function buildOperationsReport(
  projects: Project[],
  tasks: Task[],
  teamMembers: TeamMember[]
): Report {
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'in-progress').length;
  const overdueTasksList = tasks.filter((t) => isTaskOverdue(t));
  const completionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const projectLines = projects.map((project) => {
    const projectTasks = tasks.filter((t) => t.projectId === project.id);
    const done = projectTasks.filter((t) => t.status === 'completed').length;
    return `${project.name} (${project.description}): ${project.progress}% overall progress — ${done}/${projectTasks.length} tasks completed${project.dueDate ? `, due ${project.dueDate}` : ''}.`;
  });

  const workloadLines = teamMembers.map((member) => {
    const assigned = tasks.filter((t) => t.assigneeId === member.id);
    const active = assigned.filter((t) => t.status !== 'completed').length;
    const done = assigned.filter((t) => t.status === 'completed').length;
    return `${member.name} (${member.role}): ${active} active, ${done} completed (${assigned.length} total).`;
  });

  const attentionLines =
    overdueTasksList.length > 0
      ? overdueTasksList.map((task) => {
          const assignee = teamMembers.find((m) => m.id === task.assigneeId);
          return `${task.title} — Priority: ${task.priority.toUpperCase()}, Assignee: ${assignee?.name ?? 'Unassigned'}, Due: ${task.dueDate}.`;
        })
      : ['No overdue tasks detected across active projects.'];

  return {
    id: `rep-${Date.now()}`,
    title: 'AURA Operations & Delivery Report',
    generatedAt: new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }),
    generatedBy: 'AURA AI Operations Agent',
    summary: `Team completion rate stands at ${completionRate}% (${completedTasks} of ${totalTasks} tasks completed) across ${projects.length} active projects. ${inProgressTasks} tasks are currently in progress and ${overdueTasksList.length} require immediate deadline attention.`,
    metrics: {
      totalProjects: projects.length,
      totalTasks,
      completedTasks,
      completionRate,
      inProgressTasks,
      overdueTasks: overdueTasksList.length,
    },
    sections: [
      {
        title: 'Project Progress Breakdown',
        items: projectLines,
      },
      {
        title: 'Team Workload Distribution',
        items: workloadLines,
      },
      {
        title: 'Risk & Overdue Items',
        items: attentionLines,
      },
    ],
  };
}

export function reportToMarkdown(report: Report): string {
  const lines = [
    `# ${report.title}`,
    `Generated: ${report.generatedAt} by ${report.generatedBy}`,
    '',
    '## Executive Summary',
    report.summary,
    '',
    `- Projects: ${report.metrics.totalProjects}`,
    `- Total Tasks: ${report.metrics.totalTasks}`,
    `- Completed: ${report.metrics.completedTasks} (${report.metrics.completionRate}%)`,
    `- In Progress: ${report.metrics.inProgressTasks}`,
    `- Overdue: ${report.metrics.overdueTasks}`,
    '',
  ];

  for (const section of report.sections) {
    lines.push(`## ${section.title}`);
    for (const item of section.items) {
      lines.push(`- ${item}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
