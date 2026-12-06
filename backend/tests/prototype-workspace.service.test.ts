import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { PrototypeWorkspaceService } from '../src/services/prototype-workspace.service.js';

describe('PrototypeWorkspaceService', () => {
  it('uses the normalized schema when legacy columns are absent', async () => {
    const legacyQuery = {
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue({
        data: null,
        error: { code: 'PGRST204', message: 'assignee was not found' },
      }),
    };
    const taskQuery = {
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue({
        data: [{
          title: 'Build login page',
          status: 'in_progress',
          project_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          assigned_to: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
          created_at: '2026-12-06T08:00:00.000Z',
        }],
        error: null,
      }),
    };
    const projectQuery = {
      select: vi.fn().mockReturnThis(),
      in: vi.fn().mockResolvedValue({
        data: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'AURA' }],
        error: null,
      }),
    };
    const profileQuery = {
      select: vi.fn().mockReturnThis(),
      in: vi.fn().mockResolvedValue({
        data: [{ id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', name: 'Atharv' }],
        error: null,
      }),
    };
    const db = {
      from: vi.fn()
        .mockReturnValueOnce(legacyQuery)
        .mockReturnValueOnce(taskQuery)
        .mockReturnValueOnce(projectQuery)
        .mockReturnValueOnce(profileQuery),
    } as unknown as SupabaseClient;
    const service = new PrototypeWorkspaceService(db);
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    await expect(service.listLegacyTasks()).resolves.toEqual([{
      title: 'Build login page',
      status: 'in_progress',
      assignee: 'Atharv',
      project_name: 'AURA',
      created_at: '2026-12-06T08:00:00.000Z',
    }]);
    expect(db.from).toHaveBeenCalledWith('tasks');
    expect(legacyQuery.select).toHaveBeenCalledWith('title,status,assignee,project_name,created_at');
    expect(taskQuery.select).toHaveBeenCalledWith('title,status,project_id,assigned_to,created_at');
    expect(projectQuery.select).toHaveBeenCalledWith('id,name');
    expect(profileQuery.select).toHaveBeenCalledWith('id,name');
    expect(taskQuery.limit).toHaveBeenCalledWith(100);
    expect(warning).toHaveBeenCalledOnce();
    warning.mockRestore();
  });

  it('continues reading real legacy task context when those columns exist', async () => {
    const legacyQuery = {
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue({
        data: [{
          title: 'Build login page',
          status: 'in_progress',
          assignee: 'Atharv',
          project_name: 'AURA',
          created_at: '2026-12-06T08:00:00.000Z',
        }],
        error: null,
      }),
    };
    const db = { from: vi.fn().mockReturnValue(legacyQuery) } as unknown as SupabaseClient;
    const service = new PrototypeWorkspaceService(db);

    await expect(service.listLegacyTasks()).resolves.toEqual([{
      title: 'Build login page',
      status: 'in_progress',
      assignee: 'Atharv',
      project_name: 'AURA',
      created_at: '2026-12-06T08:00:00.000Z',
    }]);
    expect(legacyQuery.select).toHaveBeenCalledWith('title,status,assignee,project_name,created_at');
  });

  it('logs the database diagnostic and reports unavailable legacy context on query failure', async () => {
    const query = {
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue({
        data: null,
        error: { code: 'PGRST205', message: 'table not found' },
      }),
    };
    const db = { from: vi.fn().mockReturnValue(query) } as unknown as SupabaseClient;
    const service = new PrototypeWorkspaceService(db);
    const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(service.listLegacyTasks()).resolves.toBeNull();
    expect(errorLog).toHaveBeenCalledWith(
      'Could not load workspace task context for the local prototype.',
      { code: 'PGRST205', message: 'table not found' },
    );
    errorLog.mockRestore();
  });
});
