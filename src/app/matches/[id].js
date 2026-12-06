// Tela de uma partida multiplayer. O estado vem do Firestore em tempo real:
// quando o oponente joga, o tabuleiro é atualizado automaticamente.
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Board from '../../components/Board';
import { Button, Card, ErrorText, Screen, styles } from '../../components/ui';
import { colors } from '../../components/theme';
import { useAuth } from '../../context/AuthContext';
import { claimReward, leaveMatch, makeMove, watchMatch } from '../../services/matchService';
import { computeValues } from '../../game/minesweeper';

export default function MatchScreen() {
  const { id } = useLocalSearchParams();
  const { user } = useAuth();
  const router = useRouter();
  const [match, setMatch] = useState(undefined);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => watchMatch(id, setMatch), [id]);

  useEffect(() => {
    if (match?.status === 'finished' && !match.claimed?.[user.uid]) {
      claimReward(id, user.uid).catch(() => {});
    }
  }, [match, id, user.uid]);

  const opponentId = match?.players?.find((p) => p !== user.uid);

  const cells = useMemo(() => {
    if (!match) return [];
    const values = match.mines ? computeValues(match.rows, match.cols, match.mines) : null;
    const showMines = match.status === 'finished';
    return match.owners.map((owner, i) => {
      const isMine = values?.[i] === -1;
      const revealed = owner !== null || (showMines && isMine);
      return {
        state: revealed ? 'revealed' : 'hidden',
        value: values?.[i] ?? 0,
        exploded: match.explodedAt === i,
        tint: owner === null ? null : owner === user.uid ? colors.me : colors.opponent,
      };
    });
  }, [match, user.uid]);

  if (match === undefined) {
    return (
      <Screen style={{ justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </Screen>
    );
  }
  if (match === null) {
    return (
      <Screen style={{ justifyContent: 'center' }}>
        <Text style={[styles.text, { textAlign: 'center' }]}>Esta partida foi cancelada.</Text>
        <Button title="Voltar" onPress={() => router.back()} />
      </Screen>
    );
  }

  const myTurn = match.status === 'playing' && match.turn === user.uid;
  const myName = match.playerNames[user.uid];
  const oppName = opponentId ? match.playerNames[opponentId] : 'aguardando...';

  async function handlePress(i) {
    if (!myTurn || sending) return;
    setSending(true);
    setError('');
    try {
      await makeMove(id, user.uid, i);
    } catch (e) {
      setError(e.message);
    } finally {
      setSending(false);
    }
  }

  function handleLeave() {
    const waiting = match.status === 'waiting';
    Alert.alert(
      waiting ? 'Cancelar duelo?' : 'Desistir?',
      waiting ? 'O duelo será removido.' : 'Seu oponente vencerá a partida.',
      [
        { text: 'Não', style: 'cancel' },
        {
          text: 'Sim',
          style: 'destructive',
          onPress: async () => {
            await leaveMatch(id, user.uid);
            if (waiting) router.back();
          },
        },
      ]
    );
  }

  let banner;
  if (match.status === 'waiting') banner = '⏳ Aguardando um oponente entrar no duelo...';
  else if (match.status === 'playing') banner = myTurn ? '🟢 Sua vez! Escolha uma célula.' : `⏳ Vez de ${oppName}...`;
  else {
    const reason = { mine: 'pisou em uma mina', cleared: 'tabuleiro limpo', forfeit: 'desistência' }[match.endReason];
    const pts = match.rewards?.[user.uid] ?? 0;
    banner =
      match.winner === 'draw'
        ? `🤝 Empate (${reason}) · +${pts} pts`
        : match.winner === user.uid
          ? `🏆 Você venceu (${reason})! +${pts} pts`
          : `💥 Você perdeu (${reason}).`;
  }

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
        <PlayerTag name={`${myName} (você)`} count={match.counts?.[user.uid] ?? 0} color={colors.me} active={myTurn} />
        <PlayerTag
          name={oppName}
          count={match.counts?.[opponentId] ?? 0}
          color={colors.opponent}
          active={match.status === 'playing' && !myTurn}
        />
      </View>
      <Card style={{ alignItems: 'center', marginBottom: 10 }}>
        <Text style={[styles.text, { fontWeight: '800', textAlign: 'center' }]}>{banner}</Text>
      </Card>
      <Board
        rows={match.rows}
        cols={match.cols}
        cells={cells}
        onPress={handlePress}
        disabled={!myTurn || sending}
      />
      <ErrorText>{error}</ErrorText>
      <Text style={[styles.subtitle, { textAlign: 'center', marginTop: 6 }]}>
        💣 {match.mineCount} minas · células com borda azul são suas, laranja do oponente
      </Text>
      <View style={{ flex: 1 }} />
      {match.status !== 'finished' && (
        <Button title={match.status === 'waiting' ? 'Cancelar duelo' : 'Desistir'} variant="danger" onPress={handleLeave} />
      )}
    </Screen>
  );
}

function PlayerTag({ name, count, color, active }) {
  return (
    <View
      style={{
        flex: 1,
        marginHorizontal: 3,
        padding: 8,
        borderRadius: 10,
        backgroundColor: colors.surface,
        borderWidth: 2,
        borderColor: active ? color : 'transparent',
      }}
    >
      <Text style={{ color, fontWeight: '800' }} numberOfLines={1}>
        {name}
      </Text>
      <Text style={{ color: colors.muted }}>{count} células</Text>
    </View>
  );
}
