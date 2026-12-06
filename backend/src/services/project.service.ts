import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { ProjectRecord } from '../types/project.types.js';
import { AppError, databaseError } from '../utils/errors.js';
import { projectCreateSchema, projectUpdateSchema } from '../schemas/project.schema.js';

export class ProjectService {
  constructor(private readonly db: SupabaseClient) {}

  async listProjects(user: User): Promise<ProjectRecord[]> {
    const { data, error } = await this.db
      .from('projects')
      .select('id,name,description,owner_id,created_at')
      .order('created_at', { ascending: false });
    if (error) throw databaseError();
    const projects = (data ?? []) as ProjectRecord[];
    const membership = await this.db
      .from('project_members')
      .select('project_id')
      .eq('user_id', user.id);
    if (membership.error) throw databaseError();
    const allowed = new Set((membership.data ?? []).map((row) => row.project_id));
    return projects.filter((project) => project.owner_id === user.id || allowed.has(project.id));
  }

  async getProject(user: User, projectId: string): Promise<ProjectRecord> {
    await this.assertAccess(user, projectId);
    const { data, error } = await this.db
      .from('projects')
      .select('id,name,description,owner_id,created_at')
      .eq('id', projectId)
      .single();
    if (error || !data) throw databaseError();
    return data as ProjectRecord;
  }

  async assertAccess(user: User, projectId: string): Promise<ProjectRecord> {
    const { data: project, error } = await this.db
      .from('projects')
      .select('id,name,description,owner_id,created_at')
      .eq('id', projectId)
      .maybeSingle();
    if (error) throw databaseError();
    if (!project || (project.owner_id !== user.id && !(await this.isMember(user.id, projectId)))) {
      throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found or access is not allowed.');
    }
    return project as ProjectRecord;
  }

  async createProject(user: User, input: unknown): Promise<ProjectRecord> {
    const parsed = projectCreateSchema.parse(input);
    const { data, error } = await this.db
      .from('projects')
      .insert({ ...parsed, owner_id: user.id })
      .select('id,name,description,owner_id,created_at')
      .single();
    if (error || !data) throw databaseError();
    const memberResult = await this.db.from('project_members').insert({
      project_id: data.id,
      user_id: user.id,
      role: 'owner',
    });
    if (memberResult.error) throw databaseError();
    return data as ProjectRecord;
  }

  async updateProject(user: User, projectId: string, input: unknown): Promise<ProjectRecord> {
    const patch = projectUpdateSchema.parse(input);
    const project = await this.assertAccess(user, projectId);
    if (project.owner_id !== user.id) {
      throw new AppError(403, 'FORBIDDEN', 'Only the project owner can update project details.');
    }
    const { data, error } = await this.db
      .from('projects')
      .update(patch)
      .eq('id', projectId)
      .select('id,name,description,owner_id,created_at')
      .single();
    if (error || !data) throw databaseError();
    return data as ProjectRecord;
  }

  private async isMember(userId: string, projectId: string): Promise<boolean> {
    const { data, error } = await this.db
      .from('project_members')
      .select('project_id')
      .eq('project_id', projectId)
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw databaseError();
    return Boolean(data);
  }
}
