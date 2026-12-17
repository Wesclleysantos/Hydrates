import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type ScreenLayoutProps = {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
};

export default function ScreenLayout({ eyebrow, title, description, children }: ScreenLayoutProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={styles.brandRow}>
          <View style={styles.brandMark}><View style={styles.drop} /></View>
          <Text style={styles.brand}>hydrates</Text>
        </View>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f4f8f7' },
  content: { flexGrow: 1, width: '100%', maxWidth: 680, alignSelf: 'center', padding: 24, paddingBottom: 36 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 54 },
  brandMark: { width: 32, height: 32, borderRadius: 11, backgroundColor: '#dff3ee', alignItems: 'center', justifyContent: 'center' },
  drop: { width: 12, height: 12, borderRadius: 10, borderBottomRightRadius: 2, backgroundColor: '#16877c', transform: [{ rotate: '-45deg' }] },
  brand: { color: '#155c58', fontSize: 20, fontWeight: '800', letterSpacing: -0.5 },
  eyebrow: { color: '#45a69a', fontSize: 10, fontWeight: '700', letterSpacing: 1.8, marginBottom: 12 },
  title: { color: '#173b3a', fontSize: 32, fontWeight: '800', lineHeight: 39, letterSpacing: -0.8 },
  description: { color: '#718783', fontSize: 15, lineHeight: 23, marginTop: 12 },
});
