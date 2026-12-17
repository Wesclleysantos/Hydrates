import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Beverage, DailyProgress } from '@hydrates/shared';
import ScreenLayout from '@/components/ScreenLayout';
import ActionButton from '@/components/ActionButton';
import Notice from '@/components/Notice';
import { useAuth } from '@/src/contexts/AuthContext';
import { hydrationService } from '@/src/services/hydration';
import { getApiErrorMessage } from '@hydrates/shared';

const formatMl = (amount: number) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(amount);

export default function TodayScreen() {
  const { user } = useAuth();
  const [beverages, setBeverages] = useState<Beverage[]>([]);
  const [progress, setProgress] = useState<DailyProgress | null>(null);
  const [beverageId, setBeverageId] = useState<number | null>(null);
  const [amount, setAmount] = useState('250');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showBeverages, setShowBeverages] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    try {
      const [availableBeverages, dailyProgress] = await Promise.all([
        hydrationService.listBeverages(),
        hydrationService.getDailyProgress(),
      ]);
      setBeverages(availableBeverages);
      setBeverageId((current) => availableBeverages.some((item) => item.id === current) ? current : (availableBeverages[0]?.id ?? null));
      setProgress(dailyProgress);
      setError('');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível carregar seu painel.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void loadDashboard(); }, [loadDashboard]));

  async function handleRegister() {
    setError('');
    setSuccess('');
    const quantity = Number(amount);
    if (!beverageId) return setError('Escolha uma bebida para registrar.');
    if (!Number.isSafeInteger(quantity) || quantity <= 0) return setError('Informe uma quantidade inteira maior que zero.');
    setIsSaving(true);
    try {
      const saved = await hydrationService.registerConsumption(beverageId, quantity);
      setSuccess(`Registramos ${formatMl(saved.quantidade_ml)} ml de ${saved.bebida}.`);
      setAmount('250');
      setProgress(await hydrationService.getDailyProgress());
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível registrar o consumo.'));
    } finally {
      setIsSaving(false);
    }
  }

  const selectedBeverage = beverages.find((item) => item.id === beverageId);
  const target = progress?.meta_ml ?? null;
  const consumed = progress?.consumido_ml ?? 0;
  const percent = progress?.progresso_percentual ?? 0;
  const progressWidth = Math.min(Math.max(percent, 0), 100);

  return (
    <ScreenLayout eyebrow="SEU DIA, NO SEU RITMO" title="Como está sua hidratação?" description={`Olá, ${user?.nome ?? ''}. Cada gole conta para o seu bem-estar.`}>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {success ? <Notice tone="success">{success}</Notice> : null}

      <View style={styles.progressCard}>
        <Text style={styles.kicker}>PROGRESSO DE HOJE</Text>
        <View style={styles.totalRow}><Text style={styles.total}>{isLoading ? '—' : formatMl(consumed)}</Text><Text style={styles.unit}>ml</Text></View>
        <View style={styles.track}><View style={[styles.fill, { width: `${target ? progressWidth : 0}%` }]} /></View>
        {target ? (
          <View style={styles.progressCaption}>
            <Text style={styles.caption}>{formatMl(Math.max(target - consumed, 0))} ml restantes</Text>
            <Text style={styles.percent}>{formatMl(percent)}%</Text>
          </View>
        ) : <Text style={styles.caption}>{isLoading ? 'Carregando progresso…' : 'Defina uma meta diária para acompanhar o progresso.'}</Text>}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Adicionar consumo</Text>
        <Text style={styles.fieldLabel}>Bebida</Text>
        <Pressable style={styles.select} onPress={() => setShowBeverages(true)} disabled={isLoading || beverages.length === 0} accessibilityRole="button">
          <Text style={styles.selectText}>{selectedBeverage?.nome ?? (isLoading ? 'Carregando…' : 'Selecione uma bebida')}</Text>
          <Text style={styles.selectArrow}>⌄</Text>
        </Pressable>
        <Text style={styles.fieldLabel}>Quantidade</Text>
        <View style={styles.amountRow}>
          <TextInput value={amount} onChangeText={setAmount} style={styles.amountInput} keyboardType="number-pad" inputMode="numeric" accessibilityLabel="Quantidade em mililitros" />
          <Text style={styles.amountUnit}>ml</Text>
        </View>
        <View style={styles.presets}>
          {[150, 250, 350].map((preset) => (
            <Pressable key={preset} style={[styles.preset, amount === String(preset) && styles.presetSelected]} onPress={() => setAmount(String(preset))}>
              <Text style={[styles.presetText, amount === String(preset) && styles.presetTextSelected]}>{preset} ml</Text>
            </Pressable>
          ))}
        </View>
        <ActionButton title="Registrar consumo" onPress={handleRegister} loading={isSaving} disabled={isLoading || !beverages.length} />
      </View>

      <Text style={styles.note}>O volume de hidratação considera o fator de cada bebida.</Text>

      <Modal visible={showBeverages} transparent animationType="fade" onRequestClose={() => setShowBeverages(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.cardTitle}>Escolha uma bebida</Text>
            <ScrollView style={styles.beverageList}>
              {beverages.map((item) => (
                <Pressable key={item.id} style={styles.beverageOption} onPress={() => { setBeverageId(item.id); setShowBeverages(false); }}>
                  <Text style={styles.beverageName}>{item.nome}</Text>
                  <Text style={styles.beverageFactor}>{Math.round(item.fator_hidratacao * 100)}% de hidratação</Text>
                </Pressable>
              ))}
            </ScrollView>
            <ActionButton title="Cancelar" secondary onPress={() => setShowBeverages(false)} />
          </View>
        </View>
      </Modal>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  progressCard: { marginTop: 26, padding: 23, borderRadius: 20, backgroundColor: '#21877b' },
  kicker: { color: '#c0e5dc', fontSize: 10, fontWeight: '700', letterSpacing: 1.7 },
  totalRow: { flexDirection: 'row', alignItems: 'baseline', gap: 7, marginTop: 20, marginBottom: 15 },
  total: { color: '#ffffff', fontSize: 48, fontWeight: '800', letterSpacing: -2 },
  unit: { color: '#c0e5dc', fontSize: 15, fontWeight: '600' },
  track: { height: 9, overflow: 'hidden', borderRadius: 999, backgroundColor: '#ffffff35' },
  fill: { height: '100%', borderRadius: 999, backgroundColor: '#c4f0df' },
  progressCaption: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 11 },
  caption: { marginTop: 11, color: '#e1f4ef', fontSize: 12 },
  percent: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  card: { marginTop: 18, padding: 21, borderWidth: 1, borderColor: '#e2ece9', borderRadius: 18, backgroundColor: '#ffffff' },
  cardTitle: { color: '#24504b', fontSize: 18, fontWeight: '700' },
  fieldLabel: { marginTop: 17, marginBottom: 7, color: '#355b56', fontSize: 12, fontWeight: '600' },
  select: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 13, borderWidth: 1, borderColor: '#dce9e5', borderRadius: 10, backgroundColor: '#fbfdfc' },
  selectText: { color: '#355b56', fontSize: 14 },
  selectArrow: { color: '#16877c', fontSize: 19 },
  amountRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#dce9e5', borderRadius: 10, backgroundColor: '#fbfdfc' },
  amountInput: { flex: 1, paddingHorizontal: 13, color: '#173b3a', fontSize: 16 },
  amountUnit: { paddingHorizontal: 14, color: '#82938f', fontSize: 13 },
  presets: { flexDirection: 'row', gap: 8, marginTop: 11 },
  preset: { flex: 1, alignItems: 'center', paddingVertical: 10, borderWidth: 1, borderColor: '#e2ece9', borderRadius: 10 },
  presetSelected: { borderColor: '#8bc8bc', backgroundColor: '#eef8f5' },
  presetText: { color: '#6c8480', fontSize: 12, fontWeight: '600' },
  presetTextSelected: { color: '#16877c' },
  note: { marginVertical: 16, color: '#82938f', fontSize: 12, textAlign: 'center' },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#142d2b99' },
  modalCard: { maxHeight: '80%', padding: 22, borderRadius: 20, backgroundColor: '#ffffff' },
  beverageList: { marginTop: 12 },
  beverageOption: { paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#edf2f0' },
  beverageName: { color: '#24504b', fontSize: 15, fontWeight: '600' },
  beverageFactor: { marginTop: 3, color: '#82938f', fontSize: 12 },
});
