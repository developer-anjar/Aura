import { Router } from 'express';
import { listRecentCommits } from '../controllers/github.controller.js';

export const githubRouter = Router();
githubRouter.get('/commits', listRecentCommits);
