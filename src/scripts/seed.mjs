// Popula o Firestore com jogadores de exemplo para o ranking.
// Uso:  npm run seed
// Cria (ou reaproveita) contas bot no Firebase Auth e grava o perfil em users/{uid}.
import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getFirestore, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { firebaseConfig } from '../config/firebaseConfig.js';

const PASSWORD = 'seed123456';
const PLAYERS = [
  ['Ana Souza', 2350], ['Bruno Lima', 1980], ['Carla Dias', 1720], ['Diego Alves', 1510],
  ['Elisa Rocha', 1340], ['Fábio Nunes', 1190], ['Gabi Martins', 1020], ['Heitor Reis', 880],
  ['Íris Costa', 760], ['João Pedro', 640], ['Karen Melo', 520], ['Lucas Prado', 410],
  ['Marina Teles', 300], ['Nico Barros', 210], ['Olívia Pires', 120], ['Paulo Viana', 50],
];

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

for (const [i, [name, score]] of PLAYERS.entries()) {
  const email = `bot${String(i + 1).padStart(2, '0')}@minefield-seed.dev`;
  let cred;
  try {
    cred = await createUserWithEmailAndPassword(auth, email, PASSWORD);
    await updateProfile(cred.user, { displayName: name });
  } catch (e) {
    if (e.code !== 'auth/email-already-in-use') throw e;
    cred = await signInWithEmailAndPassword(auth, email, PASSWORD);
  }
  const ref = doc(db, 'users', cred.user.uid);
  // As regras exigem score == 0 na criação; depois atualizamos.
  await setDoc(ref, { name, score: 0, wins: 0, losses: 0, draws: 0, gamesPlayed: 0, createdAt: serverTimestamp() }, { merge: true }).catch(() => {});
  const wins = Math.round(score / 150);
  await updateDoc(ref, { score, wins, losses: Math.round(wins / 2), gamesPlayed: wins + Math.round(wins / 2) });
  console.log(`✔ ${name.padEnd(14)} ${String(score).padStart(5)} pts  (${email})`);
  await signOut(auth);
}
console.log('Seed concluído.');
process.exit(0);
