import type { Request, Response } from 'express';
import { GitHubService } from '../services/github.service.js';
import { sendSuccess } from '../utils/response.utils.js';
import { AppError } from '../utils/errors.js';

const service = new GitHubService();

export async function listRecentCommits(req: Request, res: Response): Promise<void> {
  const repoUrl = req.query.repoUrl;
  if (typeof repoUrl !== 'string' || !repoUrl.trim()) {
    throw new AppError(400, 'INVALID_GITHUB_REPOSITORY', 'Provide a repository URL in the repoUrl query parameter.');
  }
  sendSuccess(res, await service.getRecentCommits(repoUrl));
}
