// Modo single-player: o jogador desafia o computador, que esconde as minas.
// Vencer = revelar todas as células seguras. Pontos = base + bônus de tempo.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Board from '../components/Board';
import { Button, Card, Screen, styles } from '../components/ui';
import { colors } from '../components/theme';
import { useAuth } from '../context/AuthContext';
import { saveSoloResult } from '../services/soloService';
import {
  DIFFICULTIES,
  computeValues,
  floodReveal,
  placeMines,
  safeCellCount,
  soloPoints,
} from '../game/minesweeper';

function newGame(diff) {
  const n = diff.rows * diff.cols;
  return {
    diff,
    values: null, // gerado no 1º clique
    revealed: new Array(n).fill(false),
    flagged: new Array(n).fill(false),
    status: 'ready', // ready | playing | won | lost
    exploded: null,
    startedAt: null,
    endedAt: null,
  };
}

export default function SoloScreen() {
  const { user } = useAuth();
  const [game, setGame] = useState(null);
  const [flagMode, setFlagMode] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [saveState, setSaveState] = useState(null); // null | saving | saved | error
  const savedRef = useRef(false);

  // Cronômetro
  useEffect(() => {
    if (game?.status !== 'playing') return undefined;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [game?.status]);

  const seconds = game?.startedAt
    ? Math.floor(((game.endedAt ?? now) - game.startedAt) / 1000)
    : 0;

  // Ao terminar, grava o resultado no Firestore (uma única vez).
  useEffect(() => {
    if (!game || (game.status !== 'won' && game.status !== 'lost') || savedRef.current) return;
    savedRef.current = true;
    const secs = Math.floor((game.endedAt - game.startedAt) / 1000);
    setSaveState('saving');
    saveSoloResult(user.uid, {
      difficulty: game.diff.key,
      won: game.status === 'won',
      seconds: secs,
      points: soloPoints(game.diff.key, secs),
    })
      .then(() => setSaveState('saved'))
      .catch(() => setSaveState('error'));
  }, [game, user.uid]);

  function start(diff) {
    savedRef.current = false;
    setSaveState(null);
    setFlagMode(false);
    setGame(newGame(diff));
  }

  function toggleFlag(i) {
    setGame((g) => {
      if (g.status === 'won' || g.status === 'lost' || g.revealed[i]) return g;
      const flagged = [...g.flagged];
      flagged[i] = !flagged[i];
      return { ...g, flagged };
    });
  }

  function reveal(i) {
    if (flagMode) return toggleFlag(i);
    setGame((g) => {
      if (g.status === 'won' || g.status === 'lost' || g.revealed[i] || g.flagged[i]) return g;
      const { rows, cols, mines } = g.diff;
      let { values, startedAt, status } = g;
      if (!values) {
        values = computeValues(rows, cols, placeMines(rows, cols, mines, i));
        startedAt = Date.now();
        status = 'playing';
      }
      const revealed = [...g.revealed];

      if (values[i] === -1) {
        values.forEach((v, idx) => v === -1 && (revealed[idx] = true));
        return { ...g, values, revealed, startedAt, status: 'lost', exploded: i, endedAt: Date.now() };
      }

      floodReveal(i, rows, cols, values, (idx) => revealed[idx] || g.flagged[idx]).forEach(
        (idx) => (revealed[idx] = true)
      );
      const count = revealed.filter(Boolean).length;
      const won = count >= safeCellCount(rows, cols, mines);
      return {
        ...g,
        values,
        revealed,
        startedAt,
        status: won ? 'won' : status,
        endedAt: won ? Date.now() : null,
      };
    });
  }

  const cells = useMemo(() => {
    if (!game) return [];
    return game.revealed.map((rev, i) => ({
      state: rev ? 'revealed' : game.flagged[i] ? 'flag' : 'hidden',
      value: game.values?.[i] ?? 0,
      exploded: game.exploded === i,
    }));
  }, [game]);

  if (!game) {
    return (
      <Screen>
        <Text style={[styles.title, { fontSize: 22, marginBottom: 4 }]}>Escolha a dificuldade</Text>
        <Text style={[styles.subtitle, { marginBottom: 12 }]}>
          O computador esconde as minas. Revele todas as células seguras para vencer e pontuar.
        </Text>
        {Object.values(DIFFICULTIES).map((d) => (
          <Pressable key={d.key} onPress={() => start(d)}>
            <Card>
              <Text style={[styles.text, { fontWeight: '800', fontSize: 18 }]}>{d.label}</Text>
              <Text style={styles.subtitle}>
                {d.cols}×{d.rows} · {d.mines} minas · {d.basePoints} pts + bônus de tempo (até {d.timeLimit})
              </Text>
            </Card>
          </Pressable>
        ))}
        <Text style={[styles.subtitle, { marginTop: 12 }]}>
          Dica: toque para revelar, segure para marcar uma bandeira 🚩.
        </Text>
      </Screen>
    );
  }

  const flags = game.flagged.filter(Boolean).length;
  const finished = game.status === 'won' || game.status === 'lost';
  const points = soloPoints(game.diff.key, seconds);

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
        <Text style={styles.text}>💣 {game.diff.mines - flags}</Text>
        <Text style={styles.text}>{game.diff.label}</Text>
        <Text style={styles.text}>⏱ {seconds}s</Text>
      </View>

      <Board
        rows={game.diff.rows}
        cols={game.diff.cols}
        cells={cells}
        onPress={reveal}
        onLongPress={toggleFlag}
        disabled={finished}
      />

      {finished ? (
        <Card style={{ marginTop: 12, alignItems: 'center' }}>
          <Text style={{ fontSize: 22, fontWeight: '900', color: game.status === 'won' ? colors.primary : colors.danger }}>
            {game.status === 'won' ? `🎉 Você venceu! +${points} pts` : '💥 Boom! O computador venceu.'}
          </Text>
          <Text style={styles.subtitle}>
            {saveState === 'saving' && 'Salvando resultado...'}
            {saveState === 'saved' && 'Resultado salvo no ranking.'}
            {saveState === 'error' && 'Falha ao salvar o resultado.'}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            <Button title="Jogar de novo" onPress={() => start(game.diff)} />
            <Button title="Dificuldade" variant="secondary" onPress={() => setGame(null)} />
          </View>
        </Card>
      ) : (
        <Button
          title={flagMode ? '🚩 Modo bandeira: LIGADO' : '👆 Modo revelar (toque p/ trocar)'}
          variant={flagMode ? 'danger' : 'secondary'}
          onPress={() => setFlagMode((f) => !f)}
          style={{ marginTop: 12 }}
        />
      )}
    </Screen>
  );
}
