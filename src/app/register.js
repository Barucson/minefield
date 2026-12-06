// Tela de cadastro: apenas nome (exibido no ranking), e-mail e senha.
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Button, ErrorText, Field, Screen } from '../components/ui';
import { authErrorMessage, register } from '../services/authService';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    setError('');
    if (name.trim().length < 2) return setError('Informe seu nome (mínimo 2 letras).');
    if (!email) return setError('Informe o e-mail.');
    if (password.length < 6) return setError('A senha precisa ter pelo menos 6 caracteres.');
    if (password !== confirm) return setError('As senhas não conferem.');
    setLoading(true);
    try {
      await register(name, email, password);
    } catch (e) {
      setError(authErrorMessage(e));
      setLoading(false);
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <Field label="Nome de jogador" value={name} onChangeText={setName} maxLength={20} placeholder="Como você aparece no ranking" />
          <Field
            label="E-mail"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="voce@exemplo.com"
          />
          <Field label="Senha" value={password} onChangeText={setPassword} secureTextEntry placeholder="mínimo 6 caracteres" />
          <Field label="Confirmar senha" value={confirm} onChangeText={setConfirm} secureTextEntry />
          <ErrorText>{error}</ErrorText>
          <Button title="Cadastrar" onPress={handleRegister} loading={loading} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
