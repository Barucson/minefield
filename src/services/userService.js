// Coleção "users": perfil e estatísticas de cada jogador.
import { doc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

export function createUserProfile(uid, name) {
  return setDoc(doc(db, 'users', uid), {
    name,
    score: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    gamesPlayed: 0,
    createdAt: serverTimestamp(),
  });
}

export function watchUserProfile(uid, callback) {
  return onSnapshot(doc(db, 'users', uid), (snap) =>
    callback(snap.exists() ? { id: snap.id, ...snap.data() } : null)
  );
}
