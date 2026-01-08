
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, setLogLevel } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { CONFIG } from '../../config';

// Initialize Firebase using the config object
const app = !getApps().length 
  ? initializeApp({
      apiKey: CONFIG.FIREBASE.API_KEY,
      authDomain: CONFIG.FIREBASE.AUTH_DOMAIN,
      projectId: CONFIG.FIREBASE.PROJECT_ID,
      storageBucket: CONFIG.FIREBASE.STORAGE_BUCKET,
      messagingSenderId: CONFIG.FIREBASE.MESSAGING_SENDER_ID,
      appId: CONFIG.FIREBASE.APP_ID,
      measurementId: CONFIG.FIREBASE.MEASUREMENT_ID
    }) 
  : getApp();

export const auth = getAuth(app);

/**
 * Initialize Firestore with Long Polling to prevent proxy resets in Cloud Shell / IDX.
 * setLogLevel('error') suppresses the "RPC 'Listen' stream ... transport errored" warnings.
 */
setLogLevel('error'); 

export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});

export const storage = getStorage(app);

export default app;
