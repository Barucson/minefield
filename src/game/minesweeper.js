// Lógica pura do Campo Minado (sem React e sem Firebase).
// O tabuleiro é representado como um vetor linear de rows * cols células;
// o índice de (linha r, coluna c) é r * cols + c.

export const DIFFICULTIES = {
  easy: { key: 'easy', label: 'Fácil', rows: 8, cols: 8, mines: 10, basePoints: 100, timeLimit: 120 },
  medium: { key: 'medium', label: 'Médio', rows: 12, cols: 10, mines: 20, basePoints: 250, timeLimit: 240 },
  hard: { key: 'hard', label: 'Difícil', rows: 14, cols: 10, mines: 30, basePoints: 500, timeLimit: 400 },
};

// Configuração do tabuleiro do modo multiplayer (duelo).
export const DUEL = { rows: 9, cols: 9, mines: 14 };

// Pontos atribuídos ao final de um duelo multiplayer.
export const DUEL_POINTS = { win: 150, draw: 40, loss: 0 };

export function neighbors(idx, rows, cols) {
  const r = Math.floor(idx / cols);
  const c = idx % cols;
  const result = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) result.push(nr * cols + nc);
    }
  }
  return result;
}

// Sorteia as minas garantindo que a primeira célula clicada (e seus vizinhos)
// seja segura — o "computador" posiciona as minas depois da 1ª jogada.
export function placeMines(rows, cols, count, safeIdx) {
  const forbidden = new Set([safeIdx, ...neighbors(safeIdx, rows, cols)]);
  const candidates = [];
  for (let i = 0; i < rows * cols; i++) if (!forbidden.has(i)) candidates.push(i);
  // Fisher–Yates parcial
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  return candidates.slice(0, Math.min(count, candidates.length)).sort((a, b) => a - b);
}

// Retorna um vetor com -1 para mina ou o número de minas vizinhas.
export function computeValues(rows, cols, mines) {
  const mineSet = new Set(mines);
  const values = new Array(rows * cols).fill(0);
  for (let i = 0; i < values.length; i++) {
    if (mineSet.has(i)) {
      values[i] = -1;
    } else {
      values[i] = neighbors(i, rows, cols).filter((n) => mineSet.has(n)).length;
    }
  }
  return values;
}

// Revela a partir de idx: se for 0 propaga (flood fill) para os vizinhos.
// `isBlocked(i)` indica células que não devem ser abertas (já reveladas ou com bandeira).
// Retorna a lista de índices que devem ser revelados nesta jogada.
export function floodReveal(idx, rows, cols, values, isBlocked) {
  const toReveal = [];
  const seen = new Set([idx]);
  const queue = [idx];
  while (queue.length) {
    const cur = queue.shift();
    if (isBlocked(cur)) continue;
    toReveal.push(cur);
    if (values[cur] !== 0) continue;
    for (const n of neighbors(cur, rows, cols)) {
      if (!seen.has(n) && values[n] !== -1) {
        seen.add(n);
        queue.push(n);
      }
    }
  }
  return toReveal;
}

export function safeCellCount(rows, cols, mines) {
  return rows * cols - mines;
}

// Pontuação do modo solo: base da dificuldade + bônus por terminar rápido.
export function soloPoints(difficultyKey, seconds) {
  const d = DIFFICULTIES[difficultyKey];
  return d.basePoints + Math.max(0, d.timeLimit - seconds);
}
