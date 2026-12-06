import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { getSupabaseAdmin } from '../config/supabase.js';
import type { LegacyTaskRecord } from '../types/legacy-task.types.js';

const legacyTaskSchema = z.object({
  title: z.string(),
  status: z.string(),
  assignee: z.string().nullable(),
  project_name: z.string().nullable(),
  created_at: z.string(),
});

const workspaceTaskSchema = z.object({
  title: z.string(),
  status: z.string(),
  project_id: z.string().nullable(),
  assigned_to: z.string().nullable(),
  created_at: z.string(),
});

const nameRecordSchema = z.object({
  id: z.string(),
  name: z.string(),
});

export class PrototypeWorkspaceService {
  constructor(private readonly db: SupabaseClient = getSupabaseAdmin()) {}

  async listLegacyTasks(): Promise<LegacyTaskRecord[] | null> {
    const { data, error } = await this.db
      .from('tasks')
      .select('title,status,assignee,project_name,created_at')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      if (error.code === '42703' || error.code === 'PGRST204') {
        console.warn('Legacy workspace task columns are unavailable; using normalized task columns.', {
          code: error.code,
          message: error.message,
        });
        return this.listNormalizedTasks();
      }
      this.logUnavailable(error);
      return null;
    }

    const parsed = z.array(legacyTaskSchema).safeParse(data ?? []);
    if (!parsed.success) {
      console.error('Legacy task context has an unsupported row shape.', parsed.error.issues);
      return null;
    }
    return parsed.data;
  }

  private async listNormalizedTasks(): Promise<LegacyTaskRecord[] | null> {
    const { data, error } = await this.db
      .from('tasks')
      .select('title,status,project_id,assigned_to,created_at')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      this.logUnavailable(error);
      return null;
    }

    const parsed = z.array(workspaceTaskSchema).safeParse(data ?? []);
    if (!parsed.success) {
      console.error('Workspace task context has an unsupported row shape.', parsed.error.issues);
      return null;
    }

    const projectIds = [...new Set(parsed.data.flatMap((task) => task.project_id ? [task.project_id] : []))];
    const assigneeIds = [...new Set(parsed.data.flatMap((task) => task.assigned_to ? [task.assigned_to] : []))];
    const projectNames = new Map<string, string>();
    const assigneeNames = new Map<string, string>();

    if (projectIds.length > 0) {
      const { data: projects, error: projectError } = await this.db
        .from('projects')
        .select('id,name')
        .in('id', projectIds);
      if (projectError) {
        this.logUnavailable(projectError);
        return null;
      }
      const parsedProjects = z.array(nameRecordSchema).safeParse(projects ?? []);
      if (!parsedProjects.success) {
        console.error('Workspace project context has an unsupported row shape.', parsedProjects.error.issues);
        return null;
      }
      for (const project of parsedProjects.data) projectNames.set(project.id, project.name);
    }

    if (assigneeIds.length > 0) {
      const { data: profiles, error: profileError } = await this.db
        .from('profiles')
        .select('id,name')
        .in('id', assigneeIds);
      if (profileError) {
        this.logUnavailable(profileError);
        return null;
      }
      const parsedProfiles = z.array(nameRecordSchema).safeParse(profiles ?? []);
      if (!parsedProfiles.success) {
        console.error('Workspace profile context has an unsupported row shape.', parsedProfiles.error.issues);
        return null;
      }
      for (const profile of parsedProfiles.data) assigneeNames.set(profile.id, profile.name);
    }

    return parsed.data.map((task) => ({
      title: task.title,
      status: task.status,
      assignee: task.assigned_to ? assigneeNames.get(task.assigned_to) ?? null : null,
      project_name: task.project_id ? projectNames.get(task.project_id) ?? null : null,
      created_at: task.created_at,
    }));
  }

  private logUnavailable(error: { code?: string; message?: string }): void {
    console.error('Could not load workspace task context for the local prototype.', {
      code: error.code ?? 'unknown',
      message: error.message ?? 'No database error message was provided.',
    });
  }
}
