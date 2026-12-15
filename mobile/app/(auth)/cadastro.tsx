import { useState } from 'react';
import { Link, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ScreenLayout from '@/components/ScreenLayout';
import AuthField from '@/components/AuthField';
import { useAuth } from '@/src/contexts/AuthContext';
import { getApiErrorMessage } from '@hydrates/shared';

type Fields = { nome: string; email: string; senha: string; confirmacao: string };
type FieldErrors = Partial<Record<keyof Fields, string>>;

export default function RegisterScreen() {
  const { register } = useAuth();
  const [fields, setFields] = useState<Fields>({ nome: '', email: '', senha: '', confirmacao: '' });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function updateField(field: keyof Fields, value: string) {
    setFields((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setError('');
  }

  async function handleSubmit() {
    setError('');
    const nextErrors: FieldErrors = {};
    if (!fields.nome.trim()) nextErrors.nome = 'Informe seu nome.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) nextErrors.email = 'Informe um e-mail válido.';
    if (fields.senha.length < 8) nextErrors.senha = 'A senha precisa ter pelo menos 8 caracteres.';
    if (fields.senha !== fields.confirmacao) nextErrors.confirmacao = 'As senhas não coincidem.';
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setLoading(true);
    try {
      await register(fields.nome.trim(), fields.email.trim(), fields.senha);
      router.replace('/(auth)/login?registered=1');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível criar sua conta. Tente novamente.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScreenLayout eyebrow="SEU PRÓXIMO PASSO" title="Crie sua conta." description="Comece uma rotina de hidratação mais consciente.">
      <View style={styles.form}>
        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
        <AuthField label="Nome" value={fields.nome} onChangeText={(value) => updateField('nome', value)} autoComplete="name" textContentType="name" placeholder="Como podemos te chamar?" maxLength={100} error={fieldErrors.nome} />
        <AuthField label="E-mail" value={fields.email} onChangeText={(value) => updateField('email', value)} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" placeholder="voce@exemplo.com" maxLength={255} error={fieldErrors.email} />
        <AuthField label="Senha" value={fields.senha} onChangeText={(value) => updateField('senha', value)} autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" placeholder="Pelo menos 8 caracteres" secureTextEntry error={fieldErrors.senha} />
        <AuthField label="Confirme sua senha" value={fields.confirmacao} onChangeText={(value) => updateField('confirmacao', value)} autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" placeholder="Digite a senha novamente" secureTextEntry error={fieldErrors.confirmacao} />
        <Pressable style={({ pressed }) => [styles.button, (loading || pressed) && styles.buttonDim]} onPress={handleSubmit} disabled={loading} accessibilityRole="button">
          <Text style={styles.buttonText}>{loading ? 'Criando conta...' : 'Criar conta'}</Text>
        </Pressable>
        <View style={styles.footer}>
          <Text style={styles.footerText}>Já tem uma conta?</Text>
          <Link href="/(auth)/login" asChild><Pressable><Text style={styles.link}>Voltar ao login</Text></Pressable></Link>
        </View>
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  form: { marginTop: 24, padding: 22, borderWidth: 1, borderColor: '#e2ece9', borderRadius: 18, backgroundColor: '#ffffff' },
  error: { padding: 12, borderRadius: 9, color: '#963b37', backgroundColor: '#fff7f6', fontSize: 13 },
  button: { minHeight: 50, marginTop: 22, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: '#21877b' },
  buttonDim: { opacity: 0.7 },
  buttonText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 5, marginTop: 20 },
  footerText: { color: '#7d918c', fontSize: 13 },
  link: { color: '#16877c', fontSize: 13, fontWeight: '700' },
});
