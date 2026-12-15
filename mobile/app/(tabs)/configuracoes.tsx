import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Linking, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Beverage, ReminderAgenda, UserHydrationSettings } from '@hydrates/shared';
import ScreenLayout from '@/components/ScreenLayout';
import AuthField from '@/components/AuthField';
import ActionButton from '@/components/ActionButton';
import Notice from '@/components/Notice';
import { useAuth } from '@/src/contexts/AuthContext';
import { hydrationService } from '@/src/services/hydration';
import { cancelHydrationReminders, getReminderPermission, scheduleHydrationReminders } from '@/src/services/reminders';
import { getApiErrorMessage } from '@hydrates/shared';

type ReminderForm = { lembretes_ativos: boolean; intervalo: string; inicio: string; fim: string };

const privacyPolicyUrl = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL?.trim();

function normalizeTime(value: string | number | null): string {
  if (value === null) return '';
  if (typeof value === 'number' || /^\d+(\.\d+)?$/.test(value)) {
    const seconds = (Number(value) % 86400 + 86400) % 86400;
    return `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')}`;
  }
  return value.slice(0, 5);
}

function toReminderForm(settings: UserHydrationSettings): ReminderForm {
  return {
    lembretes_ativos: settings.lembretes_ativos,
    intervalo: String(settings.intervalo_lembrete_minutos),
    inicio: normalizeTime(settings.horario_inicio),
    fim: normalizeTime(settings.horario_fim),
  };
}

function isWater(beverage: Beverage): boolean {
  return beverage.nome.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() === 'agua';
}

