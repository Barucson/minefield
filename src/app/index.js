// Tela inicial (menu) após o login.
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { logout } from '../services/authService';
import { Button, Card, Screen, styles } from '../components/ui';
import { colors } from '../components/theme';

function Stat({ label, value }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800' }}>{value}</Text>
      <Text style={{ color: colors.muted, fontSize: 13 }}>{label}</Text>
    </View>
  );
}

export default function HomeScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const p = user.profile ?? {};

  return (
    <Screen>
      <Text style={styles.subtitle}>Olá,</Text>
      <Text style={[styles.title, { marginBottom: 12 }]}>{user.name} 👋</Text>

      <Card>
        <Text style={{ color: colors.muted, textAlign: 'center' }}>Pontuação total</Text>
        <Text style={{ color: colors.primary, fontSize: 44, fontWeight: '900', textAlign: 'center' }}>
          {p.score ?? 0}
        </Text>
        <View style={{ flexDirection: 'row', marginTop: 8 }}>
          <Stat label="Partidas" value={p.gamesPlayed ?? 0} />
          <Stat label="Vitórias" value={p.wins ?? 0} />
          <Stat label="Derrotas" value={p.losses ?? 0} />
        </View>
      </Card>

      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Button title="🎯  Jogar solo (vs. computador)" onPress={() => router.push('/solo')} />
        <Button title="⚔️  Duelos multiplayer" onPress={() => router.push('/matches')} />
        <Button title="🏆  Ranking" variant="secondary" onPress={() => router.push('/ranking')} />
      </View>
      <Button title="Sair" variant="danger" onPress={logout} />
    </Screen>
  );
}
