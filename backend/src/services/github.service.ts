import { getEnv } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export interface GitHubCommit {
  author: string;
  message: string;
  date: string;
  url: string;
}

interface GitHubCommitPayload {
  author?: { login?: unknown } | null;
  commit?: {
    author?: { name?: unknown; date?: unknown } | null;
    committer?: { date?: unknown } | null;
    message?: unknown;
  };
  html_url?: unknown;
}

interface GitHubErrorPayload {
  message?: unknown;
  documentation_url?: unknown;
}

function redactToken(value: string, token?: string): string {
  const redacted = token ? value.split(token).join('[REDACTED]') : value;
  return redacted.slice(0, 500);
}

async function getGitHubErrorDetails(
  response: Response,
  token?: string,
): Promise<{ message: string; documentationUrl?: string }> {
  try {
    const payload: unknown = await response.json();
    if (typeof payload === 'object' && payload !== null && !Array.isArray(payload)) {
      const body = payload as GitHubErrorPayload;
      return {
        message: typeof body.message === 'string'
          ? redactToken(body.message, token)
          : `GitHub returned HTTP ${response.status}.`,
        documentationUrl:
          typeof body.documentation_url === 'string' &&
          body.documentation_url.startsWith('https://docs.github.com/')
            ? body.documentation_url
            : undefined,
      };
    }
  } catch {
    console.error('GitHub returned an unreadable error response.', { status: response.status });
  }
  return { message: `GitHub returned HTTP ${response.status}.` };
}

export interface GitHubRepository {
  owner: string;
  name: string;
}

export function parseGitHubRepositoryUrl(repoUrl: string): GitHubRepository {
  let url: URL;
  try {
    url = new URL(repoUrl.trim());
  } catch {
    throw new AppError(400, 'INVALID_GITHUB_REPOSITORY', 'Enter a valid GitHub repository URL.');
  }

  if (
    url.protocol !== 'https:' ||
    url.hostname !== 'github.com' ||
    url.port ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new AppError(400, 'INVALID_GITHUB_REPOSITORY', 'Use an HTTPS URL in the form https://github.com/owner/repo.');
  }

  const path = (url.pathname.endsWith('/') ? url.pathname.slice(0, -1) : url.pathname).split('/');
  if (path.length !== 3 || path[0] !== '') {
    throw new AppError(400, 'INVALID_GITHUB_REPOSITORY', 'Use a GitHub repository URL in the form https://github.com/owner/repo.');
  }

  const owner = path[0] === '' ? path[1] : undefined;
  const rawName = path[0] === '' ? path[2] : undefined;
  if (!owner || !rawName) {
    throw new AppError(400, 'INVALID_GITHUB_REPOSITORY', 'Use a GitHub repository URL in the form https://github.com/owner/repo.');
  }
  const name = rawName.replace(/\.git$/i, '');
  if (
    !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(owner) ||
    !/^[A-Za-z0-9_.-]+$/.test(name) ||
    name.length > 100 ||
    name === '.' ||
    name === '..'
  ) {
    throw new AppError(400, 'INVALID_GITHUB_REPOSITORY', 'The GitHub repository owner or name is invalid.');
  }

  return { owner, name };
}

export class GitHubService {
  constructor(
    private readonly request: typeof fetch = fetch,
    private readonly token: string | undefined = getEnv().GITHUB_TOKEN,
  ) {}

