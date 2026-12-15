import { Tabs } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '@/src/contexts/AuthContext';

export default function TabLayout() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <View style={styles.loading}><ActivityIndicator color="#16877c" /></View>;
  }
  if (!isAuthenticated) return <Redirect href="/(auth)/login" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#16877c',
        tabBarInactiveTintColor: '#82938f',
        tabBarStyle: {
          height: 64,
          paddingTop: 8,
          paddingBottom: 8,
          borderTopColor: '#e2ece9',
          backgroundColor: '#ffffff',
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Hoje', tabBarLabel: 'Hoje' }} />
      <Tabs.Screen name="historico" options={{ title: 'Histórico', tabBarLabel: 'Histórico' }} />
      <Tabs.Screen name="metas" options={{ title: 'Metas', tabBarLabel: 'Metas' }} />
      <Tabs.Screen name="conquistas" options={{ title: 'Conquistas', tabBarLabel: 'Conquistas' }} />
      <Tabs.Screen name="configuracoes" options={{ title: 'Configurações', tabBarLabel: 'Ajustes' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({ loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f4f8f7' } });
