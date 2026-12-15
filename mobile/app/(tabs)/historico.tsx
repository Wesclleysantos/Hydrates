import ScreenLayout from '@/components/ScreenLayout';
import FeaturePlaceholder from '@/components/FeaturePlaceholder';

export default function HistoryScreen() {
  return (
    <ScreenLayout eyebrow="SUA JORNADA, DIA A DIA" title="Seu histórico." description="Veja seus registros de hidratação ao longo do tempo.">
      <FeaturePlaceholder title="Histórico de consumo" description="Esta tela será conectada aos seus registros da API na próxima etapa." />
    </ScreenLayout>
  );
}
