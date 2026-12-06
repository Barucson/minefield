// Inicialização única do Firebase (App, Auth e Firestore) para o app.
import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { firebaseConfig } from './firebaseConfig';

const isFirstInit = getApps().length === 0;
export const app = isFirstInit ? initializeApp(firebaseConfig) : getApp();

// Persiste a sessão no dispositivo: o usuário continua logado ao reabrir o app.
let authInstance;
try {
  authInstance = isFirstInit
    ? initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })
    : getAuth(app);
} catch {
  authInstance = getAuth(app); // fast refresh: Auth já inicializado
}
export const auth = authInstance;

export const db = getFirestore(app);
