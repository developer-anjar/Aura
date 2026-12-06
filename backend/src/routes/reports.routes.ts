import { Router } from 'express';
import { getProjectReport } from '../controllers/reports.controller.js';

export const reportsRouter = Router();
reportsRouter.get('/projects/:id/report', getProjectReport);
reportsRouter.post('/projects/:id/report', getProjectReport);
