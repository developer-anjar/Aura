import type {
  ChatCompletionAssistantMessageParam,
  ChatCompletionMessageParam,
  ChatCompletionToolMessageParam,
} from 'groq-sdk/resources/chat/completions';
import type { User } from '@supabase/supabase-js';
import type { AgentResult, ToolExecutionResult } from '../types/ai.types.js';
import type { ProjectRecord } from '../types/project.types.js';
import type { LegacyTaskRecord } from '../types/legacy-task.types.js';
import { buildSystemPrompt } from './systemPrompt.js';
import { AiService } from '../services/ai.service.js';
import { createToolExecutor, ToolExecutor } from './toolExecutor.js';

export const MAX_TOOL_ITERATIONS = 5;

export interface CompletionProvider {
  complete(
    messages: ChatCompletionMessageParam[],
    options?: { toolsEnabled?: boolean },
  ): Promise<{
    choices: Array<{
      message: {
        content?: string | null;
        tool_calls?: Array<{
          id: string;
          type: 'function';
          function: { name: string; arguments: string };
        }> | null;
      };
    }>;
  }>;
}

interface ProjectReportResult {
  project: { name: string };
  stats: {
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
    inProgressTasks: number;
    overdueTasks: number;
    completionPercentage: number;
  };
}

function isProjectReport(value: unknown): value is ProjectReportResult {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  if (typeof record.project !== 'object' || record.project === null ||
      typeof record.stats !== 'object' || record.stats === null) return false;
  const project = record.project as Record<string, unknown>;
  const stats = record.stats as Record<string, unknown>;
  return typeof project.name === 'string' &&
    ['totalTasks', 'completedTasks', 'pendingTasks', 'inProgressTasks', 'overdueTasks', 'completionPercentage']
      .every((key) => typeof stats[key] === 'number');
}

function reportMessage(results: ToolExecutionResult[]): string | undefined {
  const reports = results
    .filter((result) => result.tool === 'generate_project_report' && result.success)
    .map((result) => result.data)
    .filter(isProjectReport);
  if (reports.length === 0) return undefined;
  const totals = reports.reduce(
    (current, report) => ({
      totalTasks: current.totalTasks + report.stats.totalTasks,
      completedTasks: current.completedTasks + report.stats.completedTasks,
      pendingTasks: current.pendingTasks + report.stats.pendingTasks,
      inProgressTasks: current.inProgressTasks + report.stats.inProgressTasks,
      overdueTasks: current.overdueTasks + report.stats.overdueTasks,
    }),
    { totalTasks: 0, completedTasks: 0, pendingTasks: 0, inProgressTasks: 0, overdueTasks: 0 },
  );
  const completion = totals.totalTasks
    ? Math.round((totals.completedTasks / totals.totalTasks) * 100)
    : 0;
  const label = reports.map((report) => report.project.name).join(', ');
  return `${reports.length === 1 ? `Report for ${label}` : `Combined report for ${label}`}: ${totals.completedTasks} of ${totals.totalTasks} tasks completed (${completion}%), ${totals.pendingTasks} pending, ${totals.inProgressTasks} in progress, and ${totals.overdueTasks} overdue.`;
}

export class AgentLoop {
  constructor(
    private readonly ai: CompletionProvider,
    private readonly executor: Pick<ToolExecutor, 'execute'>,
  ) {}

  async run(
    user: User,
    projectContext: ProjectRecord[],
    messages: ChatCompletionMessageParam[],
    selectedProjectId?: string,
    workspaceUnavailable = false,
    legacyTaskContext?: LegacyTaskRecord[],
  ): Promise<AgentResult> {
    const conversation: ChatCompletionMessageParam[] = [
      {
        role: 'system',
        content: buildSystemPrompt(projectContext, selectedProjectId, workspaceUnavailable, legacyTaskContext),
      },
      ...messages.slice(-20),
    ];
    const results: ToolExecutionResult[] = [];

    let toolIterations = 0;
    for (;;) {
      const completion = await this.ai.complete(conversation, {
        toolsEnabled: legacyTaskContext === undefined,
      });
      const assistantMessage = completion.choices[0]?.message;
      if (!assistantMessage) {
        return { message: 'I could not produce a response. Please try again.', data: results, limitReached: false };
      }
      const calls = assistantMessage.tool_calls ?? [];
      if (calls.length === 0) {
        return {
          message: reportMessage(results) ??
            assistantMessage.content?.trim() ??
            'I could not produce a response. Please try again.',
          data: results,
          limitReached: false,
        };
      }
      if (legacyTaskContext !== undefined) {
        return {
          message: 'The available legacy task data is read-only. I can answer from those records, but cannot perform project or task changes.',
          data: results,
          limitReached: false,
        };
      }
      if (toolIterations >= MAX_TOOL_ITERATIONS) {
        return {
          message: 'I could not complete this request within the safe execution limit. Please narrow the request and try again.',
          data: results,
          limitReached: true,
        };
      }

      toolIterations += 1;
      conversation.push(assistantMessage as ChatCompletionAssistantMessageParam);
      const toolMessages: ChatCompletionToolMessageParam[] = [];
      for (const call of calls) {
        const result = await this.executor.execute(call.function.name, call.function.arguments, user);
        results.push(result);
        toolMessages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: JSON.stringify(result),
        });
      }
      conversation.push(...toolMessages);
    }
  }
}

export function createAgentLoop(): AgentLoop {
  return new AgentLoop(new AiService(), createToolExecutor());
}
