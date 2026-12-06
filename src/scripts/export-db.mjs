// Exporta as coleções do Firestore para JSON em bd/export/ (cópia do banco
// para o repositório). Uso:  npm run export-db
// Faz login com uma conta de seed, pois as regras exigem usuário autenticado.
import { mkdirSync, writeFileSync } from 'node:fs';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { Timestamp, collection, getDocs, getFirestore } from 'firebase/firestore';
import { firebaseConfig } from '../config/firebaseConfig.js';

const app = initializeApp(firebaseConfig);
await signInWithEmailAndPassword(getAuth(app), 'bot01@minefield-seed.dev', 'seed123456');
const db = getFirestore(app);

const outDir = new URL('../bd/export/', import.meta.url);
mkdirSync(outDir, { recursive: true });

const plain = (v) =>
  v instanceof Timestamp
    ? v.toDate().toISOString()
    : Array.isArray(v)
      ? v.map(plain)
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]))
        : v;

for (const name of ['users', 'soloGames', 'matches']) {
  const snap = await getDocs(collection(db, name));
  const data = Object.fromEntries(snap.docs.map((d) => [d.id, plain(d.data())]));
  writeFileSync(new URL(`${name}.json`, outDir), JSON.stringify(data, null, 2) + '\n');
  console.log(`✔ ${name}: ${snap.size} documentos`);
}
process.exit(0);
