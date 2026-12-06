import type { Request, Response } from 'express';
import { getSupabaseAdmin } from '../config/supabase.js';
import { ProjectService } from '../services/project.service.js';
import { sendSuccess } from '../utils/response.utils.js';
import { routeParam } from '../utils/request.utils.js';

const service = () => new ProjectService(getSupabaseAdmin());

export async function listProjects(req: Request, res: Response): Promise<void> {
  sendSuccess(res, await service().listProjects(req.user!));
}

export async function getProject(req: Request, res: Response): Promise<void> {
  sendSuccess(res, await service().getProject(req.user!, routeParam(req, 'id')));
}

export async function createProject(req: Request, res: Response): Promise<void> {
  sendSuccess(res, await service().createProject(req.user!, req.body), 201);
}

export async function updateProject(req: Request, res: Response): Promise<void> {
  sendSuccess(res, await service().updateProject(req.user!, routeParam(req, 'id'), req.body));
}

