import { initializeApp, getApps, deleteApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const LOCAL_CONFIG_KEY = 'tln_firebase_config';

function getEnvConfig() {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  if (!apiKey || !projectId) return null;

  return {
    apiKey,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || `${projectId}.appspot.com`,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  };
}

export function getLocalFirebaseConfig() {
  try {
    const raw = localStorage.getItem(LOCAL_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.apiKey && parsed.projectId) {
      return parsed;
    }
  } catch {
    // ignore malformed local config
  }
  return null;
}

export function getActiveFirebaseConfig() {
  return getEnvConfig() || getLocalFirebaseConfig();
}

export function isFirebaseConfigured() {
  return Boolean(getActiveFirebaseConfig());
}

export function isEnvFirebaseConfigured() {
  return Boolean(getEnvConfig());
}

let cachedDb = null;

export function getFirestoreDb() {
  if (cachedDb) return cachedDb;
  const config = getActiveFirebaseConfig();
  if (!config) return null;

  const existingApps = getApps();
  const app = existingApps.length > 0 ? existingApps[0] : initializeApp(config);
  cachedDb = getFirestore(app);
  return cachedDb;
}

export async function saveFirebaseConfigToLocal(config) {
  localStorage.setItem(LOCAL_CONFIG_KEY, JSON.stringify(config));
  cachedDb = null;
  for (const app of getApps()) {
    await deleteApp(app);
  }
}

export async function clearFirebaseConfigLocal() {
  localStorage.removeItem(LOCAL_CONFIG_KEY);
  cachedDb = null;
  for (const app of getApps()) {
    await deleteApp(app);
  }
}
