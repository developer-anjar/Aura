import type {
  ChatCompletion,
  ChatCompletionMessageParam,
} from 'groq-sdk/resources/chat/completions';
import { APIError, RateLimitError } from 'groq-sdk';
import { getEnv } from '../config/env.js';
import { getGroqClient } from '../config/groq.js';
import { AppError } from '../utils/errors.js';
import { toolDefinitions } from '../ai/toolDefinitions.js';

type Completion = (
  messages: ChatCompletionMessageParam[],
  options?: { toolsEnabled?: boolean },
) => Promise<ChatCompletion>;

export class AiService {
  constructor(
    private readonly requestCompletion: Completion = async (messages, options) =>
      await getGroqClient().chat.completions.create({
        model: getEnv().GROQ_MODEL,
        messages,
        ...(options?.toolsEnabled === false ? {} : { tools: toolDefinitions, tool_choice: 'auto' }),
        temperature: 0.2,
        max_tokens: 1200,
        stream: false,
      }),
  ) {}

  async complete(
    messages: ChatCompletionMessageParam[],
    options?: { toolsEnabled?: boolean },
  ) {
    try {
      return await this.requestCompletion(messages, options);
    } catch (error) {
      if (error instanceof RateLimitError) {
        const retryAfter = error.headers?.get('retry-after');
        const retrySeconds = retryAfter && /^\d+$/.test(retryAfter) ? Number(retryAfter) : undefined;
        console.warn('Groq completion was rate-limited.', { retrySeconds });
        throw new AppError(
          429,
          'AI_RATE_LIMITED',
          retrySeconds
            ? `AURA's AI provider is rate-limited. Please retry in about ${retrySeconds} seconds.`
            : `AURA's AI provider is rate-limited. Please wait briefly and try again.`,
        );
      }

      console.error('Groq completion failed.', {
        status: error instanceof APIError ? error.status : undefined,
        errorName: error instanceof Error ? error.name : 'UnknownError',
      });
      throw new AppError(502, 'AI_PROVIDER_ERROR', 'AURA could not reach its AI provider. Please try again.');
    }
  }
}
