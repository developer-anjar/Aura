import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  typeof firebaseConfig.apiKey === 'string' && firebaseConfig.apiKey.trim() &&
  typeof firebaseConfig.authDomain === 'string' && firebaseConfig.authDomain.trim() &&
  typeof firebaseConfig.projectId === 'string' && firebaseConfig.projectId.trim() &&
  typeof firebaseConfig.appId === 'string' && firebaseConfig.appId.trim(),
);

const firebaseApp = isFirebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

export const firebaseAuth = firebaseApp ? getAuth(firebaseApp) : null;
