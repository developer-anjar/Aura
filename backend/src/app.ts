import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { getEnv } from './config/env.js';
import { requireAuth } from './middleware/auth.middleware.js';
import { errorMiddleware } from './middleware/error.middleware.js';
import { apiRateLimit } from './middleware/rateLimit.middleware.js';
import { chatRouter } from './routes/chat.routes.js';
import { projectsRouter } from './routes/projects.routes.js';
import { tasksRouter } from './routes/tasks.routes.js';
import { teamRouter } from './routes/team.routes.js';
import { reportsRouter } from './routes/reports.routes.js';
import { githubRouter } from './routes/github.routes.js';
import { authRouter } from './routes/auth.routes.js';

export function createApp() {
  const app = express();
  const env = getEnv();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.FRONTEND_URL, methods: ['GET', 'POST', 'PATCH', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] }));
  app.use(express.json({ limit: '32kb' }));
  app.get('/health', (_req, res) => res.json({ success: true, data: { status: 'ok' } }));

  const api = express.Router();
  api.use(apiRateLimit, requireAuth);
  api.use('/auth', authRouter);
  api.use('/chat', chatRouter);
  api.use('/projects', projectsRouter);
  api.use('/tasks', tasksRouter);
  api.use('/github', githubRouter);
  api.use('/', reportsRouter);
  api.use('/', teamRouter);
  app.use('/api', api);
  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Endpoint not found.' },
    });
  });
  app.use(errorMiddleware);
  return app;
}
