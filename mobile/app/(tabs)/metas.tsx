import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { DailyProgress } from '@hydrates/shared';
import ScreenLayout from '@/components/ScreenLayout';
import ActionButton from '@/components/ActionButton';
import Notice from '@/components/Notice';
import { hydrationService } from '@/src/services/hydration';
import { getApiErrorMessage } from '@hydrates/shared';

const formatMl = (amount: number) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(amount);

export default function GoalsScreen() {
  const [progress, setProgress] = useState<DailyProgress | null>(null);
  const [goal, setGoal] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadProgress = useCallback(async () => {
    try {
      const current = await hydrationService.getDailyProgress();
      setProgress(current);
      setGoal(current.meta_ml ? String(current.meta_ml) : '');
      setError('');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível carregar sua meta.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void loadProgress(); }, [loadProgress]));

  async function saveGoal() {
    setError('');
    setSuccess('');
    const quantity = Number(goal);
    if (!Number.isSafeInteger(quantity) || quantity <= 0) return setError('Informe uma quantidade inteira maior que zero.');
    setIsSaving(true);
    try {
      await hydrationService.setDailyGoal(quantity);
      setSuccess('Sua meta diária foi atualizada.');
      await loadProgress();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível salvar sua meta.'));
    } finally {
      setIsSaving(false);
    }
  }

  const consumed = progress?.consumido_ml ?? 0;
  const target = progress?.meta_ml ?? 0;
  const percent = progress?.progresso_percentual ?? 0;

  return (
    <ScreenLayout eyebrow="UM OBJETIVO DE CADA VEZ" title="Metas que fazem sentido." description="Defina o quanto você quer se hidratar hoje e acompanhe seu progresso.">
      {error ? <Notice tone="error">{error}</Notice> : null}
      {success ? <Notice tone="success">{success}</Notice> : null}
      <View style={styles.card}>
        <Text style={styles.kicker}>SUA META DIÁRIA</Text>
        <Text style={styles.cardTitle}>Ajuste seu objetivo</Text>
        <Text style={styles.description}>A meta vale para hoje e pode ser atualizada sempre que precisar.</Text>
        <Text style={styles.label}>Quantidade de hidratação</Text>
        <View style={styles.inputRow}>
          <TextInput value={goal} onChangeText={setGoal} style={styles.input} keyboardType="number-pad" inputMode="numeric" accessibilityLabel="Quantidade da meta em mililitros" placeholder="Ex.: 2000" placeholderTextColor="#9aaca8" />
          <Text style={styles.unit}>ml por dia</Text>
        </View>
        <ActionButton title="Atualizar meta de hoje" onPress={saveGoal} loading={isSaving} disabled={isLoading} />
      </View>

      <View style={styles.card}>
        <Text style={styles.kicker}>PROGRESSO DE HOJE</Text>
        <Text style={styles.cardTitle}>Seu caminho até a meta</Text>
        <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${target ? Math.min(Math.max(percent, 0), 100) : 0}%` }]} /></View>
        <View style={styles.metric}><Text style={styles.metricLabel}>Hidratação hoje</Text><Text style={styles.metricValue}>{isLoading ? '—' : `${formatMl(consumed)} ml`}</Text></View>
        <View style={styles.metric}><Text style={styles.metricLabel}>Meta diária</Text><Text style={styles.metricValue}>{target ? `${formatMl(target)} ml` : 'Não definida'}</Text></View>
        <View style={styles.metric}><Text style={styles.metricLabel}>Falta para a meta</Text><Text style={styles.metricValue}>{target ? `${formatMl(Math.max(target - consumed, 0))} ml` : '—'}</Text></View>
        {target ? <Text style={styles.percent}>{formatMl(percent)}% concluído</Text> : null}
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 24, padding: 21, borderWidth: 1, borderColor: '#e2ece9', borderRadius: 18, backgroundColor: '#ffffff' },
  kicker: { color: '#45a69a', fontSize: 10, fontWeight: '700', letterSpacing: 1.7 },
  cardTitle: { marginTop: 10, color: '#24504b', fontSize: 18, fontWeight: '700' },
  description: { marginTop: 7, color: '#82938f', fontSize: 12, lineHeight: 18 },
  label: { marginTop: 19, marginBottom: 7, color: '#355b56', fontSize: 12, fontWeight: '600' },
  inputRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#dce9e5', borderRadius: 10, backgroundColor: '#fbfdfc' },
  input: { flex: 1, paddingHorizontal: 13, color: '#173b3a', fontSize: 16 },
  unit: { paddingHorizontal: 13, color: '#82938f', fontSize: 12 },
  progressTrack: { height: 10, overflow: 'hidden', marginTop: 20, marginBottom: 10, borderRadius: 999, backgroundColor: '#e8f2ef' },
  progressFill: { height: '100%', borderRadius: 999, backgroundColor: '#55b4a7' },
  metric: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#edf2f0' },
  metricLabel: { color: '#718783', fontSize: 12 },
  metricValue: { color: '#355b56', fontSize: 12, fontWeight: '700' },
  percent: { marginTop: 14, color: '#16877c', fontSize: 13, fontWeight: '700' },
});
