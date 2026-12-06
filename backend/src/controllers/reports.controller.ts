import type { Request, Response } from 'express';
import { getSupabaseAdmin } from '../config/supabase.js';
import { ReportService } from '../services/report.service.js';
import { sendSuccess } from '../utils/response.utils.js';
import { routeParam } from '../utils/request.utils.js';

export async function getProjectReport(req: Request, res: Response): Promise<void> {
  const report = new ReportService(getSupabaseAdmin());
  sendSuccess(res, await report.generateProjectReport(req.user!, routeParam(req, 'id')));
}
