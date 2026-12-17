import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Achievement, UnlockedAchievement } from '@hydrates/shared';
import ScreenLayout from '@/components/ScreenLayout';
import Notice from '@/components/Notice';
import { hydrationService } from '@/src/services/hydration';
import { getApiErrorMessage } from '@hydrates/shared';

type Filter = 'todas' | 'conquistadas' | 'pendentes';

export default function AchievementsScreen() {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [unlocked, setUnlocked] = useState<UnlockedAchievement[]>([]);
  const [filter, setFilter] = useState<Filter>('todas');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useFocusEffect(useCallback(() => {
    let active = true;
    Promise.all([hydrationService.getActiveAchievements(), hydrationService.getUnlockedAchievements()])
      .then(([all, earned]) => { if (active) { setAchievements(all); setUnlocked(earned); setError(''); } })
      .catch((requestError: unknown) => { if (active) setError(getApiErrorMessage(requestError, 'Não foi possível carregar as conquistas.')); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, []));

  const earnedIds = new Set(unlocked.map((item) => item.conquista_id));
  const visibleAchievements = achievements.filter((item) => {
    if (filter === 'conquistadas') return earnedIds.has(item.id);
    if (filter === 'pendentes') return !earnedIds.has(item.id);
    return true;
  });
  const points = unlocked.reduce((total, item) => total + item.pontos, 0);
  const progress = achievements.length ? Math.round((unlocked.length / achievements.length) * 100) : 0;

  return (
    <ScreenLayout eyebrow="CADA GOLE CONTA" title="Suas conquistas." description="Celebre os passos que você já deu e descubra os próximos marcos.">
      {error ? <Notice tone="error">{error}</Notice> : null}
      <View style={styles.summary}>
        <Text style={styles.kicker}>SUA JORNADA</Text>
        <Text style={styles.summaryTitle}>{isLoading ? 'Carregando…' : `${unlocked.length} de ${achievements.length} conquistas`}</Text>
        <View style={styles.track}><View style={[styles.fill, { width: `${progress}%` }]} /></View>
        <View style={styles.summaryFoot}><Text style={styles.summaryCopy}>{progress}% concluído</Text><Text style={styles.points}>{points} pontos</Text></View>
      </View>

      <View style={styles.filters}>
        {([['todas', `Todas ${achievements.length}`], ['conquistadas', `Conquistadas ${unlocked.length}`], ['pendentes', `Por conquistar ${Math.max(achievements.length - unlocked.length, 0)}`]] as const).map(([value, label]) => (
          <Pressable key={value} style={[styles.filter, filter === value && styles.filterActive]} onPress={() => setFilter(value)}>
            <Text style={[styles.filterText, filter === value && styles.filterTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {isLoading ? <Text style={styles.muted}>Carregando conquistas…</Text> : visibleAchievements.length ? visibleAchievements.map((achievement) => {
        const earned = unlocked.find((item) => item.conquista_id === achievement.id);
        return (
          <View key={achievement.id} style={styles.card}>
            <View style={styles.badge}><Text style={styles.badgeText}>{earned ? '✦' : '○'}</Text></View>
            <View style={styles.cardContent}>
              <Text style={styles.status}>{earned ? 'CONQUISTADA' : 'POR CONQUISTAR'}</Text>
              <Text style={styles.cardTitle}>{achievement.nome}</Text>
              <Text style={styles.cardDescription}>{achievement.descricao}</Text>
              <Text style={styles.criteria}>{earned ? 'Marco alcançado' : 'Como conquistar'} · {achievement.criterio}</Text>
              <Text style={styles.pointsSmall}>{achievement.pontos} pontos{earned?.desbloqueada_em ? ` · ${new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(new Date(`${earned.desbloqueada_em.slice(0, 10)}T12:00:00`))}` : ''}</Text>
            </View>
          </View>
        );
      }) : <View style={styles.empty}><Text style={styles.muted}>Nenhuma conquista nesta lista ainda.</Text></View>}
      <Text style={styles.note}>As conquistas são desbloqueadas automaticamente quando você cumpre os critérios.</Text>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  summary: { marginTop: 24, padding: 20, borderRadius: 18, backgroundColor: '#21877b' },
  kicker: { color: '#c0e5dc', fontSize: 10, fontWeight: '700', letterSpacing: 1.7 },
  summaryTitle: { marginTop: 10, color: '#ffffff', fontSize: 19, fontWeight: '700' },
  track: { height: 8, overflow: 'hidden', marginTop: 17, borderRadius: 999, backgroundColor: '#ffffff35' },
  fill: { height: '100%', borderRadius: 999, backgroundColor: '#c4f0df' },
  summaryFoot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  summaryCopy: { color: '#d9f0eb', fontSize: 11 },
  points: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 18, marginBottom: 4 },
  filter: { paddingHorizontal: 10, paddingVertical: 9, borderWidth: 1, borderColor: '#e2ece9', borderRadius: 999, backgroundColor: '#ffffff' },
  filterActive: { borderColor: '#8bc8bc', backgroundColor: '#eef8f5' },
  filterText: { color: '#6c8480', fontSize: 10, fontWeight: '600' },
  filterTextActive: { color: '#16877c' },
  card: { flexDirection: 'row', gap: 13, marginTop: 10, padding: 16, borderWidth: 1, borderColor: '#e2ece9', borderRadius: 15, backgroundColor: '#ffffff' },
  badge: { width: 35, height: 35, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#e8f6f2' },
  badgeText: { color: '#26887d', fontSize: 18, fontWeight: '700' },
  cardContent: { flex: 1 },
  status: { color: '#45a69a', fontSize: 9, fontWeight: '700', letterSpacing: 1.3 },
  cardTitle: { marginTop: 5, color: '#24504b', fontSize: 15, fontWeight: '700' },
  cardDescription: { marginTop: 5, color: '#718783', fontSize: 12, lineHeight: 17 },
  criteria: { marginTop: 9, color: '#82938f', fontSize: 10, lineHeight: 15 },
  pointsSmall: { marginTop: 6, color: '#66807a', fontSize: 10, fontWeight: '600' },
  empty: { marginTop: 12, padding: 20, borderRadius: 14, backgroundColor: '#ffffff' },
  muted: { marginTop: 8, color: '#82938f', fontSize: 12, lineHeight: 18 },
  note: { marginVertical: 17, color: '#82938f', fontSize: 11, lineHeight: 17, textAlign: 'center' },
});
