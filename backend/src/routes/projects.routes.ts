import { Router } from 'express';
import {
  createProject,
  getProject,
  listProjects,
  updateProject,
} from '../controllers/projects.controller.js';

export const projectsRouter = Router();
projectsRouter.get('/', listProjects);
projectsRouter.post('/', createProject);
projectsRouter.get('/:id', getProject);
projectsRouter.patch('/:id', updateProject);
