// Tela de ranking: 4 jogadores acima, o jogador atual e 4 abaixo.
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { fetchRankingWindow } from '../services/rankingService';
import { ErrorText, Screen, styles } from '../components/ui';
import { colors } from '../components/theme';

const MEDALS = { 1: '🥇', 2: '🥈', 3: '🥉' };

export default function RankingScreen() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await fetchRankingWindow(user.uid));
    } catch (e) {
      console.warn(e);
      setError('Não foi possível carregar o ranking.');
    }
  }, [user.uid]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (!data && !error) {
    return (
      <Screen style={{ justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </Screen>
    );
  }

  return (
    <Screen>
      {data && (
        <Text style={[styles.subtitle, { marginBottom: 10, textAlign: 'center' }]}>
          Você está em {data.myPosition}º de {data.total} jogadores
        </Text>
      )}
      <ErrorText>{error}</ErrorText>
      <View style={rowStyle(false, true)}>
        <Text style={[headerText, { width: 56 }]}>#</Text>
        <Text style={[headerText, { flex: 1 }]}>Jogador</Text>
        <Text style={[headerText, { width: 80, textAlign: 'right' }]}>Pontos</Text>
      </View>
      <FlatList
        data={data?.entries ?? []}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />}
        renderItem={({ item }) => (
          <View style={rowStyle(item.isMe)}>
            <Text style={[cellText(item.isMe), { width: 56 }]}>
              {MEDALS[item.position] ?? ''} {item.position}º
            </Text>
            <Text style={[cellText(item.isMe), { flex: 1 }]} numberOfLines={1}>
              {item.name}
              {item.isMe ? ' (você)' : ''}
            </Text>
            <Text style={[cellText(item.isMe), { width: 80, textAlign: 'right', fontWeight: '800' }]}>
              {item.score}
            </Text>
          </View>
        )}
      />
    </Screen>
  );
}

const headerText = { color: colors.muted, fontWeight: '700' };
const cellText = (me) => ({ color: me ? '#fff' : colors.text, fontSize: 16 });
const rowStyle = (me, header) => ({
  flexDirection: 'row',
  alignItems: 'center',
  paddingVertical: header ? 6 : 14,
  paddingHorizontal: 12,
  marginVertical: header ? 0 : 3,
  borderRadius: 10,
  backgroundColor: header ? 'transparent' : me ? colors.me : colors.surface,
});
