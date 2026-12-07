import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, ExternalLink, Link2, RefreshCw, Github } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, SelectField } from '@/components/ui/Input';
import { useWorkspace } from '@/context/WorkspaceContext';
import { getRecentGitHubRepositories } from '@/services/githubService';
import { cn } from '@/utils/cn';

export function IntegrationsPage() {
  const {
    integrations,
    toggleIntegration,
    addToast,
    githubRepositoryUrl,
    githubCommits,
    isGitHubLoading,
    hasLoadedGitHubRepository,
    connectGitHubRepository,
  } = useWorkspace();
  const [category, setCategory] = useState<string>('All');
  const [repoUrl, setRepoUrl] = useState(githubRepositoryUrl);
  const [recentRepositories, setRecentRepositories] = useState(getRecentGitHubRepositories);
  const [repositoryError, setRepositoryError] = useState('');

  useEffect(() => {
    if (githubRepositoryUrl) setRepoUrl(githubRepositoryUrl);
  }, [githubRepositoryUrl]);

  const useRepository = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRepositoryError('');
    try {
      await connectGitHubRepository(repoUrl);
      setRecentRepositories(getRecentGitHubRepositories());
    } catch (error) {
      setRepositoryError(error instanceof Error ? error.message : 'Could not load repository activity.');
    }
  };

  const categories = ['All', 'Engineering', 'Database', 'Communication', 'Productivity'];
  const filtered =
    category === 'All'
      ? integrations
      : integrations.filter((i) => i.category === category);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-aura-text">
            Integrations
          </h1>
          <p className="mt-1 text-sm text-aura-text-secondary">
            Connect repositories, databases, and team channels for automated AURA
            workflows.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() =>
            addToast({
              title: 'Integration health checked',
              description: 'Local demo integration states are available.',
              variant: 'success',
            })
          }
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Sync All
        </Button>
      </div>

      <section className="rounded-card border border-aura-border bg-aura-card p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-aura-lavender/30 bg-aura-lavender-bg text-aura-lavender">
            <Github className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-aura-text">GitHub repository activity</h2>
            <p className="mt-1 text-xs text-aura-text-secondary">
              Select a repository to view sample commit activity. GitHub API access is disabled in this demo.
            </p>
          </div>
        </div>

        <form onSubmit={useRepository} className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,220px)_auto]">
          <label className="sr-only" htmlFor="github-repository-url">GitHub repository URL</label>
          <Input
            id="github-repository-url"
            type="url"
            placeholder="https://github.com/owner/repo"
            value={repoUrl}
            onChange={(event) => setRepoUrl(event.target.value)}
            aria-invalid={Boolean(repositoryError)}
            aria-describedby={repositoryError ? 'github-repository-error' : 'github-repository-help'}
            required
          />
          <label className="sr-only" htmlFor="recent-github-repositories">Previously used repositories</label>
          <SelectField
            id="recent-github-repositories"
            value=""
            onChange={(event) => {
              if (event.target.value) setRepoUrl(event.target.value);
            }}
            aria-label="Select a previously used repository"
          >
            <option value="" className="bg-aura-card">Recent repositories</option>
            {recentRepositories.map((repository) => (
              <option key={repository} value={repository} className="bg-aura-card">
                {repository.replace('https://github.com/', '')}
              </option>
            ))}
          </SelectField>
          <Button type="submit" disabled={isGitHubLoading}>
            {isGitHubLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
            {isGitHubLoading ? 'Loading' : 'Use Repository'}
          </Button>
        </form>

        {repositoryError ? (
          <p id="github-repository-error" role="alert" className="mt-2 text-xs text-aura-error">
            {repositoryError}
          </p>
        ) : (
          <p id="github-repository-help" className="mt-2 text-xs text-aura-text-muted">
            Repository selection and commit entries are simulated locally. No GitHub API or backend connection is made.
          </p>
        )}

        {githubRepositoryUrl && (
          <p className="mt-3 text-xs text-aura-text-secondary" role="status" aria-live="polite">
            {githubCommits.length > 0
              ? `Showing ${githubCommits.length} sample commits for ${githubRepositoryUrl.replace('https://github.com/', '')}.`
              : `Selected demo repository: ${githubRepositoryUrl.replace('https://github.com/', '')}. Sample activity is shown below.`}
          </p>
        )}

        {hasLoadedGitHubRepository && githubRepositoryUrl && githubCommits.length === 0 && !isGitHubLoading && !repositoryError && (
          <p className="mt-3 rounded-xl border border-aura-border bg-aura-card-secondary/50 px-3.5 py-3 text-xs text-aura-text-secondary">
            No commits were returned for this repository.
          </p>
        )}

        {githubCommits.length > 0 && (
          <ul className="mt-4 divide-y divide-aura-border overflow-hidden rounded-xl border border-aura-border">
            {githubCommits.map((commit) => (
              <li key={commit.url} className="flex flex-col gap-2 bg-aura-card-secondary/40 px-3.5 py-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="break-words text-sm font-medium text-aura-text">{commit.message}</p>
                  <p className="mt-1 text-xs text-aura-text-secondary">
                    {commit.author} · {new Date(commit.date).toLocaleString()}
                  </p>
                </div>
                <a
                  href={commit.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-aura-orange hover:underline"
                >
                  View commit <ExternalLink className="h-3 w-3" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={cn(
              'rounded-btn border px-3 py-1.5 text-xs font-medium transition-colors',
              category === cat
                ? 'border-aura-orange/40 bg-aura-orange/15 text-aura-orange'
                : 'border-aura-border bg-aura-card text-aura-text-secondary hover:text-aura-text'
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-card border border-aura-border bg-aura-card p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-xl border',
                    item.accent === 'orange'
                      ? 'border-aura-orange/30 bg-aura-orange/10 text-aura-orange'
                      : 'border-aura-lavender/30 bg-aura-lavender-bg text-aura-lavender'
                  )}
                >
                  <Link2 className="h-4 w-4" />
                </div>

                {item.connected ? (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3 w-3" />
                    Connected
                  </Badge>
                ) : (
                  <Badge variant="default">Available</Badge>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-aura-text">
                  {item.name}
                </h2>
                <span className="text-[11px] text-aura-text-muted">
                  {item.category}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-aura-text-secondary">
                {item.description}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-aura-border pt-3.5">
              <span className="text-[11px] text-aura-text-muted">
                {item.connected && item.lastSync
                  ? `Synced ${item.lastSync}`
                  : 'Not configured'}
              </span>
              <Button
                type="button"
                size="sm"
                variant={item.connected ? 'secondary' : 'primary'}
                onClick={() => toggleIntegration(item.id)}
              >
                {item.connected ? 'Disconnect' : 'Connect'}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
