import { StyleSheet, Text } from 'react-native';

type NoticeProps = { tone: 'error' | 'success' | 'info'; children: string };

export default function Notice({ tone, children }: NoticeProps) {
  return <Text style={[styles.notice, styles[tone]]} accessibilityRole={tone === 'error' ? 'alert' : 'text'}>{children}</Text>;
}

const styles = StyleSheet.create({
  notice: { marginTop: 14, padding: 12, borderWidth: 1, borderRadius: 10, fontSize: 13, lineHeight: 19 },
  error: { borderColor: '#f1d2d0', color: '#963b37', backgroundColor: '#fff7f6' },
  success: { borderColor: '#cce9df', color: '#286e5a', backgroundColor: '#f1faf6' },
  info: { borderColor: '#d9ebe7', color: '#456b65', backgroundColor: '#f4faf8' },
});
