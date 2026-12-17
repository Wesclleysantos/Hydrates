import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ConsumptionHistory } from '@hydrates/shared';
import ScreenLayout from '@/components/ScreenLayout';
import Notice from '@/components/Notice';
import { hydrationService } from '@/src/services/hydration';
import { getApiErrorMessage } from '@hydrates/shared';

type DaySummary = { date: string; hydration: number; quantity: number; records: number };
const formatMl = (amount: number) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(amount);

function toLocalIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${value}T12:00:00`));
}

export default function HistoryScreen() {
  const [days, setDays] = useState(30);
  const [history, setHistory] = useState<ConsumptionHistory | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useFocusEffect(useCallback(() => {
    let active = true;
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - days + 1);
    setIsLoading(true);
    hydrationService.getConsumptionHistory(toLocalIso(start), toLocalIso(end))
      .then((result) => { if (active) { setHistory(result); setError(''); } })
      .catch((requestError: unknown) => { if (active) setError(getApiErrorMessage(requestError, 'Não foi possível carregar o histórico.')); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [days]));

  const byDate = new Map<string, DaySummary>();
  history?.bebidas.forEach((beverage) => beverage.dias.forEach((day) => {
    const current = byDate.get(day.data) ?? { date: day.data, hydration: 0, quantity: 0, records: 0 };
    current.hydration += day.hidratacao_ml;
    current.quantity += day.quantidade_ml;
    current.records += day.registros;
    byDate.set(day.data, current);
  }));
  const dailySummaries = [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <ScreenLayout eyebrow="SUA JORNADA, DIA A DIA" title="Seu histórico." description="Acompanhe seus registros e veja sua hidratação ao longo do tempo.">
      {error ? <Notice tone="error">{error}</Notice> : null}
      <View style={styles.card}>
        <Text style={styles.kicker}>PERÍODO</Text>
        <View style={styles.periods}>
          {[7, 30, 90].map((period) => (
            <Pressable key={period} style={[styles.period, days === period && styles.periodSelected]} onPress={() => setDays(period)}>
              <Text style={[styles.periodText, days === period && styles.periodTextSelected]}>{period} dias</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.summaryGrid}>
        <View style={styles.summaryCard}><Text style={styles.summaryLabel}>Hidratação total</Text><Text style={styles.summaryValue}>{isLoading ? '—' : formatMl(history?.total_hidratacao_ml ?? 0)} <Text style={styles.summaryUnit}>ml</Text></Text></View>
        <View style={styles.summaryCard}><Text style={styles.summaryLabel}>Volume ingerido</Text><Text style={styles.summaryValue}>{isLoading ? '—' : formatMl(history?.total_quantidade_ml ?? 0)} <Text style={styles.summaryUnit}>ml</Text></Text></View>
      </View>
      <View style={styles.summaryCard}><Text style={styles.summaryLabel}>Registros no período</Text><Text style={styles.summaryValue}>{isLoading ? '—' : history?.total_registros ?? 0}</Text></View>

      <Text style={styles.sectionTitle}>Consumo por dia</Text>
      {isLoading ? <Text style={styles.muted}>Carregando histórico…</Text> : dailySummaries.length ? dailySummaries.map((day) => (
        <View key={day.date} style={styles.dayCard}>
          <View style={styles.dayHeader}><Text style={styles.dayName}>{formatDate(day.date)}</Text><Text style={styles.dayRecords}>{day.records} {day.records === 1 ? 'registro' : 'registros'}</Text></View>
          <Text style={styles.dayAmount}>{formatMl(day.hydration)} <Text style={styles.summaryUnit}>ml de hidratação</Text></Text>
          <Text style={styles.dayQuantity}>{formatMl(day.quantity)} ml ingeridos</Text>
        </View>
      )) : <View style={styles.empty}><Text style={styles.emptyTitle}>Nenhum registro neste período</Text><Text style={styles.muted}>Quando você registrar um consumo, ele aparecerá aqui.</Text></View>}
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 24, padding: 17, borderWidth: 1, borderColor: '#e2ece9', borderRadius: 16, backgroundColor: '#ffffff' },
  kicker: { color: '#45a69a', fontSize: 10, fontWeight: '700', letterSpacing: 1.6 },
  periods: { flexDirection: 'row', gap: 8, marginTop: 12 },
  period: { flex: 1, alignItems: 'center', paddingVertical: 10, borderWidth: 1, borderColor: '#e2ece9', borderRadius: 10 },
  periodSelected: { borderColor: '#8bc8bc', backgroundColor: '#eef8f5' },
  periodText: { color: '#6c8480', fontSize: 12, fontWeight: '600' },
  periodTextSelected: { color: '#16877c' },
  summaryGrid: { flexDirection: 'row', gap: 10, marginTop: 12 },
  summaryCard: { flex: 1, marginTop: 12, padding: 16, borderWidth: 1, borderColor: '#e2ece9', borderRadius: 14, backgroundColor: '#ffffff' },
  summaryLabel: { color: '#718783', fontSize: 11 },
  summaryValue: { marginTop: 8, color: '#24504b', fontSize: 20, fontWeight: '700' },
  summaryUnit: { color: '#82938f', fontSize: 11, fontWeight: '500' },
  sectionTitle: { marginTop: 28, marginBottom: 12, color: '#24504b', fontSize: 19, fontWeight: '700' },
  dayCard: { marginBottom: 10, padding: 17, borderWidth: 1, borderColor: '#e2ece9', borderRadius: 14, backgroundColor: '#ffffff' },
  dayHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  dayName: { flex: 1, color: '#355b56', fontSize: 13, fontWeight: '600', textTransform: 'capitalize' },
  dayRecords: { color: '#82938f', fontSize: 11 },
  dayAmount: { marginTop: 12, color: '#21877b', fontSize: 22, fontWeight: '700' },
  dayQuantity: { marginTop: 3, color: '#82938f', fontSize: 11 },
  empty: { alignItems: 'center', padding: 22, borderRadius: 14, backgroundColor: '#ffffff' },
  emptyTitle: { color: '#355b56', fontSize: 14, fontWeight: '600' },
  muted: { marginTop: 7, color: '#82938f', fontSize: 12, lineHeight: 18 },
});
