import { StyleSheet, Text, View } from 'react-native';

type FeaturePlaceholderProps = {
  title: string;
  description: string;
};

export default function FeaturePlaceholder({ title, description }: FeaturePlaceholderProps) {
  return (
    <View style={styles.card}>
      <View style={styles.accent} />
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: 15, marginTop: 26, padding: 20, borderRadius: 18, borderWidth: 1, borderColor: '#e2ece9', backgroundColor: '#ffffff' },
  accent: { width: 10, height: 10, marginTop: 5, borderRadius: 5, backgroundColor: '#55b4a7' },
  copy: { flex: 1 },
  title: { color: '#24504b', fontSize: 15, fontWeight: '700' },
  description: { color: '#82938f', fontSize: 13, lineHeight: 19, marginTop: 6 },
});
