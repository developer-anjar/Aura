import { describe, expect, it, vi } from 'vitest';
import { GitHubService, parseGitHubRepositoryUrl } from '../src/services/github.service.js';
import { AppError } from '../src/utils/errors.js';

function createResponse(status: number, body: unknown, headers?: HeadersInit): Response {
  return new Response(JSON.stringify(body), { status, headers });
}

describe('GitHubService', () => {
  it('accepts a GitHub repository URL and returns only recent commit fields', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(
      createResponse(200, [{
        author: { login: 'atharv' },
        commit: {
          author: { name: 'Atharv', date: '2026-12-06T08:00:00Z' },
          message: 'Update dashboard layout',
        },
        html_url: 'https://github.com/aura/app/commit/abc123',
        sha: 'abc123',
      }]),
    );
    const service = new GitHubService(request, '');

    await expect(service.getRecentCommits('https://github.com/aura/app'))
      .resolves.toEqual([{
        author: 'atharv',
        message: 'Update dashboard layout',
        date: '2026-12-06T08:00:00Z',
        url: 'https://github.com/aura/app/commit/abc123',
      }]);
    expect(request).toHaveBeenCalledWith(
      'https://api.github.com/repos/aura/app/commits?per_page=10',
      expect.objectContaining({ headers: expect.not.objectContaining({ Authorization: expect.anything() }) }),
    );
  });

  it('keeps an optional backend token out of the returned commit data', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(createResponse(200, []));
    const service = new GitHubService(request, 'server-only-token');

    await expect(service.getRecentCommits('https://github.com/aura/private'))
      .resolves.toEqual([]);
    expect(request).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer server-only-token' }) }),
    );
  });

  it('returns an empty result for a GitHub repository with no commits', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const service = new GitHubService(
      vi.fn<typeof fetch>().mockResolvedValue(
        createResponse(409, { message: 'Git Repository is empty.' }),
      ),
      '',
    );

    await expect(service.getRecentCommits('https://github.com/aura/empty'))
      .resolves.toEqual([]);
    expect(log).toHaveBeenCalledWith(
      'GitHub API returned an unsuccessful response.',
      expect.objectContaining({ status: 409, message: 'Git Repository is empty.' }),
    );
    log.mockRestore();
  });

  it('reports rejected tokens clearly and redacts them from backend diagnostics', async () => {
    const token = 'server-only-token';
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const service = new GitHubService(
      vi.fn<typeof fetch>().mockResolvedValue(
        createResponse(401, { message: `Bad credentials: ${token}` }),
      ),
      token,
    );

    await expect(service.getRecentCommits('https://github.com/aura/private'))
      .rejects.toMatchObject({
        statusCode: 502,
        code: 'GITHUB_AUTH_ERROR',
        message: expect.stringContaining('GITHUB_TOKEN'),
      });
    expect(JSON.stringify(log.mock.calls)).not.toContain(token);
    log.mockRestore();
  });

  it.each([
    'https://example.com/aura/app',
    'https://github.com/aura/app/issues',
    'http://github.com/aura/app',
    'https://github.com/aura%2Fother/app',
  ])('rejects invalid repository URL %s before calling GitHub', async (repoUrl) => {
    const request = vi.fn<typeof fetch>();
    const service = new GitHubService(request, '');

    await expect(service.getRecentCommits(repoUrl)).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_GITHUB_REPOSITORY',
    });
    expect(request).not.toHaveBeenCalled();
  });

  it('parses repository owner and name after trimming an optional trailing slash', () => {
    expect(parseGitHubRepositoryUrl(' https://github.com/aura/app/ ')).toEqual({
      owner: 'aura',
      name: 'app',
    });
  });

  it('returns a clear not-found error for nonexistent or inaccessible repositories', async () => {
    const service = new GitHubService(
      vi.fn<typeof fetch>().mockResolvedValue(createResponse(404, { message: 'Not Found' })),
      '',
    );

    await expect(service.getRecentCommits('https://github.com/aura/missing')).rejects.toMatchObject({
      statusCode: 404,
      code: 'GITHUB_REPOSITORY_NOT_FOUND',
      message: expect.stringContaining('Private repositories'),
    });
  });

  it.each([
    [403, { 'x-ratelimit-remaining': '0' }],
    [403, { 'retry-after': '60' }],
    [429, {}],
  ])('reports GitHub rate limiting with HTTP 429 for upstream status %s', async (status, headers) => {
    const service = new GitHubService(
      vi.fn<typeof fetch>().mockResolvedValue(
        createResponse(status, { message: 'rate limit' }, headers),
      ),
      '',
    );

    await expect(service.getRecentCommits('https://github.com/aura/app')).rejects.toMatchObject({
      statusCode: 429,
      code: 'GITHUB_RATE_LIMITED',
    });
  });

  it('maps network failures and malformed GitHub responses to safe upstream errors', async () => {
    const networkFailure = new GitHubService(
      vi.fn<typeof fetch>().mockRejectedValue(new Error('private network detail')),
      '',
    );
    await expect(networkFailure.getRecentCommits('https://github.com/aura/app')).rejects.toMatchObject({
      statusCode: 502,
      code: 'GITHUB_UNAVAILABLE',
    });

    const invalidPayload = new GitHubService(
      vi.fn<typeof fetch>().mockResolvedValue(createResponse(200, [null])),
      '',
    );
    await expect(invalidPayload.getRecentCommits('https://github.com/aura/app')).rejects.toBeInstanceOf(AppError);
  });
});
