import admin from 'firebase-admin';

let initialized = false;

export function initFirebase() {
  if (initialized) return;
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!admin.apps.length) {
    try {
      // Support both JSON env var (for Render) and file path (for local)
      let credential;
      if (process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON) {
        const serviceAccount = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON);
        credential = admin.credential.cert(serviceAccount);
      } else {
        credential = admin.credential.applicationDefault();
      }
      
      admin.initializeApp({
        credential,
        projectId
      });
      initialized = true;
      console.log('Firebase Admin initialized');
    } catch (err) {
      console.error('Failed to init Firebase Admin', err);
    }
  }
}

export const db = () => admin.firestore();
export const auth = () => admin.auth();