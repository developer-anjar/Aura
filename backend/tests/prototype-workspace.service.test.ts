import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { PrototypeWorkspaceService } from '../src/services/prototype-workspace.service.js';

describe('PrototypeWorkspaceService', () => {
  it('loads the supported legacy task columns as read-only context', async () => {
    const result = {
      data: [{
        title: 'Build login page',
        status: 'in_progress',
        assignee: 'Atharv',
        project_name: 'AURA',
        created_at: '2026-12-06T08:00:00.000Z',
      }],
      error: null,
    };
    const query = {
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue(result),
    };
    const db = { from: vi.fn().mockReturnValue(query) } as unknown as SupabaseClient;
    const service = new PrototypeWorkspaceService(db);

    await expect(service.listLegacyTasks()).resolves.toEqual(result.data);
    expect(db.from).toHaveBeenCalledWith('tasks');
    expect(query.select).toHaveBeenCalledWith('title,status,assignee,project_name,created_at');
    expect(query.limit).toHaveBeenCalledWith(100);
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
      'Could not load legacy task context for the local prototype.',
      { code: 'PGRST205', message: 'table not found' },
    );
    errorLog.mockRestore();
  });
});