  async getRecentCommits(repoUrl: string): Promise<GitHubCommit[]> {
    const { owner, name } = parseGitHubRepositoryUrl(repoUrl);
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'AURA-AI-Operations-Agent',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (this.token) headers.Authorization = `Bearer ${this.token}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);
    let response: Response;
    try {
      response = await this.request(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/commits?per_page=10`,
        { headers, signal: controller.signal },
      );
    } catch (error) {
      const diagnostic = error instanceof Error
        ? redactToken(`${error.name}: ${error.message}`, this.token)
        : 'Unknown network error.';
      console.error('GitHub request failed before receiving an HTTP response.', {
        owner,
        repository: name,
        diagnostic,
      });
      throw new AppError(502, 'GITHUB_UNAVAILABLE', 'GitHub could not be reached. Please try again.');
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      const details = await getGitHubErrorDetails(response, this.token);
      console.error('GitHub API returned an unsuccessful response.', {
        owner,
        repository: name,
        status: response.status,
        message: details.message,
        documentationUrl: details.documentationUrl,
      });

      if (response.status === 409 && /git repository is empty/i.test(details.message)) {
        return [];
      }
      if (
        response.status === 429 ||
        (response.status === 403 &&
          (response.headers.get('x-ratelimit-remaining') === '0' ||
            response.headers.has('retry-after') ||
            /rate limit|abuse detection/i.test(details.message)))
      ) {
        throw new AppError(429, 'GITHUB_RATE_LIMITED', 'GitHub rate limit reached. Please wait and try again.');
      }
      if (response.status === 404) {
        throw new AppError(
          404,
          'GITHUB_REPOSITORY_NOT_FOUND',
          'Repository not found or not accessible. Private repositories require a valid backend GITHUB_TOKEN.',
        );
      }
      if (response.status === 401) {
        throw new AppError(
          502,
          'GITHUB_AUTH_ERROR',
          'GitHub rejected the request. Check that the backend GITHUB_TOKEN is valid and has access to this repository.',
        );
      }
      if (response.status === 403) {
        throw new AppError(403, 'GITHUB_ACCESS_DENIED', 'GitHub denied access to this repository. Check token permissions.');
      }
      throw new AppError(
        502,
        'GITHUB_API_ERROR',
        `GitHub API returned HTTP ${response.status} while fetching repository activity.`,
      );
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch (error) {
      const diagnostic = error instanceof Error
        ? redactToken(`${error.name}: ${error.message}`, this.token)
        : 'Unknown response parsing error.';
      console.error('GitHub returned invalid JSON for a successful commits response.', {
        owner,
        repository: name,
        status: response.status,
        diagnostic,
      });
      throw new AppError(502, 'GITHUB_INVALID_RESPONSE', 'GitHub returned an invalid response.');
    }
    if (!Array.isArray(payload)) {
      console.error('GitHub returned a non-array commits response.', {
        owner,
        repository: name,
        status: response.status,
      });
      throw new AppError(502, 'GITHUB_INVALID_RESPONSE', 'GitHub returned an invalid response.');
    }

    return payload.slice(0, 10).map((value: unknown) => {
      if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        throw new AppError(502, 'GITHUB_INVALID_RESPONSE', 'GitHub returned an invalid commit record.');
      }
      const item = value as GitHubCommitPayload;
      const authorLogin = item.author?.login;
      const authorName = item.commit?.author?.name;
      const author =
        typeof authorLogin === 'string' &&
        typeof authorName === 'string' &&
        authorLogin.toLowerCase() !== authorName.toLowerCase()
          ? `${authorLogin} (${authorName})`
          : typeof authorLogin === 'string'
            ? authorLogin
            : typeof authorName === 'string'
              ? authorName
              : 'Unknown author';
      const message = item.commit?.message;
      const date = item.commit?.author?.date ?? item.commit?.committer?.date;
      const url = item.html_url;
      if (
        typeof message !== 'string' ||
        typeof date !== 'string' ||
        Number.isNaN(Date.parse(date)) ||
        typeof url !== 'string' ||
        !url.startsWith('https://github.com/')
      ) {
        console.error('GitHub returned an invalid commit record.', {
          owner,
          repository: name,
          status: response.status,
        });
        throw new AppError(502, 'GITHUB_INVALID_RESPONSE', 'GitHub returned an invalid commit record.');
      }
      return { author, message, date, url };
    });
  }
}
