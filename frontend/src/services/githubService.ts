import { apiRequest } from '@/services/apiClient';

export interface GitHubCommit {
  author: string;
  message: string;
  date: string;
  url: string;
}

const RECENT_REPOSITORIES_KEY = 'aura.github.recentRepositories';
const ACTIVE_REPOSITORY_KEY = 'aura.github.activeRepository';

export function normalizeGitHubRepositoryUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error('Enter a valid GitHub repository URL.');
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
    throw new Error('Use an HTTPS URL in the form https://github.com/owner/repo.');
  }
  const path = (url.pathname.endsWith('/') ? url.pathname.slice(0, -1) : url.pathname).split('/');
  if (path.length !== 3 || path[0] !== '') {
    throw new Error('Use a GitHub repository URL in the form https://github.com/owner/repo.');
  }
  const owner = path[1];
  const rawName = path[2];
  if (!owner || !rawName) {
    throw new Error('Use a GitHub repository URL in the form https://github.com/owner/repo.');
  }
  const name = rawName.replace(/\.git$/i, '');
  if (
    !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(owner) ||
    !/^[A-Za-z0-9_.-]+$/.test(name) ||
    name.length > 100 ||
    name === '.' ||
    name === '..'
  ) {
    throw new Error('The GitHub repository owner or name is invalid.');
  }
  return `https://github.com/${owner}/${name}`;
}

export function getRecentGitHubRepositories(): string[] {
  const stored = localStorage.getItem(RECENT_REPOSITORIES_KEY);
  if (!stored) return [];
  try {
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === 'string').slice(0, 5)
      : [];
  } catch {
    return [];
  }
}

export function getActiveGitHubRepository(): string {
  return localStorage.getItem(ACTIVE_REPOSITORY_KEY) ?? '';
}

export function rememberGitHubRepository(repoUrl: string): string[] {
  const repositories = [
    repoUrl,
    ...getRecentGitHubRepositories().filter((recent) => recent !== repoUrl),
  ].slice(0, 5);
  localStorage.setItem(RECENT_REPOSITORIES_KEY, JSON.stringify(repositories));
  localStorage.setItem(ACTIVE_REPOSITORY_KEY, repoUrl);
  return repositories;
}

export async function fetchGitHubCommits(repoUrl: string): Promise<GitHubCommit[]> {
  const response = await apiRequest<{ data: GitHubCommit[] }>(
    `/github/commits?repoUrl=${encodeURIComponent(repoUrl)}`
  );
  return response.data;
}
