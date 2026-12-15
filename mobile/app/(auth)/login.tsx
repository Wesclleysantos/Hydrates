import { useState } from 'react';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ScreenLayout from '@/components/ScreenLayout';
import AuthField from '@/components/AuthField';
import { useAuth } from '@/src/contexts/AuthContext';
import { getApiErrorMessage } from '@hydrates/shared';

export default function LoginScreen() {
  const { login } = useAuth();
  const params = useLocalSearchParams<{ registered?: string; deleted?: string }>();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), senha);
      router.replace('/(tabs)');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível entrar. Tente novamente.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScreenLayout eyebrow="QUE BOM TER VOCÊ DE VOLTA" title="Entre na sua conta." description="Acesse seu espaço e continue cuidando de você.">
      <View style={styles.form}>
        {params.registered === '1' ? <Text style={styles.success} accessibilityRole="alert">Cadastro realizado. Entre com seu e-mail e senha.</Text> : null}
        {params.deleted === '1' ? <Text style={styles.success} accessibilityRole="alert">Sua conta e os dados associados foram excluídos.</Text> : null}
        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
        <AuthField label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" placeholder="voce@exemplo.com" maxLength={255} returnKeyType="next" />
        <AuthField label="Senha" value={senha} onChangeText={setSenha} autoCapitalize="none" autoComplete="current-password" textContentType="password" placeholder="Sua senha" secureTextEntry returnKeyType="done" onSubmitEditing={handleSubmit} />
        <Pressable style={({ pressed }) => [styles.button, (loading || pressed) && styles.buttonDim]} onPress={handleSubmit} disabled={loading} accessibilityRole="button">
          <Text style={styles.buttonText}>{loading ? 'Entrando...' : 'Entrar'}</Text>
        </Pressable>
        <View style={styles.footer}>
          <Text style={styles.footerText}>Ainda não tem uma conta?</Text>
          <Link href="/(auth)/cadastro" asChild><Pressable><Text style={styles.link}>Criar conta</Text></Pressable></Link>
        </View>
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  form: { marginTop: 24, padding: 22, borderWidth: 1, borderColor: '#e2ece9', borderRadius: 18, backgroundColor: '#ffffff' },
  error: { padding: 12, borderRadius: 9, color: '#963b37', backgroundColor: '#fff7f6', fontSize: 13 },
  success: { padding: 12, borderRadius: 9, color: '#286e5a', backgroundColor: '#f1faf6', fontSize: 13 },
  button: { minHeight: 50, marginTop: 22, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: '#21877b' },
  buttonDim: { opacity: 0.7 },
  buttonText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 5, marginTop: 20 },
  footerText: { color: '#7d918c', fontSize: 13 },
  link: { color: '#16877c', fontSize: 13, fontWeight: '700' },
});
