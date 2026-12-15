import { api } from './api'
import type { Beverage, ConsumptionResponse, DailyGoalResponse, DailyProgress } from '../types/hydration'

export async function listBeverages(): Promise<Beverage[]> {
  const { data } = await api.get<Beverage[]>('/bebidas')
  return data
}

export async function getDailyProgress(): Promise<DailyProgress> {
  const { data } = await api.get<DailyProgress>('/metas/progresso')
  return data
}

export async function setDailyGoal(quantidade_ml: number): Promise<DailyGoalResponse> {
  const { data } = await api.put<DailyGoalResponse>('/metas', { quantidade_ml })
  return data
}

export async function registerConsumption(bebida_id: number, quantidade_ml: number): Promise<ConsumptionResponse> {
  const { data } = await api.post<ConsumptionResponse>('/consumos', { bebida_id, quantidade_ml })
  return data
}
