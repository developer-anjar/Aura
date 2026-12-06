import { describe, expect, it, vi } from 'vitest';
import type { User } from '@supabase/supabase-js';
import { chatSchema } from '../src/schemas/chat.schema.js';
import { AgentService } from '../src/services/agent.service.js';
import type { ProjectService } from '../src/services/project.service.js';
import type { PrototypeWorkspaceService } from '../src/services/prototype-workspace.service.js';
import type { AgentLoop } from '../src/ai/agentLoop.js';
import type { GitHubService } from '../src/services/github.service.js';
import { AppError } from '../src/utils/errors.js';

const user = {
  id: '00000000-0000-4000-8000-000000000001',
  app_metadata: { provider: 'local-prototype' },
} as User;

describe('AgentService local prototype legacy context', () => {
  it('falls back to actual legacy task rows when normalized workspace tables are unavailable', async () => {
    const legacyTasks = [{
      title: 'Build login page',
      status: 'in_progress',
      assignee: 'Atharv',
      project_name: 'AURA',
      created_at: '2026-12-06T08:00:00.000Z',
    }];
    const projects = {
      listProjects: vi.fn().mockRejectedValue(
        new AppError(500, 'DATABASE_ERROR', 'Normalized project tables are missing.'),
      ),
      getProject: vi.fn(),
    };
    const agent = {
      run: vi.fn().mockResolvedValue({ message: 'Build login page is in progress.', data: [], limitReached: false }),
    };
    const github = { getRecentCommits: vi.fn() };
    const prototypeWorkspace = { listLegacyTasks: vi.fn().mockResolvedValue(legacyTasks) };
    const service = new AgentService(
      projects as unknown as ProjectService,
      agent as unknown as AgentLoop,
      github as unknown as GitHubService,
      prototypeWorkspace as unknown as PrototypeWorkspaceService,
    );

    const result = await service.respond(
      user,
      chatSchema.parse({ message: 'What task is in progress for AURA?' }),
    );

    expect(result.message).toBe('Build login page is in progress.');
    expect(prototypeWorkspace.listLegacyTasks).toHaveBeenCalledOnce();
    expect(agent.run).toHaveBeenCalledWith(
      user,
      [],
      [{ role: 'user', content: 'What task is in progress for AURA?' }],
      undefined,
      false,
      legacyTasks,
    );
  });
});
