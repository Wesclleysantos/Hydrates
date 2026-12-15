import { Tabs } from 'expo-router';

export default function TabLayout() {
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
