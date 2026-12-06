// Estado global de autenticação: usuário do Firebase Auth + perfil do Firestore.
import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebase';
import { watchUserProfile } from '../services/userService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setFirebaseUser(u);
        if (!u) setProfile(null);
        setInitializing(false);
      }),
    []
  );

  useEffect(() => {
    if (!firebaseUser) return undefined;
    return watchUserProfile(firebaseUser.uid, setProfile);
  }, [firebaseUser]);

  const user = firebaseUser
    ? {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        name: profile?.name ?? firebaseUser.displayName ?? 'Jogador',
        score: profile?.score ?? 0,
        profile,
      }
    : null;

  return <AuthContext.Provider value={{ user, initializing }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
