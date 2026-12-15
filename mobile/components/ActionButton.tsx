import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

type ActionButtonProps = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  secondary?: boolean;
};

export default function ActionButton({ title, onPress, disabled, loading, secondary }: ActionButtonProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.button, secondary && styles.secondary, (disabled || loading || pressed) && styles.dim]}
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
    >
      {loading ? <ActivityIndicator color={secondary ? '#16877c' : '#fff'} /> : <Text style={[styles.text, secondary && styles.secondaryText]}>{title}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 16, paddingHorizontal: 18, borderRadius: 11, backgroundColor: '#21877b' },
  secondary: { borderWidth: 1, borderColor: '#cfe2de', backgroundColor: '#ffffff' },
  text: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  secondaryText: { color: '#27746d' },
  dim: { opacity: 0.68 },
});
