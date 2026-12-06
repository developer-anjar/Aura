import type { Request, Response } from 'express';
import { getSupabaseAdmin } from '../config/supabase.js';
import { deleteTaskSchema } from '../schemas/task.schema.js';
import { TaskService } from '../services/task.service.js';
import { sendSuccess } from '../utils/response.utils.js';
import { routeParam } from '../utils/request.utils.js';

const service = () => new TaskService(getSupabaseAdmin());

export async function listTasks(req: Request, res: Response): Promise<void> {
  sendSuccess(res, await service().listTasks(req.user!, req.query));
}

export async function getTask(req: Request, res: Response): Promise<void> {
  sendSuccess(res, await service().getTask(req.user!, routeParam(req, 'id')));
}

export async function createTask(req: Request, res: Response): Promise<void> {
  sendSuccess(res, await service().createTask(req.user!, req.body), 201);
}

export async function updateTask(req: Request, res: Response): Promise<void> {
  sendSuccess(res, await service().updateTask(req.user!, routeParam(req, 'id'), req.body));
}

export async function deleteTask(req: Request, res: Response): Promise<void> {
  deleteTaskSchema.parse(req.body);
  await service().deleteTask(req.user!, routeParam(req, 'id'));
  sendSuccess(res, { deleted: true });
}