export default function SettingsScreen() {
  const { user, updateProfile, logout, deleteAccount } = useAuth();
  const [profile, setProfile] = useState({ nome: user?.nome ?? '', email: user?.email ?? '' });
  const [reminders, setReminders] = useState<ReminderForm | null>(null);
  const [agenda, setAgenda] = useState<ReminderAgenda | null>(null);
  const [beverages, setBeverages] = useState<Beverage[]>([]);
  const [newName, setNewName] = useState('');
  const [newFactor, setNewFactor] = useState('0.9');
  const [pendingRemoval, setPendingRemoval] = useState<Beverage | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [deletionPassword, setDeletionPassword] = useState('');
  const [deletionError, setDeletionError] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function confirmDeleteAccount() {
    setDeletionError('');
    if (!deletionPassword) {
      setDeletionError('Informe sua senha atual para confirmar a exclusão.');
      return;
    }
    setIsDeletingAccount(true);
    try {
      await deleteAccount(deletionPassword);
      setShowDeleteAccount(false);
      router.replace({ pathname: '/(auth)/login', params: { deleted: '1' } });
    } catch (requestError) {
      setDeletionError(getApiErrorMessage(requestError, 'Não foi possível excluir sua conta. Tente novamente.'));
    } finally {
      setIsDeletingAccount(false);
    }
  }

  useEffect(() => setProfile({ nome: user?.nome ?? '', email: user?.email ?? '' }), [user?.nome, user?.email]);

  async function loadSettings() {
    setIsLoading(true);
    try {
      const [currentSettings, currentAgenda, currentBeverages] = await Promise.all([
        hydrationService.getHydrationSettings(),
        hydrationService.getReminderAgenda(),
        hydrationService.listBeverages(),
      ]);
      setReminders(toReminderForm(currentSettings));
      setAgenda(currentAgenda);
      setBeverages(currentBeverages);
      setError('');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível carregar suas configurações.'));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => { void loadSettings(); }, []);

  async function saveProfile() {
    setError('');
    setSuccess('');
    if (!profile.nome.trim()) return setError('Informe seu nome.');
    setIsSavingProfile(true);
    try {
      await updateProfile({ nome: profile.nome.trim(), email: profile.email.trim() });
      setSuccess('Seu perfil foi atualizado.');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível atualizar seu perfil.'));
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function saveReminders() {
    if (!reminders) return;
    setError('');
    setSuccess('');
    const interval = Number(reminders.intervalo);
    if (!Number.isSafeInteger(interval) || interval <= 0) return setError('O intervalo deve ser um número inteiro maior que zero.');
    if (Boolean(reminders.inicio) !== Boolean(reminders.fim)) return setError('Informe os horários de início e fim juntos, ou deixe os dois vazios.');
    if (reminders.inicio && reminders.inicio >= reminders.fim) return setError('O horário de início deve ser anterior ao horário de fim.');
    setIsSaving(true);
    let preferencesSaved = false;
    try {
      const saved = await hydrationService.updateHydrationSettings({
        lembretes_ativos: reminders.lembretes_ativos,
        intervalo_lembrete_minutos: interval,
        horario_inicio: reminders.inicio || null,
        horario_fim: reminders.fim || null,
      });
      preferencesSaved = true;
      setReminders(toReminderForm(saved));
      const nextAgenda = await hydrationService.getReminderAgenda();
      setAgenda(nextAgenda);
      if (!saved.lembretes_ativos) {
        await cancelHydrationReminders();
        setSuccess('Preferências salvas. Os lembretes foram desativados neste dispositivo.');
      } else if (nextAgenda.horarios.length === 0) {
        await cancelHydrationReminders();
        setSuccess('Preferências salvas. Informe uma janela de horários para agendar lembretes.');
      } else if (Platform.OS === 'web') {
        setSuccess('Preferências salvas. Notificações locais estão disponíveis no app Android/iOS.');
      } else if (await getReminderPermission()) {
        const count = await scheduleHydrationReminders(nextAgenda.horarios);
        setSuccess(`${count} lembretes diários foram agendados neste dispositivo.`);
      } else {
        await cancelHydrationReminders();
        setError('Preferências salvas, mas a permissão de notificações foi negada neste dispositivo.');
      }
    } catch (requestError) {
      setError(preferencesSaved
        ? getApiErrorMessage(requestError, 'Preferências salvas, mas não foi possível atualizar os lembretes neste dispositivo.')
        : getApiErrorMessage(requestError, 'Não foi possível salvar suas preferências.'));
    } finally {
      setIsSaving(false);
    }
  }

  async function addBeverage() {
    setError('');
    setSuccess('');
    const factor = Number(newFactor.replace(',', '.'));
    if (!newName.trim()) return setError('Informe o nome da bebida.');
    if (!Number.isFinite(factor) || factor < 0.01 || factor > 1) return setError('O fator de hidratação deve estar entre 0,01 e 1,00.');
    setIsAdding(true);
    try {
      await hydrationService.createBeverage(newName.trim(), factor);
      setNewName('');
      setSuccess('Bebida adicionada à sua lista.');
      setBeverages(await hydrationService.listBeverages());
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível adicionar a bebida.'));
    } finally {
      setIsAdding(false);
    }
  }

  async function removeBeverage() {
    if (!pendingRemoval || isWater(pendingRemoval)) return;
    setIsRemoving(true);
    setError('');
    setSuccess('');
    try {
      const removedName = pendingRemoval.nome;
      await hydrationService.removeBeverage(pendingRemoval.id);
      setBeverages((current) => current.filter((item) => item.id !== pendingRemoval.id));
      setPendingRemoval(null);
      setSuccess(`${removedName} foi removida da sua lista. Os registros anteriores foram mantidos.`);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível remover a bebida.'));
      setPendingRemoval(null);
    } finally {
      setIsRemoving(false);
    }
  }

  return (
    <ScreenLayout eyebrow="PREFERÊNCIAS" title="Do seu jeito." description="Ajuste sua rotina de hidratação e consulte as informações da conta.">
      {error ? <Notice tone="error">{error}</Notice> : null}
      {success ? <Notice tone="success">{success}</Notice> : null}
      {isLoading ? <Text style={styles.loading}>Carregando configurações…</Text> : null}

      <View style={styles.card}>
        <Text style={styles.kicker}>SEU PERFIL</Text>
        <Text style={styles.cardTitle}>Conta</Text>
        <AuthField label="Nome" value={profile.nome} onChangeText={(nome) => setProfile((current) => ({ ...current, nome }))} autoComplete="name" textContentType="name" maxLength={100} />
        <AuthField label="E-mail" value={profile.email} onChangeText={(email) => setProfile((current) => ({ ...current, email }))} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" maxLength={255} />
        <ActionButton title="Salvar perfil" onPress={saveProfile} loading={isSavingProfile} />
      </View>

      <View style={styles.card}>
        <Text style={styles.kicker}>ROTINA DE HIDRATAÇÃO</Text>
        <Text style={styles.cardTitle}>Lembretes</Text>
        <Pressable style={styles.toggleRow} onPress={() => setReminders((current) => current ? { ...current, lembretes_ativos: !current.lembretes_ativos } : current)} accessibilityRole="switch" accessibilityState={{ checked: reminders?.lembretes_ativos ?? false }}>
          <View style={styles.toggleCopy}><Text style={styles.fieldLabel}>Ativar lembretes</Text><Text style={styles.helper}>Configure uma agenda de sugestões de hidratação.</Text></View>
          <View style={[styles.toggleTrack, reminders?.lembretes_ativos && styles.toggleOn]}><View style={[styles.toggleThumb, reminders?.lembretes_ativos && styles.thumbOn]} /></View>
        </Pressable>
        <Text style={styles.fieldLabel}>Intervalo entre lembretes</Text>
        <View style={styles.inputRow}><TextInput value={reminders?.intervalo ?? ''} onChangeText={(intervalo) => setReminders((current) => current ? { ...current, intervalo } : current)} keyboardType="number-pad" inputMode="numeric" style={styles.input} accessibilityLabel="Intervalo entre lembretes em minutos" /><Text style={styles.unit}>minutos</Text></View>
        <Text style={styles.fieldLabel}>Janela de lembretes</Text>
        <View style={styles.timeRow}>
          <TextInput value={reminders?.inicio ?? ''} onChangeText={(inicio) => setReminders((current) => current ? { ...current, inicio } : current)} placeholder="08:00" style={styles.timeInput} accessibilityLabel="Início da janela, formato hora e minuto" />
          <Text style={styles.timeSeparator}>até</Text>
          <TextInput value={reminders?.fim ?? ''} onChangeText={(fim) => setReminders((current) => current ? { ...current, fim } : current)} placeholder="20:00" style={styles.timeInput} accessibilityLabel="Fim da janela, formato hora e minuto" />
        </View>
        <Text style={styles.helper}>Informe os dois horários no formato HH:MM ou deixe ambos vazios.</Text>
        <ActionButton title="Salvar lembretes" onPress={saveReminders} loading={isSaving} disabled={isLoading || !reminders} />
        {agenda?.horarios.length ? <Text style={styles.agenda}>Próximos horários: {agenda.horarios.slice(0, 6).join(' · ')}{agenda.horarios.length > 6 ? ' · …' : ''}</Text> : null}
        <Text style={styles.helper}>No app móvel, os lembretes são agendados neste dispositivo e podem chegar com o Hydrates fechado. A permissão do sistema é necessária.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.kicker}>SUA LISTA DE CONSUMO</Text>
        <Text style={styles.cardTitle}>Gerenciar bebidas</Text>
        <AuthField label="Nome da bebida" value={newName} onChangeText={setNewName} placeholder="Ex.: Água de coco" maxLength={80} />
        <Text style={styles.fieldLabel}>Fator de hidratação (0,01 a 1,00)</Text>
        <TextInput value={newFactor} onChangeText={setNewFactor} keyboardType="decimal-pad" inputMode="decimal" style={styles.inputBox} accessibilityLabel="Fator de hidratação" />
        <ActionButton title="Adicionar à minha lista" onPress={addBeverage} loading={isAdding} />
        <Text style={[styles.fieldLabel, styles.beveragesHeading]}>Bebidas disponíveis · {beverages.length}</Text>
        {beverages.map((beverage) => (
          <View key={beverage.id} style={styles.beverageRow}>
            <View style={styles.beverageInfo}><Text style={styles.beverageName}>{beverage.nome}</Text><Text style={styles.helper}>{beverage.usuario_id ? 'Adicionada por você' : 'Do catálogo'} · {Math.round(beverage.fator_hidratacao * 100)}% de hidratação</Text></View>
            {isWater(beverage) ? <Text style={styles.protected}>Protegida</Text> : <Pressable onPress={() => setPendingRemoval(beverage)} accessibilityRole="button"><Text style={styles.removeText}>Remover</Text></Pressable>}
          </View>
        ))}
        <Text style={styles.helper}>Água não pode ser removida. Os registros anteriores são mantidos.</Text>
      </View>

      <ActionButton title="Sair da conta" secondary onPress={() => { void logout(); }} />
      <ActionButton title="Excluir minha conta" danger onPress={() => { setDeletionPassword(''); setDeletionError(''); setShowDeleteAccount(true); }} />
      <View style={styles.privacyCard}>
        <Text style={styles.kicker}>PRIVACIDADE</Text>
        <Text style={styles.cardTitle}>Seus dados</Text>
        <Text style={styles.helper}>Consulte como os dados da conta e do seu histórico são tratados.</Text>
        {privacyPolicyUrl ? (
          <Pressable style={styles.privacyLink} onPress={() => { void Linking.openURL(privacyPolicyUrl).catch(() => setError('Não foi possível abrir a política de privacidade.')); }} accessibilityRole="link">
            <Text style={styles.privacyLinkText}>Ler política de privacidade</Text>
          </Pressable>
        ) : <Text style={styles.helper}>O link da política será configurado antes da publicação.</Text>}
      </View>

      <Modal visible={pendingRemoval !== null} transparent animationType="fade" onRequestClose={() => setPendingRemoval(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmCard}>
            <Text style={styles.cardTitle}>Remover bebida?</Text>
            <Text style={styles.description}>Remover {pendingRemoval?.nome} da sua lista? Os registros anteriores serão mantidos.</Text>
            <ActionButton title="Remover bebida" onPress={() => { void removeBeverage(); }} loading={isRemoving} />
            <ActionButton title="Cancelar" secondary onPress={() => setPendingRemoval(null)} />
          </View>
        </View>
      </Modal>

      <Modal visible={showDeleteAccount} transparent animationType="fade" onRequestClose={() => setShowDeleteAccount(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmCard}>
            <Text style={styles.cardTitle}>Excluir sua conta?</Text>
            <Text style={styles.description}>Essa ação apaga sua conta e os registros de hidratação associados. Não é possível desfazer. Confirme com sua senha atual.</Text>
            {deletionError ? <Notice tone="error">{deletionError}</Notice> : null}
            <AuthField label="Senha atual" value={deletionPassword} onChangeText={setDeletionPassword} autoCapitalize="none" autoComplete="current-password" textContentType="password" secureTextEntry />
            <ActionButton title="Excluir conta permanentemente" danger onPress={() => { void confirmDeleteAccount(); }} loading={isDeletingAccount} />
            <ActionButton title="Cancelar" secondary onPress={() => setShowDeleteAccount(false)} disabled={isDeletingAccount} />
          </View>
        </View>
      </Modal>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: 20, color: '#82938f', fontSize: 12 },
  card: { marginTop: 20, padding: 19, borderWidth: 1, borderColor: '#e2ece9', borderRadius: 18, backgroundColor: '#ffffff' },
  privacyCard: { marginTop: 18, padding: 19, borderWidth: 1, borderColor: '#e2ece9', borderRadius: 18, backgroundColor: '#ffffff' },
  kicker: { color: '#45a69a', fontSize: 10, fontWeight: '700', letterSpacing: 1.6 },
  cardTitle: { marginTop: 9, color: '#24504b', fontSize: 18, fontWeight: '700' },
  fieldLabel: { marginTop: 17, marginBottom: 7, color: '#355b56', fontSize: 12, fontWeight: '600' },
  helper: { marginTop: 6, color: '#82938f', fontSize: 11, lineHeight: 17 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 8 },
  toggleCopy: { flex: 1 },
  toggleTrack: { width: 46, height: 27, justifyContent: 'center', paddingHorizontal: 3, borderRadius: 999, backgroundColor: '#cbd8d4' },
  toggleOn: { backgroundColor: '#55b4a7' },
  toggleThumb: { width: 21, height: 21, borderRadius: 11, backgroundColor: '#ffffff' },
  thumbOn: { alignSelf: 'flex-end' },
  inputRow: { minHeight: 47, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#dce9e5', borderRadius: 10, backgroundColor: '#fbfdfc' },
  input: { flex: 1, paddingHorizontal: 12, color: '#173b3a', fontSize: 14 },
  unit: { paddingHorizontal: 12, color: '#82938f', fontSize: 11 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  timeInput: { flex: 1, minHeight: 45, paddingHorizontal: 12, borderWidth: 1, borderColor: '#dce9e5', borderRadius: 10, color: '#173b3a', backgroundColor: '#fbfdfc', textAlign: 'center' },
  timeSeparator: { color: '#82938f', fontSize: 11 },
  agenda: { marginTop: 13, color: '#16877c', fontSize: 11, lineHeight: 17 },
  inputBox: { minHeight: 46, paddingHorizontal: 12, borderWidth: 1, borderColor: '#dce9e5', borderRadius: 10, color: '#173b3a', backgroundColor: '#fbfdfc' },
  beveragesHeading: { marginTop: 24 },
  beverageRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#edf2f0' },
  beverageInfo: { flex: 1 },
  beverageName: { color: '#355b56', fontSize: 13, fontWeight: '600' },
  protected: { color: '#82938f', fontSize: 10, fontWeight: '600' },
  privacyLink: { alignSelf: 'flex-start', marginTop: 14, paddingVertical: 5 },
  privacyLinkText: { color: '#16877c', fontSize: 13, fontWeight: '700' },
  removeText: { color: '#b94a46', fontSize: 11, fontWeight: '700' },
  description: { marginTop: 8, color: '#718783', fontSize: 13, lineHeight: 19 },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#142d2b99' },
  confirmCard: { padding: 22, borderRadius: 20, backgroundColor: '#ffffff' },
});
