import { describe, expect, it, vi } from 'vitest';
import type { User } from '@supabase/supabase-js';
import type { AgentLoop } from '../src/ai/agentLoop.js';
import { chatSchema } from '../src/schemas/chat.schema.js';
import type { ProjectService } from '../src/services/project.service.js';
import { AgentService } from '../src/services/agent.service.js';
import type { GitHubService } from '../src/services/github.service.js';

const user = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' } as User;

describe('AgentService GitHub activity responses', () => {
  function createService() {
    const projects = { listProjects: vi.fn(), getProject: vi.fn() };
    const agent = { run: vi.fn() };
    const github = {
      getRecentCommits: vi.fn().mockResolvedValue([{
        author: 'atharv',
        message: 'Update dashboard layout',
        date: '2026-12-06T08:00:00Z',
        url: 'https://github.com/aura/app/commit/abc123',
      }]),
    };
    return {
      service: new AgentService(
        projects as unknown as ProjectService,
        agent as unknown as AgentLoop,
        github as unknown as GitHubService,
      ),
      projects,
      agent,
      github,
    };
  }

  it('answers commit questions from fetched records without asking Groq to invent activity', async () => {
    const { service, projects, agent, github } = createService();
    const input = chatSchema.parse({
      message: 'What did Atharv work on recently?',
      repoUrl: 'https://github.com/aura/app',
    });

    const result = await service.respond(user, input);

    expect(result.message).toContain('atharv');
    expect(result.message).toContain('Update dashboard layout');
    expect(result.message).toContain('2026-12-06T08:00:00Z');
    expect(result.message).toContain('Commits do not indicate whether a task is complete.');
    expect(result.data).toHaveLength(1);
    expect(github.getRecentCommits).toHaveBeenCalledWith('https://github.com/aura/app');
    expect(projects.listProjects).not.toHaveBeenCalled();
    expect(agent.run).not.toHaveBeenCalled();
  });

  it('asks the user to connect a repository when none is selected', async () => {
    const { service, github, agent } = createService();
    const input = chatSchema.parse({ message: 'Who committed recently?' });

    const result = await service.respond(user, input);

    expect(result.message).toContain('Connect a GitHub repository');
    expect(github.getRecentCommits).not.toHaveBeenCalled();
    expect(agent.run).not.toHaveBeenCalled();
  });
});
