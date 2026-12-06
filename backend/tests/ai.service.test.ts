import { describe, expect, it, vi } from 'vitest';
import { RateLimitError } from 'groq-sdk';
import type { ChatCompletionMessageParam } from 'groq-sdk/resources/chat/completions';
import { AiService } from '../src/services/ai.service.js';

describe('AiService', () => {
  it('converts Groq failures into a sanitized provider error', async () => {
    const request = vi.fn().mockRejectedValue(new Error('private provider response'));
    const service = new AiService(async (_messages: ChatCompletionMessageParam[]) => request());

    await expect(service.complete([{ role: 'user', content: 'hello' }]))
      .rejects.toMatchObject({
        statusCode: 502,
        code: 'AI_PROVIDER_ERROR',
        message: 'AURA could not reach its AI provider. Please try again.',
      });
  });

  it('surfaces Groq rate limits with a retry interval', async () => {
    const request = vi.fn().mockRejectedValue(
      new RateLimitError(
        429,
        { error: { code: 'rate_limit_exceeded' } },
        'provider response details',
        new Headers({ 'retry-after': '9' }),
      ),
    );
    const service = new AiService(async (_messages: ChatCompletionMessageParam[]) => request());
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    await expect(service.complete([{ role: 'user', content: 'hello' }]))
      .rejects.toMatchObject({
        statusCode: 429,
        code: 'AI_RATE_LIMITED',
        message: "AURA's AI provider is rate-limited. Please retry in about 9 seconds.",
      });

    expect(warning).toHaveBeenCalledWith('Groq completion was rate-limited.', { retrySeconds: 9 });
    warning.mockRestore();
  });

  it('passes the no-tools option through for legacy prototype context', async () => {
    const request = vi.fn().mockResolvedValue({ choices: [{ message: { content: 'Read-only answer.' } }] });
    const service = new AiService(request);
    const messages: ChatCompletionMessageParam[] = [{ role: 'user', content: 'What is in progress?' }];

    await service.complete(messages, { toolsEnabled: false });

    expect(request).toHaveBeenCalledWith(messages, { toolsEnabled: false });
  });
});
