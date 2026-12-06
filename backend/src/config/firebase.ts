import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getEnv } from './env.js';
import { AppError } from '../utils/errors.js';

export function getFirebaseAdminAuth() {
  const projectId = getEnv().FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new AppError(
      503,
      'FIREBASE_AUTH_NOT_CONFIGURED',
      'Firebase authentication is not configured on the server.',
    );
  }

  const app =
    getApps().find((candidate: { options: { projectId?: string } }) => candidate.options.projectId === projectId) ??
    initializeApp({ projectId, credential: applicationDefault() });
  return getAuth(app);
}
