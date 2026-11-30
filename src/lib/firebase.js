// Firebase setup. The web config is public by design (every Firebase site
// sends it to the browser); the security rules are what protect the data.
// Set VITE_DEMO=1 to run without Firebase (saves on this device only).
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';
import { getFunctions } from 'firebase/functions';

const config = {
  apiKey: 'AIzaSyDCPAklIk3bC2oTBxMYBv_qX5ZSSgMWtJE',
  authDomain: 'brain-rot-59f0f.firebaseapp.com',
  projectId: 'brain-rot-59f0f',
  // Realtime Database in United States (us-central1). Change if it was created elsewhere.
  databaseURL: 'https://brain-rot-59f0f-default-rtdb.firebaseio.com',
  storageBucket: 'brain-rot-59f0f.firebasestorage.app',
  messagingSenderId: '237680438857',
  appId: '1:237680438857:web:c6a460f598ed2f5e3c5998',
};

export const DEMO = import.meta.env.VITE_DEMO === '1';

const app = DEMO ? null : initializeApp(config);
export const auth = app && getAuth(app);
export const db = app && getFirestore(app);
export const rtdb = app ? getDatabase(app) : null;
export const fns = app && getFunctions(app);
