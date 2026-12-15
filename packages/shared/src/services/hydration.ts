import type { AxiosInstance } from 'axios';
import type {
  Achievement,
  Beverage,
  BeverageMutationResponse,
  ConsumptionHistory,
  ConsumptionResponse,
  DailyGoalResponse,
  DailyProgress,
  ReminderAgenda,
  UnlockedAchievement,
  UpdateHydrationSettings,
  UserHydrationSettings,
} from '../types/hydration';

export function createHydrationService(api: AxiosInstance) {
  return {
    async listBeverages(): Promise<Beverage[]> {
      const { data } = await api.get<Beverage[]>('/bebidas');
      return data;
    },

    async createBeverage(nome: string, fator_hidratacao: number): Promise<BeverageMutationResponse> {
      const { data } = await api.post<BeverageMutationResponse>('/bebidas', { nome, fator_hidratacao });
      return data;
    },

    async removeBeverage(bebidaId: number): Promise<BeverageMutationResponse> {
      const { data } = await api.delete<BeverageMutationResponse>(`/bebidas/${bebidaId}`);
      return data;
    },

    async getDailyProgress(): Promise<DailyProgress> {
      const { data } = await api.get<DailyProgress>('/metas/progresso');
      return data;
    },

    async setDailyGoal(quantidade_ml: number): Promise<DailyGoalResponse> {
      const { data } = await api.put<DailyGoalResponse>('/metas', { quantidade_ml });
      return data;
    },

    async registerConsumption(bebida_id: number, quantidade_ml: number): Promise<ConsumptionResponse> {
      const { data } = await api.post<ConsumptionResponse>('/consumos', { bebida_id, quantidade_ml });
      return data;
    },

    async getConsumptionHistory(dataInicio: string, dataFim: string): Promise<ConsumptionHistory> {
      const { data } = await api.get<ConsumptionHistory>('/consumos/resumo', {
        params: { data_inicio: dataInicio, data_fim: dataFim },
      });
      return data;
    },

    async getActiveAchievements(): Promise<Achievement[]> {
      const { data } = await api.get<Achievement[]>('/conquistas/');
      return data;
    },

    async getUnlockedAchievements(): Promise<UnlockedAchievement[]> {
      const { data } = await api.get<UnlockedAchievement[]>('/conquistas/usuario');
      return data;
    },

    async getHydrationSettings(): Promise<UserHydrationSettings> {
      const { data } = await api.get<UserHydrationSettings>('/configuracoes');
      return data;
    },

    async updateHydrationSettings(settings: UpdateHydrationSettings): Promise<UserHydrationSettings> {
      const { data } = await api.put<UserHydrationSettings>('/configuracoes', settings);
      return data;
    },

    async getReminderAgenda(): Promise<ReminderAgenda> {
      const { data } = await api.get<ReminderAgenda>('/configuracoes/lembretes/agenda');
      return data;
    },
  };
}
