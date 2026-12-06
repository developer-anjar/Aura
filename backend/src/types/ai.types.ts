import type { User } from '@supabase/supabase-js';

export interface AgentContext {
  user: User;
  projectId?: string;
}

export interface ToolExecutionResult {
  tool: string;
  success: boolean;
  data?: unknown;
  message?: string;
}

export interface AgentResult {
  message: string;
  data: unknown[];
  limitReached: boolean;
}
