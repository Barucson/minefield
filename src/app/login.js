// Tela de autenticação (login com e-mail e senha).
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { Button, ErrorText, Field, Screen, styles } from '../components/ui';
import { colors } from '../components/theme';
import { authErrorMessage, login } from '../services/authService';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setError('');
    if (!email || !password) return setError('Preencha e-mail e senha.');
    setLoading(true);
    try {
      await login(email, password); // o layout redireciona ao detectar o usuário
    } catch (e) {
      setError(authErrorMessage(e));
      setLoading(false);
    }
  }

  return (
    <Screen style={{ justifyContent: 'center' }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ alignItems: 'center', marginBottom: 32 }}>
          <Text style={{ fontSize: 64 }}>💣</Text>
          <Text style={styles.title}>Minefield Online</Text>
          <Text style={styles.subtitle}>Campo Minado solo e em duelo</Text>
        </View>
        <Field
          label="E-mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          placeholder="voce@exemplo.com"
        />
        <Field label="Senha" value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••" />
        <ErrorText>{error}</ErrorText>
        <Button title="Entrar" onPress={handleLogin} loading={loading} />
        <Link href="/register" style={{ color: colors.primary, textAlign: 'center', marginTop: 16, fontSize: 16 }}>
          Não tem conta? Cadastre-se
        </Link>
      </KeyboardAvoidingView>
    </Screen>
  );
}
