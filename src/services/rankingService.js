// Ranking "janela": até 4 jogadores imediatamente acima, o jogador atual e
// até 4 imediatamente abaixo (completando com mais de um lado quando o
// jogador está no topo/fundo, para sempre exibir 9 quando houver).
//
// A ordenação é score DESC com desempate pelo id do documento (também DESC). Os cursores
// de snapshot (endBefore / startAfter) do Firestore usam exatamente essa
// ordem, então empates são tratados corretamente.
import {
  collection,
  doc,
  documentId,
  endBefore,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  limitToLast,
  orderBy,
  query,
  startAfter,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';

const WINDOW = 4;

export async function fetchRankingWindow(uid) {
  const usersCol = collection(db, 'users');
  const meSnap = await getDoc(doc(db, 'users', uid));
  if (!meSnap.exists()) return { entries: [], total: 0 };

  const ordered = query(usersCol, orderBy('score', 'desc'));

  // Busca até 8 de cada lado para poder completar a lista quando necessário.
  // Posição = (quantos têm score maior) + (empatados que vêm antes) + 1.
  // Em empates o Firestore ordena pelo id na mesma direção do último orderBy (desc).
  const myScore = meSnap.data().score ?? 0;
  const [aboveSnap, belowSnap, higherCount, tiedBeforeCount, totalCount] = await Promise.all([
    getDocs(query(ordered, endBefore(meSnap), limitToLast(WINDOW * 2))),
    getDocs(query(ordered, startAfter(meSnap), limit(WINDOW * 2))),
    getCountFromServer(query(usersCol, where('score', '>', myScore))),
    getCountFromServer(query(usersCol, where('score', '==', myScore), where(documentId(), '>', uid))),
    getCountFromServer(usersCol),
  ]);

  const above = aboveSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const below = belowSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

  let nBelow = Math.min(below.length, WINDOW);
  const nAbove = Math.min(above.length, WINDOW * 2 - nBelow);
  nBelow = Math.min(below.length, WINDOW * 2 - nAbove);

  const myPosition = higherCount.data().count + tiedBeforeCount.data().count + 1;
  const firstPosition = myPosition - nAbove;

  const list = [
    ...above.slice(above.length - nAbove),
    { id: meSnap.id, ...meSnap.data() },
    ...below.slice(0, nBelow),
  ];

  return {
    total: totalCount.data().count,
    myPosition,
    entries: list.map((u, i) => ({
      position: firstPosition + i,
      id: u.id,
      name: u.name,
      score: u.score ?? 0,
      isMe: u.id === uid,
    })),
  };
}
