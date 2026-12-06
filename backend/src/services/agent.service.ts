import type { User } from '@supabase/supabase-js';
import type { ChatCompletionMessageParam } from 'groq-sdk/resources/chat/completions';
import type { z } from 'zod';
import { chatSchema } from '../schemas/chat.schema.js';
import { createAgentLoop, type AgentLoop } from '../ai/agentLoop.js';
import { getSupabaseAdmin } from '../config/supabase.js';
import { AppError } from '../utils/errors.js';
import { ProjectService } from './project.service.js';
import { GitHubService, parseGitHubRepositoryUrl, type GitHubCommit } from './github.service.js';
import { PrototypeWorkspaceService } from './prototype-workspace.service.js';
import type { LegacyTaskRecord } from '../types/legacy-task.types.js';
import type { ProjectRecord } from '../types/project.types.js';

type ChatInput = z.infer<typeof chatSchema>;

export class AgentService {
  constructor(
    private readonly projects = new ProjectService(getSupabaseAdmin()),
    private readonly agent = createAgentLoop(),
    private readonly github = new GitHubService(),
    private readonly prototypeWorkspace?: Pick<PrototypeWorkspaceService, 'listLegacyTasks'>,
  ) {}

  async respond(user: User, input: ChatInput) {
    if (isGitHubActivityRequest(input.message)) {
      if (!input.repoUrl) {
        return {
          message: 'Connect a GitHub repository in Integrations first, then ask me about its recent activity.',
          data: [],
          limitReached: false,
        };
      }

      const repository = parseGitHubRepositoryUrl(input.repoUrl);
      const commits = await this.github.getRecentCommits(input.repoUrl);
      const repositoryName = `${repository.owner}/${repository.name}`;
      const matchingAuthor = requestedAuthor(input.message);
      const relevantCommits = matchingAuthor
        ? commits.filter((commit) => commit.author.toLowerCase().includes(matchingAuthor.toLowerCase()))
        : commits;
      const message = relevantCommits.length === 0
        ? commits.length === 0
          ? `No recent commits were returned for ${repositoryName}.`
          : `I found no recent commits by ${matchingAuthor} in the latest ${commits.length} commits for ${repositoryName}.`
        : [
            `Recent GitHub activity for ${repositoryName} (latest ${relevantCommits.length} commit${relevantCommits.length === 1 ? '' : 's'}; repository activity only):`,
            ...relevantCommits.map((commit) => formatCommit(commit)),
            'Commits do not indicate whether a task is complete.',
          ].join('\n');

      return {
        message,
        data: [{ tool: 'github_repository_activity', success: true, data: commits }],
        limitReached: false,
      };
    }

    let workspaceUnavailable = false;
    let projects: ProjectRecord[];
    let legacyTaskContext: LegacyTaskRecord[] | undefined;
    try {
      projects =
        input.projectId === 'all'
          ? await this.projects.listProjects(user)
          : [await this.projects.getProject(user, input.projectId)];
    } catch (error) {
      if (user.app_metadata.provider !== 'local-prototype' || !(error instanceof AppError) || error.code !== 'DATABASE_ERROR') {
        throw error;
      }
      projects = [];
      if (input.projectId === 'all') {
        const prototypeWorkspace = this.prototypeWorkspace ?? new PrototypeWorkspaceService();
        legacyTaskContext = await prototypeWorkspace.listLegacyTasks() ?? undefined;
      }
      workspaceUnavailable = legacyTaskContext === undefined;
    }
    const messages: ChatCompletionMessageParam[] = input.messages
      .slice(-10)
      .map((message) => ({ role: message.role, content: message.content }));
    messages.push({ role: 'user', content: input.message });
    return this.agent.run(
      user,
      projects,
      messages,
      input.projectId === 'all' ? undefined : input.projectId,
      workspaceUnavailable,
      legacyTaskContext,
    );
  }
}

export function isGitHubActivityRequest(message: string): boolean {
  return (
    /\b(github|repository|repositories|repo|repos|commit|commits|committed|push|pushed)\b/i.test(message) ||
    /\b(?:who|what)\b.*\b(?:work|worked|working|contribute|contributed)\b.*\b(?:recent|recently|latest)\b/i.test(message)
  );
}

function requestedAuthor(message: string): string | undefined {
  const match = message.match(/\bwhat did\s+(.+?)\s+work(?:ed)?\b/i);
  return match?.[1]?.trim();
}

function formatCommit(commit: GitHubCommit): string {
  const message = commit.message.replace(/\s+/g, ' ').trim();
  return `- ${commit.author} — ${commit.date}: ${message} (${commit.url})`;
}
