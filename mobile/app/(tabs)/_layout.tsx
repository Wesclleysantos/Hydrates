import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';
import type { ComponentProps } from 'react';

type IconName = ComponentProps<typeof Ionicons>['name'];
const icons: Record<string, [IconName, IconName]> = {
  index: ['water-outline', 'water'],
  historico: ['time-outline', 'time'],
  metas: ['flag-outline', 'flag'],
  conquistas: ['trophy-outline', 'trophy'],
  configuracoes: ['settings-outline', 'settings'],
};

export default function TabLayout() {
  const { isAuthenticated, isLoading } = useAuth();
  const insets = useSafeAreaInsets();

  if (isLoading) {
    return <View style={styles.loading}><ActivityIndicator color="#16877c" /></View>;
  }
  if (!isAuthenticated) return <Redirect href="/(auth)/login" />;

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#16877c',
        tabBarInactiveTintColor: '#82938f',
        tabBarIcon: ({ color, focused }) => <Ionicons name={(icons[route.name] ?? icons.index)[focused ? 1 : 0]} size={22} color={typeof color === 'string' ? color : (focused ? '#16877c' : '#82938f')} />,
        tabBarStyle: {
          height: 56 + insets.bottom,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 6),
          borderTopColor: '#e2ece9',
          backgroundColor: '#ffffff',
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      })}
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
