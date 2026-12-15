import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

type AuthFieldProps = {
  label: string;
  error?: string;
} & Omit<TextInputProps, 'style'>;

export default function AuthField({ label, error, ...inputProps }: AuthFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...inputProps}
        style={[styles.input, error ? styles.inputError : undefined]}
        placeholderTextColor="#9aaca8"
        accessibilityLabel={label}
        aria-invalid={Boolean(error)}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 7, marginTop: 16 },
  label: { color: '#355b56', fontSize: 13, fontWeight: '600' },
  input: { minHeight: 50, paddingHorizontal: 14, borderWidth: 1, borderColor: '#dce9e5', borderRadius: 10, color: '#173b3a', backgroundColor: '#fbfdfc', fontSize: 15 },
  inputError: { borderColor: '#c75955' },
  error: { color: '#b94a46', fontSize: 12 },
});
