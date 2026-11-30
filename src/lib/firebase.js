// Firebase setup. Without config values the app runs in demo mode
// (everything saved on this device only), which is handy for preview links
// before the Firebase project exists.
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';
import { getFunctions } from 'firebase/functions';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const DEMO = !config.apiKey || !config.projectId;

const app = DEMO ? null : initializeApp(config);
export const auth = app && getAuth(app);
export const db = app && getFirestore(app);
export const rtdb = app && config.databaseURL ? getDatabase(app) : null;
export const fns = app && getFunctions(app);
