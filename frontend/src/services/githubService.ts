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
  if (url.protocol !== 'https:' || url.hostname !== 'github.com' || url.port ||
      url.username || url.password || url.search || url.hash) {
    throw new Error('Use an HTTPS URL in the form https://github.com/owner/repo.');
  }
  const path = (url.pathname.endsWith('/') ? url.pathname.slice(0, -1) : url.pathname).split('/');
  if (path.length !== 3 || path[0] !== '' || !path[1] || !path[2]) {
    throw new Error('Use a GitHub repository URL in the form https://github.com/owner/repo.');
  }
  return `https://github.com/${path[1]}/${path[2].replace(/\.git$/i, '')}`;
}

export function getRecentGitHubRepositories(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(RECENT_REPOSITORIES_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === 'string').slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function getActiveGitHubRepository(): string {
  return localStorage.getItem(ACTIVE_REPOSITORY_KEY) ?? '';
}

export function rememberGitHubRepository(repoUrl: string): string[] {
  const repositories = [repoUrl, ...getRecentGitHubRepositories().filter((recent) => recent !== repoUrl)].slice(0, 5);
  localStorage.setItem(RECENT_REPOSITORIES_KEY, JSON.stringify(repositories));
  localStorage.setItem(ACTIVE_REPOSITORY_KEY, repoUrl);
  return repositories;
}

export async function fetchGitHubCommits(repoUrl: string): Promise<GitHubCommit[]> {
  return [
    { author: 'Anjar Alam', message: 'Build local demo workspace and mock project data', date: '2026-12-07T08:45:00.000Z', url: repoUrl },
    { author: 'Atharv Bhoyar', message: 'Polish AURA dashboard and responsive task views', date: '2026-12-06T15:20:00.000Z', url: repoUrl },
    { author: 'Srushti Ghule', message: 'Add project activity and reporting workflow samples', date: '2026-12-06T11:10:00.000Z', url: repoUrl },
  ];
}
