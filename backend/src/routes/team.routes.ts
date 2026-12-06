import { Router } from 'express';
import { listMembers } from '../controllers/team.controller.js';

export const teamRouter = Router();
teamRouter.get('/projects/:id/members', listMembers);
