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

export class PrototypeWorkspaceService {
  constructor(private readonly db: SupabaseClient = getSupabaseAdmin()) {}

  async listLegacyTasks(): Promise<LegacyTaskRecord[] | null> {
    const { data, error } = await this.db
      .from('tasks')
      .select('title,status,assignee,project_name,created_at')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      console.error('Could not load legacy task context for the local prototype.', {
        code: error.code ?? 'unknown',
        message: error.message,
      });
      return null;
    }

    const parsed = z.array(legacyTaskSchema).safeParse(data ?? []);
    if (!parsed.success) {
      console.error('Legacy task context has an unsupported row shape.', parsed.error.issues);
      return null;
    }
    return parsed.data;
  }
}
