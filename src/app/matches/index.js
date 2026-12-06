// Lobby multiplayer: criar duelo, entrar em duelos abertos e acompanhar
// todas as minhas partidas (N partidas simultâneas) em tempo real.
import { useEffect, useState } from 'react';
import { Pressable, SectionList, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import {
  claimReward,
  createMatch,
  joinMatch,
  watchMyMatches,
  watchOpenMatches,
} from '../../services/matchService';
import { Button, Card, ErrorText, Screen, styles } from '../../components/ui';
import { colors } from '../../components/theme';

function statusOf(m, uid) {
  if (m.status === 'waiting') return { group: 'waiting', label: 'Aguardando oponente...' };
  if (m.status === 'playing')
    return m.turn === uid
      ? { group: 'myTurn', label: '🟢 Sua vez!' }
      : { group: 'theirTurn', label: '⏳ Vez do oponente' };
  const label = m.winner === 'draw' ? '🤝 Empate' : m.winner === uid ? '🏆 Vitória' : '💥 Derrota';
  return { group: 'finished', label };
}

const SECTIONS = [
  { key: 'myTurn', title: 'Sua vez' },
  { key: 'theirTurn', title: 'Vez do oponente' },
  { key: 'waiting', title: 'Aguardando oponente' },
  { key: 'open', title: 'Duelos abertos (entre e jogue!)' },
  { key: 'finished', title: 'Finalizadas' },
];

export default function MatchesScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [mine, setMine] = useState([]);
  const [open, setOpen] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => watchMyMatches(user.uid, setMine), [user.uid]);
  useEffect(() => watchOpenMatches(user.uid, setOpen), [user.uid]);

  // Resgata automaticamente recompensas de partidas finalizadas.
  useEffect(() => {
    mine
      .filter((m) => m.status === 'finished' && !m.claimed?.[user.uid])
      .forEach((m) => claimReward(m.id, user.uid).catch(() => {}));
  }, [mine, user.uid]);

  async function handleCreate() {
    setBusy(true);
    setError('');
    try {
      const ref = await createMatch(user);
      router.push(`/matches/${ref.id}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleJoin(id) {
    setError('');
    try {
      await joinMatch(id, user);
      router.push(`/matches/${id}`);
    } catch (e) {
      setError(e.message);
    }
  }

  const grouped = { myTurn: [], theirTurn: [], waiting: [], open, finished: [] };
  mine.forEach((m) => grouped[statusOf(m, user.uid).group].push(m));
  grouped.finished = grouped.finished.slice(0, 10);
  const sections = SECTIONS.map((s) => ({ ...s, data: grouped[s.key] })).filter((s) => s.data.length);

  return (
    <Screen>
      <Text style={[styles.subtitle, { marginBottom: 6 }]}>
        Duelo de Minas: tabuleiro compartilhado, um lance por vez. Quem pisar em uma mina perde! Se o
        tabuleiro for limpo, vence quem revelou mais células.
      </Text>
      <Button title="➕ Criar novo duelo" onPress={handleCreate} loading={busy} />
      <ErrorText>{error}</ErrorText>
      <SectionList
        sections={sections}
        keyExtractor={(m) => m.id}
        ListEmptyComponent={
          <Text style={[styles.subtitle, { textAlign: 'center', marginTop: 24 }]}>
            Nenhuma partida ainda. Crie um duelo e chame um amigo!
          </Text>
        }
        renderSectionHeader={({ section }) => (
          <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 14 }}>{section.title}</Text>
        )}
        renderItem={({ item, section }) => {
          const isOpen = section.key === 'open';
          const opponentId = item.players.find((p) => p !== user.uid);
          const opponentName = isOpen
            ? item.playerNames[item.createdBy]
            : opponentId
              ? item.playerNames[opponentId]
              : '—';
          return (
            <Pressable onPress={() => (isOpen ? handleJoin(item.id) : router.push(`/matches/${item.id}`))}>
              <Card style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.text, { fontWeight: '700' }]}>vs. {opponentName}</Text>
                  <Text style={styles.subtitle}>
                    {isOpen ? 'Toque para entrar' : statusOf(item, user.uid).label}
                  </Text>
                </View>
                {!isOpen && item.status !== 'waiting' && (
                  <Text style={{ color: colors.muted }}>
                    {item.counts?.[user.uid] ?? 0} × {item.counts?.[opponentId] ?? 0}
                  </Text>
                )}
              </Card>
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}
