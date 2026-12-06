import type { SupabaseClient, User } from '@supabase/supabase-js';
import { isPastDate } from '../utils/date.utils.js';
import { ProjectService } from './project.service.js';
import { TaskService } from './task.service.js';

export class ReportService {
  private readonly projects: ProjectService;
  private readonly tasks: TaskService;

  constructor(private readonly db: SupabaseClient) {
    this.projects = new ProjectService(db);
    this.tasks = new TaskService(db);
  }

  async generateProjectReport(user: User, projectId: string) {
    const project = await this.projects.getProject(user, projectId);
    const tasks = await this.tasks.listTasks(user, { projectId });
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((task) => task.status === 'completed').length;
    const pendingTasks = tasks.filter((task) => task.status === 'todo').length;
    const inProgressTasks = tasks.filter((task) => task.status === 'in_progress').length;
    const overdueTasks = tasks.filter(
      (task) => task.status !== 'completed' && isPastDate(task.due_date),
    ).length;
    return {
      project,
      stats: {
        totalTasks,
        completedTasks,
        pendingTasks,
        inProgressTasks,
        overdueTasks,
        completionPercentage: totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100),
      },
    };
  }
}
