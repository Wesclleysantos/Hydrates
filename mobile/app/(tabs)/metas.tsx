import ScreenLayout from '@/components/ScreenLayout';
import FeaturePlaceholder from '@/components/FeaturePlaceholder';

export default function GoalsScreen() {
  return (
    <ScreenLayout eyebrow="UM OBJETIVO DE CADA VEZ" title="Metas que fazem sentido." description="Defina um objetivo diário e acompanhe seu progresso.">
      <FeaturePlaceholder title="Sua meta diária" description="A edição e o progresso serão integrados à API na próxima etapa." />
    </ScreenLayout>
  );
}
