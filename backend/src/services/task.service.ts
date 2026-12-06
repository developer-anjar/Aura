import type { SupabaseClient, User } from '@supabase/supabase-js';
import { taskCreateSchema, taskUpdateSchema, taskFiltersSchema } from '../schemas/task.schema.js';
import type { TaskRecord } from '../types/task.types.js';
import { ProjectService } from './project.service.js';
import { AppError, databaseError } from '../utils/errors.js';

export interface TaskFilters {
  projectId?: string;
  status?: string;
  priority?: string;
  assignedTo?: string;
}

export class TaskService {
  private readonly projects: ProjectService;

  constructor(private readonly db: SupabaseClient) {
    this.projects = new ProjectService(db);
  }

  async listTasks(user: User, rawFilters: unknown): Promise<TaskRecord[]> {
    const filters = taskFiltersSchema.parse(rawFilters) as TaskFilters;
    let projectIds: string[];
    if (filters.projectId) {
      await this.projects.assertAccess(user, filters.projectId);
      projectIds = [filters.projectId];
    } else {
      projectIds = (await this.projects.listProjects(user)).map((project) => project.id);
    }
    if (projectIds.length === 0) return [];

    let query = this.db
      .from('tasks')
      .select('*')
      .in('project_id', projectIds)
      .order('created_at', { ascending: false });
    if (filters.status) query = query.eq('status', filters.status);
    if (filters.priority) query = query.eq('priority', filters.priority);
    if (filters.assignedTo) query = query.eq('assigned_to', filters.assignedTo);
    const { data, error } = await query;
    if (error) throw databaseError();
    return (data ?? []) as TaskRecord[];
  }

  async getTask(user: User, taskId: string): Promise<TaskRecord> {
    const task = await this.findTask(taskId);
    await this.projects.assertAccess(user, task.project_id);
    return task;
  }

  async createTask(user: User, input: unknown): Promise<TaskRecord> {
    const parsed = taskCreateSchema.parse(input);
    await this.projects.assertAccess(user, parsed.projectId);
    if (parsed.assignedTo) await this.assertMember(parsed.projectId, parsed.assignedTo);

    const { data, error } = await this.db
      .from('tasks')
      .insert({
        project_id: parsed.projectId,
        title: parsed.title,
        description: parsed.description,
        priority: parsed.priority,
        status: parsed.status,
        assigned_to: parsed.assignedTo ?? null,
        due_date: parsed.dueDate ?? null,
        created_by: user.id,
      })
      .select('*')
      .single();
    if (error || !data) throw databaseError();
    const task = data as TaskRecord;
    await this.logActivity(user.id, task.project_id, 'task_created', { taskId: task.id, title: task.title });
    return task;
  }

  async updateTask(user: User, taskId: string, input: unknown): Promise<TaskRecord> {
    const patch = taskUpdateSchema.parse(input);
    const current = await this.getTask(user, taskId);
    if (patch.assignedTo) await this.assertMember(current.project_id, patch.assignedTo);
    const databasePatch: Record<string, unknown> = {};
    if (patch.title !== undefined) databasePatch.title = patch.title;
    if (patch.description !== undefined) databasePatch.description = patch.description;
    if (patch.status !== undefined) databasePatch.status = patch.status;
    if (patch.priority !== undefined) databasePatch.priority = patch.priority;
    if (patch.assignedTo !== undefined) databasePatch.assigned_to = patch.assignedTo;
    if (patch.dueDate !== undefined) databasePatch.due_date = patch.dueDate;
    databasePatch.updated_at = new Date().toISOString();

    const { data, error } = await this.db
      .from('tasks')
      .update(databasePatch)
      .eq('id', taskId)
      .eq('project_id', current.project_id)
      .select('*')
      .single();
    if (error || !data) throw databaseError();
    const task = data as TaskRecord;
    await this.logActivity(user.id, task.project_id, 'task_updated', { taskId, changes: patch });
    return task;
  }

  async deleteTask(user: User, taskId: string): Promise<void> {
    const current = await this.getTask(user, taskId);
    const { error } = await this.db
      .from('tasks')
      .delete()
      .eq('id', taskId)
      .eq('project_id', current.project_id);
    if (error) throw databaseError();
    await this.logActivity(user.id, current.project_id, 'task_deleted', {
      taskId,
      title: current.title,
    });
  }

  async assertProjectAccess(user: User, projectId: string): Promise<void> {
    await this.projects.assertAccess(user, projectId);
  }

  async assertMember(projectId: string, userId: string): Promise<void> {
    const { data, error } = await this.db
      .from('project_members')
      .select('user_id')
      .eq('project_id', projectId)
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw databaseError();
    const { data: project, error: projectError } = await this.db
      .from('projects')
      .select('owner_id')
      .eq('id', projectId)
      .single();
    if (projectError || !project) throw databaseError();
    if (!data && project.owner_id !== userId) {
      throw new AppError(400, 'INVALID_ASSIGNEE', 'The assignee must belong to this project.');
    }
  }

  private async findTask(taskId: string): Promise<TaskRecord> {
    const { data, error } = await this.db.from('tasks').select('*').eq('id', taskId).maybeSingle();
    if (error) throw databaseError();
    if (!data) throw new AppError(404, 'TASK_NOT_FOUND', 'Task not found.');
    return data as TaskRecord;
  }

  private async logActivity(userId: string, projectId: string, action: string, details: unknown) {
    const { error } = await this.db.from('activity_logs').insert({
      project_id: projectId,
      user_id: userId,
      action,
      details,
    });
    if (error) throw databaseError();
  }
}
