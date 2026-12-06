// Registro das partidas single-player (coleção "soloGames") e atualização
// da pontuação acumulada do jogador em uma única escrita atômica (batch).
import { collection, doc, increment, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from '../config/firebase';

export async function saveSoloResult(uid, { difficulty, won, seconds, points }) {
  const batch = writeBatch(db);
  const gameRef = doc(collection(db, 'soloGames'));
  batch.set(gameRef, {
    userId: uid,
    difficulty,
    won,
    seconds,
    points: won ? points : 0,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', uid), {
    score: increment(won ? points : 0),
    wins: increment(won ? 1 : 0),
    losses: increment(won ? 0 : 1),
    gamesPlayed: increment(1),
  });
  await batch.commit();
}
