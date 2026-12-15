import ScreenLayout from '@/components/ScreenLayout';
import FeaturePlaceholder from '@/components/FeaturePlaceholder';

export default function SettingsScreen() {
  return (
    <ScreenLayout eyebrow="PREFERÊNCIAS" title="Do seu jeito." description="Ajuste as preferências do Hydrates em um só lugar.">
      <FeaturePlaceholder title="Configurações da conta" description="Perfil, bebidas e lembretes serão conectados à API nas próximas etapas." />
    </ScreenLayout>
  );
}
