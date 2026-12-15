import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

type ActionButtonProps = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  secondary?: boolean;
  danger?: boolean;
};

export default function ActionButton({ title, onPress, disabled, loading, secondary, danger }: ActionButtonProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.button, secondary && styles.secondary, danger && styles.danger, (disabled || loading || pressed) && styles.dim]}
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
    >
      {loading ? <ActivityIndicator color={danger || secondary ? '#a54843' : '#fff'} /> : <Text style={[styles.text, secondary && styles.secondaryText, danger && styles.dangerText]}>{title}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 16, paddingHorizontal: 18, borderRadius: 11, backgroundColor: '#21877b' },
  secondary: { borderWidth: 1, borderColor: '#cfe2de', backgroundColor: '#ffffff' },
  danger: { borderWidth: 1, borderColor: '#f1d2d0', backgroundColor: '#fff7f6' },
  text: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  secondaryText: { color: '#27746d' },
  dangerText: { color: '#a54843' },
  dim: { opacity: 0.68 },
});
