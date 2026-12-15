import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

export default function App() {
  const [page, setPage] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [water, setWater] = useState(1250);
  const [message, setMessage] = useState('');
  const goal = 2000;
  const progress = Math.min(100, Math.round((water / goal) * 100));
  const isRegister = page === 'register';

  function Button({ title, onPress, secondary = false }) {
    return (
      <Pressable onPress={onPress} style={[styles.button, secondary && styles.secondary]}>
        <Text style={[styles.buttonText, secondary && styles.secondaryText]}>{title}</Text>
      </Pressable>
    );
  }

  function submit() {
    if (!email.includes('@') || password.length < 4) {
      setMessage('Digite um e-mail e uma senha para ver a demonstração.');
      return;
    }
    setMessage('');
    setPage(isRegister ? 'login' : 'home');
  }

  if (page === 'home') {
    return (
      <View style={styles.page}>
        <StatusBar barStyle="dark-content" />
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.brandRow}>
            <Text style={styles.drop}>●</Text>
            <Text style={styles.brand}>hydrates</Text>
            <Text style={styles.avatar}>W</Text>
          </View>
          <Text style={styles.eyebrow}>SEU RESUMO DE HOJE</Text>
          <Text style={styles.title}>Mais equilíbrio, um gole de cada vez.</Text>
          <Text style={styles.muted}>Cada gole conta. Continue no seu ritmo.</Text>

          <View style={styles.card}>
            <Text style={styles.label}>CONSUMO DE HOJE</Text>
            <View style={styles.stats}>
              <Text style={styles.amount}>{(water / 1000).toFixed(2).replace('.', ',')} L</Text>
              <Text style={styles.muted}>Meta: 2,00 L</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.progress, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.muted}>{progress}% da meta diária</Text>
            <Text style={styles.water}>💧  {water} ml registrados</Text>
          </View>

          <Text style={styles.section}>Registrar consumo</Text>
          <Text style={styles.muted}>Escolha uma quantidade para adicionar.</Text>
          <View style={styles.row}>
            {[150, 250, 350].map((amount) => (
              <Pressable
                key={amount}
                onPress={() => {
                  setWater((current) => current + amount);
                  setMessage(`+${amount} ml registrados!`);
                }}
                style={styles.amountButton}
              >
                <Text style={styles.amountAdd}>+{amount}</Text>
                <Text style={styles.smallMuted}>ml</Text>
              </Pressable>
            ))}
          </View>
          {message ? <Text style={styles.success}>{message}</Text> : null}
          <View style={styles.tip}>
            <Text style={styles.tipTitle}>Lembrete gentil</Text>
            <Text style={styles.muted}>Uma pausa para beber água pode fazer bem. Cuide de você. 🌿</Text>
          </View>
          <View style={styles.nav}>
            <Text style={styles.active}>◉ Hoje</Text>
            <Text style={styles.navText}>▤ Histórico</Text>
            <Text style={styles.navText}>⚙ Ajustes</Text>
          </View>
          <Button title="Voltar ao início" secondary onPress={() => { setPage('login'); setMessage(''); }} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.auth}>
        <View style={styles.brandRow}>
          <Text style={styles.drop}>●</Text>
          <Text style={styles.brand}>hydrates</Text>
        </View>
        <Text style={styles.eyebrow}>{isRegister ? 'SEU PRÓXIMO PASSO' : 'QUE BOM TER VOCÊ DE VOLTA'}</Text>
        <Text style={styles.title}>{isRegister ? 'Crie sua conta.' : 'Entre na sua conta.'}</Text>
        <Text style={styles.muted}>
          {isRegister ? 'Comece uma rotina de hidratação mais consciente.' : 'Acesse seu espaço e continue cuidando de você.'}
        </Text>

        <View style={styles.form}>
          {isRegister ? <><Text style={styles.label}>Nome</Text><TextInput style={styles.input} placeholder="Como podemos te chamar?" /></> : null}
          <Text style={styles.label}>E-mail</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="voce@exemplo.com"
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <Text style={styles.label}>Senha</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="Sua senha"
            secureTextEntry
          />
          {isRegister ? <><Text style={styles.label}>Confirme sua senha</Text><TextInput style={styles.input} placeholder="Digite novamente" secureTextEntry /></> : null}
          {message ? <Text style={styles.success}>{message}</Text> : null}
          <Button title={isRegister ? 'Criar conta' : 'Entrar'} onPress={submit} />
          <Pressable onPress={() => { setPage(isRegister ? 'login' : 'register'); setMessage(''); }}>
            <Text style={styles.link}>
              {isRegister ? 'Já tem conta? Voltar ao login' : 'Ainda não tem conta? Criar conta'}
            </Text>
          </Pressable>
        </View>
        <Text style={styles.demo}>DEMONSTRAÇÃO VISUAL • NÃO ENVIA DADOS À API</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f4f8f7' },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', padding: 24, paddingBottom: 40 },
  auth: { width: '100%', maxWidth: 520, alignSelf: 'center', padding: 24, paddingTop: 52, paddingBottom: 40 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 44 },
  drop: { width: 30, height: 30, borderRadius: 10, backgroundColor: '#d9f0eb', color: '#16877c', textAlign: 'center', textAlignVertical: 'center', fontSize: 18, overflow: 'hidden' },
  brand: { flex: 1, color: '#155c58', fontSize: 21, fontWeight: '800' },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#d9f0eb', color: '#16877c', textAlign: 'center', textAlignVertical: 'center', fontWeight: '800', overflow: 'hidden', paddingTop: 8 },
  eyebrow: { color: '#45a69a', fontSize: 10, fontWeight: '800', letterSpacing: 1.5, marginBottom: 10 },
  title: { color: '#173b3a', fontSize: 30, lineHeight: 37, fontWeight: '800' },
  muted: { color: '#718783', fontSize: 14, lineHeight: 21, marginTop: 8 },
  smallMuted: { color: '#718783', fontSize: 12, marginTop: 2 },
  form: { marginTop: 25, padding: 20, borderRadius: 18, borderWidth: 1, borderColor: '#e2ece9', backgroundColor: '#fff' },
  label: { color: '#355b56', fontSize: 12, fontWeight: '700', marginTop: 15, marginBottom: 7 },
  input: { height: 48, borderRadius: 10, borderWidth: 1, borderColor: '#dce9e5', backgroundColor: '#fbfdfc', paddingHorizontal: 13, color: '#173b3a' },
  button: { minHeight: 48, marginTop: 18, borderRadius: 10, backgroundColor: '#21877b', alignItems: 'center', justifyContent: 'center', padding: 12 },
  buttonText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  secondary: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#cfe2de' },
  secondaryText: { color: '#27746d' },
  link: { color: '#16877c', fontSize: 13, fontWeight: '700', textAlign: 'center', marginTop: 19 },
  demo: { marginTop: 24, textAlign: 'center', color: '#91a39f', fontSize: 9, letterSpacing: 1, fontWeight: '700' },
  card: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2ece9', borderRadius: 18, padding: 20, marginTop: 25 },
  stats: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 12 },
  amount: { color: '#173b3a', fontSize: 34, fontWeight: '800' },
  track: { height: 10, backgroundColor: '#e7f1ee', borderRadius: 6, marginTop: 16, overflow: 'hidden' },
  progress: { height: '100%', backgroundColor: '#29a693', borderRadius: 6 },
  water: { color: '#355b56', fontWeight: '700', backgroundColor: '#f4f8f7', borderRadius: 12, padding: 13, marginTop: 16 },
  section: { color: '#173b3a', fontSize: 19, fontWeight: '800', marginTop: 26 },
  row: { flexDirection: 'row', gap: 10, marginTop: 16 },
  amountButton: { flex: 1, alignItems: 'center', padding: 15, backgroundColor: '#fff', borderWidth: 1, borderColor: '#dce9e5', borderRadius: 14 },
  amountAdd: { color: '#16877c', fontSize: 18, fontWeight: '800' },
  success: { color: '#286e5a', backgroundColor: '#f1faf6', borderRadius: 8, padding: 10, fontSize: 12, marginTop: 12 },
  tip: { marginTop: 20, padding: 16, backgroundColor: '#eaf5f1', borderRadius: 14 },
  tipTitle: { color: '#236b61', fontWeight: '800' },
  nav: { flexDirection: 'row', justifyContent: 'space-around', borderTopWidth: 1, borderColor: '#e2ece9', marginTop: 28, paddingTop: 17 },
  active: { color: '#16877c', fontSize: 12, fontWeight: '800' },
  navText: { color: '#82938f', fontSize: 12, fontWeight: '600' },
});
