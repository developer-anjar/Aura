import { describe, expect, it } from 'vitest';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { TaskService } from '../src/services/task.service.js';
import { AppError } from '../src/utils/errors.js';

const owner = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' } as User;
const otherUser = { id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' } as User;
const project = {
  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  name: 'Test Project',
  description: '',
  owner_id: owner.id,
  created_at: '2026-01-01T00:00:00.000Z',
};
const task = {
  id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  project_id: project.id,
  title: 'Original task',
  description: '',
  assigned_to: null,
  status: 'todo' as const,
  priority: 'medium' as const,
  due_date: null,
  created_by: owner.id,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};

interface FakeDbConfig {
  failProjectQuery?: boolean;
  members?: boolean;
}

class FakeQuery {
  private operation = 'select';
  private value: Record<string, unknown> | null = null;
  private updateValues: Record<string, unknown> | null = null;
  private readonly filters: Record<string, unknown> = {};

  constructor(private readonly table: string, private readonly config: FakeDbConfig) {}
  select() { return this; }
  insert(value: Record<string, unknown>) { this.operation = 'insert'; this.value = value; return this; }
  update(value: Record<string, unknown>) { this.operation = 'update'; this.updateValues = value; return this; }
  delete() { this.operation = 'delete'; return this; }
  eq(column: string, value: unknown) { this.filters[column] = value; return this; }
  in() { return this; }
  order() { return this; }

  private response() {
    if (this.table === 'projects') {
      return this.config.failProjectQuery
        ? { data: null, error: { message: 'database unavailable' } }
        : { data: project, error: null };
    }
    if (this.table === 'project_members') {
      return { data: this.config.members ? { user_id: otherUser.id } : null, error: null };
    }
    if (this.table === 'tasks' && this.operation === 'insert') {
      return { data: { ...task, ...this.value, id: task.id }, error: null };
    }
    if (this.table === 'tasks' && this.operation === 'update') {
      return { data: { ...task, ...this.updateValues }, error: null };
    }
    if (this.table === 'tasks') return { data: task, error: null };
    return { data: null, error: null };
  }

  maybeSingle() {
    const response = this.response();
    return Promise.resolve({
      ...response,
      data: Array.isArray(response.data) ? response.data[0] ?? null : response.data,
    });
  }
  single() { return Promise.resolve(this.response()); }
  then(resolve: (value: ReturnType<FakeQuery['response']>) => unknown, reject?: (reason: unknown) => unknown) {
    return Promise.resolve(this.response()).then(resolve, reject);
  }
}

function createService(config: FakeDbConfig = {}) {
  const db = {
    from: (table: string) => new FakeQuery(table, config),
  } as unknown as SupabaseClient;
  return new TaskService(db);
}

describe('TaskService', () => {
  it('creates a task only after project authorization and records its creator', async () => {
    const service = createService();
    const created = await service.createTask(owner, {
      projectId: project.id,
      title: 'API integration',
      priority: 'high',
    });

    expect(created.title).toBe('API integration');
    expect(created.created_by).toBe(owner.id);
    expect(created.project_id).toBe(project.id);
  });

  it('updates validated task fields for an authorized project owner', async () => {
    const service = createService();
    const updated = await service.updateTask(owner, task.id, { status: 'in_progress' });

    expect(updated.status).toBe('in_progress');
  });

  it('rejects task assignment to a user outside the project', async () => {
    const service = createService();
    await expect(service.createTask(owner, {
      projectId: project.id,
      title: 'API integration',
      priority: 'high',
      assignedTo: otherUser.id,
    })).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_ASSIGNEE',
    });
  });

  it('rejects access to a task in a project the user does not belong to', async () => {
    const service = createService();
    await expect(service.getTask(otherUser, task.id)).rejects.toMatchObject({
      statusCode: 404,
      code: 'PROJECT_NOT_FOUND',
    });
  });

  it('surfaces database failures as a sanitized application error', async () => {
    const service = createService({ failProjectQuery: true });
    await expect(service.createTask(owner, {
      projectId: project.id,
      title: 'API integration',
      priority: 'high',
    })).rejects.toMatchObject<AppError>({
      statusCode: 500,
      code: 'DATABASE_ERROR',
      message: 'Workspace database request failed. Check Supabase connectivity and ensure the project migrations have been applied.',
    });
  });
});
