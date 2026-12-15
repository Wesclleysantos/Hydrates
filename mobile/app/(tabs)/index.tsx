import { StyleSheet, Text, View } from 'react-native';

import ScreenLayout from '@/components/ScreenLayout';

export default function TodayScreen() {
  return (
    <ScreenLayout
      eyebrow="SEU DIA, NO SEU RITMO"
      title="Cuide da sua hidratação."
      description="Pequenos goles podem ajudar a construir um hábito melhor."
    >
      <View style={styles.card}>
        <Text style={styles.cardEyebrow}>SEU PAINEL</Text>
        <Text style={styles.cardTitle}>Seu espaço Hydrates está pronto.</Text>
        <Text style={styles.cardDescription}>
          Esta base já funciona em Android, iOS e web. As próximas etapas vão conectar sua conta e os registros à API.
        </Text>
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 28,
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2ece9',
    backgroundColor: '#ffffff',
  },
  cardEyebrow: {
    color: '#45a69a',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.8,
  },
  cardTitle: {
    marginTop: 12,
    color: '#173b3a',
    fontSize: 19,
    fontWeight: '700',
  },
  cardDescription: {
    marginTop: 9,
    color: '#718783',
    fontSize: 14,
    lineHeight: 22,
  },
});
