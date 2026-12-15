export type Beverage = {
  id: number
  usuario_id: number | null
  nome: string
  fator_hidratacao: number
  activo: boolean
}

export type DailyProgress = {
  usuario_id: number
  meta_ml: number | null
  consumido_ml: number
  restante_ml: number | null
  progresso_percentual: number | null
  meta_atingida?: boolean
  mensagem?: string
}

export type DailyGoalResponse = {
  id: number
  usuario_id: number
  quantidade_ml: number
  data_meta: string
}

export type ConsumptionResponse = {
  id: number
  usuario_id: number
  bebida_id: number
  bebida: string
  quantidade_ml: number
  hidratacao_ml: number
  conquistas_desbloqueadas: Array<{ id: number; nome: string }>
}
