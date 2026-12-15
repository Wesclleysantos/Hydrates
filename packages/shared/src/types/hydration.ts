export type Beverage = {
  id: number;
  usuario_id: number | null;
  nome: string;
  fator_hidratacao: number;
  activo: boolean;
};

export type BeverageMutationResponse = {
  mensagem: string;
  id: number;
};

export type DailyProgress = {
  usuario_id: number;
  meta_ml: number | null;
  consumido_ml: number;
  restante_ml: number | null;
  progresso_percentual: number | null;
  meta_atingida?: boolean;
  mensagem?: string;
};

export type DailyGoalResponse = {
  id: number;
  usuario_id: number;
  quantidade_ml: number;
  data_meta: string;
};

export type ConsumptionResponse = {
  id: number;
  usuario_id: number;
  bebida_id: number;
  bebida: string;
  quantidade_ml: number;
  hidratacao_ml: number;
  conquistas_desbloqueadas: Array<{ id: number; nome: string }>;
};

export type ConsumptionHistory = {
  usuario_id: number;
  data_inicio: string;
  data_fim: string;
  datas: string[];
  bebidas: Array<{
    bebida_id: number;
    bebida: string;
    dias: Array<{
      data: string;
      quantidade_ml: number;
      hidratacao_ml: number;
      registros: number;
    }>;
    total_quantidade_ml: number;
    total_hidratacao_ml: number;
    total_registros: number;
  }>;
  total_quantidade_ml: number;
  total_hidratacao_ml: number;
  total_registros: number;
};

export type Achievement = {
  id: number;
  nome: string;
  descricao: string;
  pontos: number;
  criterio: string;
  ativa: boolean;
  criado_em: string;
};

export type UnlockedAchievement = {
  id: number;
  usuario_id: number;
  conquista_id: number;
  nome: string;
  descricao: string;
  pontos: number;
  criterio: string;
  desbloqueada_em: string;
};

export type UserHydrationSettings = {
  usuario_id: number;
  lembretes_ativos: boolean;
  intervalo_lembrete_minutos: number;
  horario_inicio: string | number | null;
  horario_fim: string | number | null;
};

export type UpdateHydrationSettings = {
  lembretes_ativos: boolean;
  intervalo_lembrete_minutos: number;
  horario_inicio: string | null;
  horario_fim: string | null;
};

export type ReminderAgenda = UserHydrationSettings & {
  horarios: string[];
  entrega_implementada: boolean;
};
