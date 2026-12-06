import { describe, expect, it, vi } from 'vitest';
import type { User } from '@supabase/supabase-js';
import { AgentLoop, MAX_TOOL_ITERATIONS } from '../src/ai/agentLoop.js';
import { ToolExecutor, type ToolExecutorServices } from '../src/ai/toolExecutor.js';
import { AppError } from '../src/utils/errors.js';
import type { LegacyTaskRecord } from '../src/types/legacy-task.types.js';

const user = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' } as User;
const project = {
  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  name: 'Authorized project',
  description: '',
  owner_id: user.id,
  created_at: '2026-01-01T00:00:00.000Z',
};

function toolCall(name: string, args = '{}') {
  return {
    id: `call-${name}`,
    type: 'function' as const,
    function: { name, arguments: args },
  };
}

describe('AgentLoop', () => {
  it('executes multiple registered tool calls and returns the model response', async () => {
    const ai = {
      complete: vi.fn()
        .mockResolvedValueOnce({
          choices: [{ message: { tool_calls: [toolCall('get_project_tasks'), toolCall('get_team_members')] } }],
        })
        .mockResolvedValueOnce({ choices: [{ message: { content: 'Here is the project update.' } }] }),
    };
    const executor = { execute: vi.fn().mockResolvedValue({ success: true }) };
    const loop = new AgentLoop(ai, executor as unknown as ToolExecutor);

    const result = await loop.run(user, [project], [{ role: 'user', content: 'Summarize this project.' }]);

    expect(result.message).toBe('Here is the project update.');
    expect(result.data).toHaveLength(2);
    expect(executor.execute).toHaveBeenCalledTimes(2);
    expect(ai.complete).toHaveBeenCalledTimes(2);
  });

  it('stops after the configured number of tool-calling iterations', async () => {
    const ai = {
      complete: vi.fn().mockResolvedValue({
        choices: [{ message: { tool_calls: [toolCall('get_project_tasks')] } }],
      }),
    };
    const executor = { execute: vi.fn().mockResolvedValue({ success: true }) };
    const loop = new AgentLoop(ai, executor as unknown as ToolExecutor);

    const result = await loop.run(user, [project], [{ role: 'user', content: 'Keep checking.' }]);

    expect(MAX_TOOL_ITERATIONS).toBe(5);
    expect(result.limitReached).toBe(true);
    expect(executor.execute).toHaveBeenCalledTimes(MAX_TOOL_ITERATIONS);
    expect(ai.complete).toHaveBeenCalledTimes(MAX_TOOL_ITERATIONS + 1);
  });

  it('propagates provider errors instead of fabricating a response', async () => {
    const loop = new AgentLoop(
      { complete: vi.fn().mockRejectedValue(new Error('provider unavailable')) },
      { execute: vi.fn() } as unknown as ToolExecutor,
    );
    await expect(loop.run(user, [project], [{ role: 'user', content: 'Status?' }]))
      .rejects.toThrow('provider unavailable');
  });

  it('uses supplied legacy task rows without enabling project tools', async () => {
    const legacyTask: LegacyTaskRecord = {
      title: 'Build login page',
      status: 'in_progress',
      assignee: 'Atharv',
      project_name: 'AURA',
      created_at: '2026-12-06T08:00:00.000Z',
    };
    const ai = {
      complete: vi.fn().mockResolvedValue({
        choices: [{ message: { content: 'Build login page is in progress.' } }],
      }),
    };
    const executor = { execute: vi.fn() };
    const loop = new AgentLoop(ai, executor as unknown as ToolExecutor);

    const result = await loop.run(
      user,
      [],
      [{ role: 'user', content: 'What task is in progress for AURA?' }],
      undefined,
      false,
      [legacyTask],
    );

    expect(result.message).toBe('Build login page is in progress.');
    expect(ai.complete).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          role: 'system',
          content: expect.stringContaining(JSON.stringify([legacyTask])),
        }),
      ]),
      { toolsEnabled: false },
    );
    expect(executor.execute).not.toHaveBeenCalled();
  });
});

describe('ToolExecutor validation', () => {
  function createExecutor() {
    const services = {
      projects: {},
      tasks: {
        listTasks: vi.fn(),
        createTask: vi.fn(),
        updateTask: vi.fn(),
      },
      team: { listMembers: vi.fn() },
      reports: { generateProjectReport: vi.fn() },
    } as unknown as ToolExecutorServices;
    return { executor: new ToolExecutor(services), services };
  }

  it('rejects malformed model arguments before invoking a service', async () => {
    const { executor, services } = createExecutor();
    const result = await executor.execute('create_task', '{"projectId":"not-a-uuid"}', user);

    expect(result.success).toBe(false);
    expect(services.tasks.createTask).not.toHaveBeenCalled();
  });

  it('rejects unregistered tool names without parsing or executing them', async () => {
    const { executor, services } = createExecutor();
    const result = await executor.execute('run_arbitrary_code', 'not json', user);

    expect(result.success).toBe(false);
    expect(result.message).toBe('This action is not available.');
    expect(services.tasks.createTask).not.toHaveBeenCalled();
  });

  it('returns a safe failure when a tool operation is unauthorized', async () => {
    const { executor, services } = createExecutor();
    vi.mocked(services.tasks.listTasks).mockRejectedValue(
      new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found or access is not allowed.')
    );
    const result = await executor.execute(
      'get_project_tasks',
      JSON.stringify({ projectId: project.id }),
      user
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe('Project not found or access is not allowed.');
  });
});
