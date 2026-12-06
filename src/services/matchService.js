// Multiplayer por turnos ("Duelo de Minas") — coleção "matches".
//
// Cada partida é um documento compartilhado pelos dois jogadores. Todas as
// jogadas são feitas dentro de transações (runTransaction), garantindo que
// só o jogador da vez consiga jogar e que duas jogadas simultâneas nunca se
// sobrescrevam. Os clientes acompanham as mudanças em tempo real (onSnapshot).
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  increment,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import {
  DUEL,
  DUEL_POINTS,
  computeValues,
  floodReveal,
  placeMines,
  safeCellCount,
} from '../game/minesweeper';

const matchesCol = collection(db, 'matches');

function opponentOf(match, uid) {
  return match.players.find((p) => p !== uid);
}

function rewardsFor(match, winner) {
  const rewards = {};
  for (const p of match.players) {
    if (winner === 'draw') rewards[p] = DUEL_POINTS.draw;
    else rewards[p] = p === winner ? DUEL_POINTS.win : DUEL_POINTS.loss;
  }
  return rewards;
}

export function createMatch(user) {
  const { rows, cols, mines } = DUEL;
  return addDoc(matchesCol, {
    createdBy: user.uid,
    players: [user.uid],
    playerNames: { [user.uid]: user.name },
    status: 'waiting', // waiting -> playing -> finished
    rows,
    cols,
    mineCount: mines,
    mines: null, // sorteadas na 1ª jogada (1ª célula sempre segura)
    owners: new Array(rows * cols).fill(null), // uid de quem revelou cada célula
    counts: { [user.uid]: 0 },
    turn: null,
    moves: 0,
    lastMove: null,
    winner: null, // uid | 'draw'
    endReason: null, // 'mine' | 'cleared' | 'forfeit'
    explodedAt: null,
    rewards: {},
    claimed: {},
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export function joinMatch(matchId, user) {
  const ref = doc(db, 'matches', matchId);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error('Partida não encontrada.');
    const m = snap.data();
    if (m.status !== 'waiting' || m.players.length >= 2) throw new Error('Esta partida já começou.');
    if (m.players.includes(user.uid)) throw new Error('Você já está nesta partida.');
    tx.update(ref, {
      players: [...m.players, user.uid],
      [`playerNames.${user.uid}`]: user.name,
      [`counts.${user.uid}`]: 0,
      status: 'playing',
      turn: m.createdBy, // quem criou começa
      updatedAt: serverTimestamp(),
    });
  });
}

export function makeMove(matchId, uid, idx) {
  const ref = doc(db, 'matches', matchId);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const m = snap.data();
    if (m.status !== 'playing') throw new Error('A partida não está em andamento.');
    if (m.turn !== uid) throw new Error('Não é a sua vez.');
    if (m.owners[idx] !== null) return;

    const mines = m.mines ?? placeMines(m.rows, m.cols, m.mineCount, idx);
    const values = computeValues(m.rows, m.cols, mines);
    const owners = [...m.owners];
    const opponent = opponentOf(m, uid);
    const update = { mines, moves: m.moves + 1, lastMove: { by: uid, idx }, updatedAt: serverTimestamp() };

    if (values[idx] === -1) {
      // Pisou na mina: perde a partida.
      owners[idx] = uid;
      Object.assign(update, {
        owners,
        status: 'finished',
        winner: opponent,
        endReason: 'mine',
        explodedAt: idx,
        turn: null,
        rewards: rewardsFor(m, opponent),
      });
    } else {
      const revealed = floodReveal(idx, m.rows, m.cols, values, (i) => owners[i] !== null);
      revealed.forEach((i) => (owners[i] = uid));
      const counts = { ...m.counts, [uid]: (m.counts[uid] ?? 0) + revealed.length };
      const totalRevealed = owners.filter((o) => o !== null).length;
      Object.assign(update, { owners, counts });

      if (totalRevealed >= safeCellCount(m.rows, m.cols, m.mineCount)) {
        // Tabuleiro limpo: vence quem revelou mais células.
        const mine = counts[uid];
        const theirs = counts[opponent] ?? 0;
        const winner = mine === theirs ? 'draw' : mine > theirs ? uid : opponent;
        Object.assign(update, {
          status: 'finished',
          winner,
          endReason: 'cleared',
          turn: null,
          rewards: rewardsFor(m, winner),
        });
      } else {
        update.turn = opponent;
      }
    }
    tx.update(ref, update);
  });
}

export async function leaveMatch(matchId, uid) {
  const ref = doc(db, 'matches', matchId);
  const cancelled = await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return false;
    const m = snap.data();
    if (m.status === 'waiting') return true; // ninguém entrou: cancela
    if (m.status !== 'playing') return false;
    const winner = opponentOf(m, uid);
    tx.update(ref, {
      status: 'finished',
      winner,
      endReason: 'forfeit',
      turn: null,
      rewards: rewardsFor(m, winner),
      updatedAt: serverTimestamp(),
    });
    return false;
  });
  if (cancelled) await deleteDoc(ref);
}

// Cada jogador "resgata" a própria recompensa de uma partida finalizada,
// atualizando somente o seu documento em users (exigido pelas regras).
export function claimReward(matchId, uid) {
  const matchRef = doc(db, 'matches', matchId);
  const userRef = doc(db, 'users', uid);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(matchRef);
    if (!snap.exists()) return;
    const m = snap.data();
    if (m.status !== 'finished' || m.claimed?.[uid]) return;
    const points = m.rewards?.[uid] ?? 0;
    const result = m.winner === 'draw' ? 'draws' : m.winner === uid ? 'wins' : 'losses';
    tx.update(matchRef, { [`claimed.${uid}`]: true });
    tx.update(userRef, {
      score: increment(points),
      [result]: increment(1),
      gamesPlayed: increment(1),
    });
  });
}

export function watchMatch(matchId, callback) {
  return onSnapshot(doc(db, 'matches', matchId), (snap) =>
    callback(snap.exists() ? { id: snap.id, ...snap.data() } : null)
  );
}

const toMillis = (ts) => ts?.toMillis?.() ?? Date.now();

export function watchMyMatches(uid, callback) {
  const q = query(matchesCol, where('players', 'array-contains', uid));
  return onSnapshot(q, (snap) => {
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    list.sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
    callback(list);
  });
}

export function watchOpenMatches(uid, callback) {
  const q = query(matchesCol, where('status', '==', 'waiting'), limit(30));
  return onSnapshot(q, (snap) => {
    const list = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((m) => !m.players.includes(uid));
    list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    callback(list);
  });
}
