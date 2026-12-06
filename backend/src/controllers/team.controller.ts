import type { Request, Response } from 'express';
import { getSupabaseAdmin } from '../config/supabase.js';
import { TeamService } from '../services/team.service.js';
import { routeParam } from '../utils/request.utils.js';
import { sendSuccess } from '../utils/response.utils.js';

export async function listMembers(req: Request, res: Response): Promise<void> {
  const service = new TeamService(getSupabaseAdmin());
  sendSuccess(res, await service.listMembers(req.user!, routeParam(req, 'id')));
}
