import { describe, expect, it } from 'vitest';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { ReportService } from '../src/services/report.service.js';

const user = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' } as User;
const projectId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const project = {
  id: projectId,
  name: 'Report Project',
  description: '',
  owner_id: user.id,
  created_at: '2026-01-01T00:00:00.000Z',
};
const records = [
  { status: 'completed', due_date: '2000-01-01' },
  { status: 'todo', due_date: '2000-01-01' },
  { status: 'in_progress', due_date: '2000-01-01' },
  { status: 'review', due_date: null },
].map((record, index) => ({
  ...record,
  id: `dddddddd-dddd-4ddd-8ddd-${String(index).padStart(12, '0')}`,
  project_id: projectId,
  title: `Task ${index}`,
  description: '',
  assigned_to: null,
  priority: 'medium',
  created_by: user.id,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
}));

class ReportQuery {
  constructor(private readonly table: string) {}
  select() { return this; }
  eq() { return this; }
  in() { return this; }
  order() { return this; }
  maybeSingle() {
    return Promise.resolve({ data: project, error: null });
  }
  single() {
    return Promise.resolve({ data: project, error: null });
  }
  then(resolve: (value: { data: unknown; error: null }) => unknown, reject?: (reason: unknown) => unknown) {
    return Promise.resolve({
      data: this.table === 'tasks' ? records : [project],
      error: null,
    }).then(resolve, reject);
  }
}

describe('ReportService', () => {
  it('calculates report statistics from authorized task records', async () => {
    const db = {
      from: (table: string) => new ReportQuery(table),
    } as unknown as SupabaseClient;
    const result = await new ReportService(db).generateProjectReport(user, projectId);

    expect(result.stats).toEqual({
      totalTasks: 4,
      completedTasks: 1,
      pendingTasks: 1,
      inProgressTasks: 1,
      overdueTasks: 2,
      completionPercentage: 25,
    });
  });
});
