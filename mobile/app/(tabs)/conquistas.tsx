import ScreenLayout from '@/components/ScreenLayout';
import FeaturePlaceholder from '@/components/FeaturePlaceholder';

export default function AchievementsScreen() {
  return (
    <ScreenLayout eyebrow="CADA GOLE CONTA" title="Suas conquistas." description="Acompanhe os marcos da sua rotina de hidratação.">
      <FeaturePlaceholder title="Marcos de hidratação" description="As conquistas serão carregadas da API quando a integração for implementada." />
    </ScreenLayout>
  );
}
