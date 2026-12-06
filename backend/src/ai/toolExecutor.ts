import { z } from 'zod';
import type { User } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '../config/supabase.js';
import { taskFiltersSchema, taskCreateSchema, taskUpdateSchema } from '../schemas/task.schema.js';
import { AppError } from '../utils/errors.js';
import { toolDefinitions } from './toolDefinitions.js';
import { ProjectService } from '../services/project.service.js';
import { TaskService } from '../services/task.service.js';
import { TeamService } from '../services/team.service.js';
import { ReportService } from '../services/report.service.js';
import type { ToolExecutionResult } from '../types/ai.types.js';

const projectIdSchema = z.object({ projectId: z.string().uuid() });
const getTasksSchema = taskFiltersSchema.extend({ projectId: z.string().uuid() });
const createSchema = taskCreateSchema.extend({ description: z.string().trim().max(4000).optional() });
const updateSchema = taskUpdateSchema.extend({ taskId: z.string().uuid() });

export interface ToolExecutorServices {
  projects: ProjectService;
  tasks: TaskService;
  team: TeamService;
  reports: ReportService;
}

const registeredTools = new Set(
  toolDefinitions
    .map((tool) => tool.function?.name)
    .filter((name): name is string => Boolean(name)),
);

export class ToolExecutor {
  constructor(private readonly services: ToolExecutorServices) {}

  async execute(name: string, rawArguments: string, user: User): Promise<ToolExecutionResult> {
    if (!registeredTools.has(name)) {
      return { tool: name, success: false, message: 'This action is not available.' };
    }
    try {
      const args: unknown = JSON.parse(rawArguments);
      switch (name) {
        case 'get_project_tasks': {
          const parsed = getTasksSchema.parse(args);
          const data = await this.services.tasks.listTasks(user, parsed);
          return { tool: name, success: true, data };
        }
        case 'get_team_members': {
          const parsed = projectIdSchema.parse(args);
          const data = await this.services.team.listMembers(user, parsed.projectId);
          return { tool: name, success: true, data };
        }
        case 'create_task': {
          const parsed = createSchema.parse(args);
          const data = await this.services.tasks.createTask(user, parsed);
          return { tool: name, success: true, data };
        }
        case 'update_task': {
          const parsed = updateSchema.parse(args);
          const { taskId, ...patch } = parsed;
          const data = await this.services.tasks.updateTask(user, taskId, patch);
          return { tool: name, success: true, data };
        }
        case 'generate_project_report': {
          const parsed = projectIdSchema.parse(args);
          const data = await this.services.reports.generateProjectReport(user, parsed.projectId);
          return { tool: name, success: true, data };
        }
        default:
          return { tool: name, success: false, message: 'This action is not available.' };
      }
    } catch (error) {
      if (error instanceof z.ZodError || error instanceof SyntaxError) {
        return { tool: name, success: false, message: 'The requested action had invalid or incomplete arguments.' };
      }
      if (error instanceof AppError) {
        return { tool: name, success: false, message: error.message };
      }
      console.error(`Tool ${name} failed:`, error);
      return { tool: name, success: false, message: 'The requested action could not be completed.' };
    }
  }
}

export function createToolExecutor(): ToolExecutor {
  const db = getSupabaseAdmin();
  return new ToolExecutor({
    projects: new ProjectService(db),
    tasks: new TaskService(db),
    team: new TeamService(db),
    reports: new ReportService(db),
  });
}
