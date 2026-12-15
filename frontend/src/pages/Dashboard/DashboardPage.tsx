import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { getApiErrorMessage } from '../../services/apiError'
import { getDailyProgress, listBeverages, registerConsumption } from '../../services/hydration'
import type { Beverage, DailyProgress } from '../../types/hydration'

const amountPresets = [150, 250, 350]
const mlFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

function formatMl(value: number): string {
  return mlFormat.format(value)
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [beverages, setBeverages] = useState<Beverage[]>([])
  const [progress, setProgress] = useState<DailyProgress | null>(null)
  const [beverageId, setBeverageId] = useState('')
  const [quantity, setQuantity] = useState('250')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([listBeverages(), getDailyProgress()])
      .then(([availableBeverages, dailyProgress]) => {
        if (!active) return
        setBeverages(availableBeverages)
        setBeverageId((current) => current || String(availableBeverages[0]?.id ?? ''))
        setProgress(dailyProgress)
        setError('')
      })
      .catch((requestError: unknown) => {
        if (active) setError(getApiErrorMessage(requestError, 'Não foi possível carregar seu painel.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess('')
    const amount = Number(quantity)
    if (!beverageId) {
      setError('Escolha uma bebida para registrar.')
      return
    }
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setError('Informe uma quantidade inteira maior que zero.')
      return
    }

    setSaving(true)
    try {
      const saved = await registerConsumption(Number(beverageId), amount)
      setQuantity('250')
      setSuccess(`Registramos ${formatMl(saved.quantidade_ml)} ml de ${saved.bebida} (${formatMl(saved.hidratacao_ml)} ml de hidratação).`)
      try {
        setProgress(await getDailyProgress())
      } catch (refreshError) {
        setError(getApiErrorMessage(refreshError, 'Consumo registrado, mas não foi possível atualizar o progresso.'))
      }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível registrar o consumo.'))
    } finally {
      setSaving(false)
    }
  }

  const target = progress?.meta_ml
  const consumed = progress?.consumido_ml ?? 0
  const percent = progress?.progresso_percentual ?? 0
  const barWidth = Math.min(Math.max(percent, 0), 100)
  const now = new Date()
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
  const today = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(now)

  return (
    <div className="dashboard-page">
      <header className="dashboard-heading">
        <div>
          <p className="eyebrow">SEU DIA, NO SEU RITMO</p>
          <h1>Como está sua hidratação?</h1>
          <p className="page-description">Olá, {user?.nome}. Cada gole conta para o seu bem-estar.</p>
        </div>
        <time className="today-label" dateTime={localDate}>{today}</time>
      </header>

      {error && <div className="dashboard-alert error" role="alert">{error}</div>}
      {success && <div className="dashboard-alert success" role="status">{success}</div>}

      <section className="dashboard-grid" aria-label="Resumo de hidratação">
        <article className="hydration-card">
          <div className="hydration-card-top">
            <div>
              <p className="card-kicker">PROGRESSO DE HOJE</p>
              <h2>{loading ? 'Carregando...' : 'Seu consumo'}</h2>
            </div>
            <span className="glass-icon" aria-hidden="true">滴</span>
          </div>
          {loading ? (
            <div className="dashboard-skeleton" aria-label="Carregando progresso" />
          ) : (
            <>
              <div className="consumption-total"><strong>{formatMl(consumed)}</strong><span>ml</span></div>
              <div className="progress-track" role="progressbar" aria-label="Progresso da meta diária" aria-valuemin={0} aria-valuemax={target ?? 100} aria-valuenow={target ? Math.min(consumed, target) : 0}>
                <span style={{ width: `${target ? barWidth : 0}%` }} />
              </div>
              {target ? (
                <div className="progress-caption"><span>{formatMl(Math.max(target - consumed, 0))} ml restantes</span><strong>{formatMl(percent)}%</strong></div>
              ) : (
                <p className="goal-hint">Sua meta diária ainda não foi definida.</p>
              )}
            </>
          )}
          <div className="hydration-divider" />
          <div className="hydration-footnote"><span className="tiny-drop" aria-hidden="true">●</span><span>Hidratação registrada hoje</span></div>
        </article>

        <article className="consume-card">
          <div className="consume-card-heading">
            <div><p className="card-kicker">UM GOLE DE CADA VEZ</p><h2>Adicionar consumo</h2></div>
            <span className="plus-mark" aria-hidden="true">+</span>
          </div>
          {loading ? (
            <div className="dashboard-skeleton short" aria-label="Carregando bebidas" />
          ) : beverages.length ? (
            <form className="consumption-form" onSubmit={handleSubmit}>
              <div className="dashboard-field">
                <label htmlFor="beverage">Bebida</label>
                <select id="beverage" value={beverageId} onChange={(event) => setBeverageId(event.target.value)} required>
                  {beverages.map((beverage) => <option key={beverage.id} value={beverage.id}>{beverage.nome}</option>)}
                </select>
              </div>
              <div className="dashboard-field">
                <label htmlFor="quantity">Quantidade</label>
                <div className="quantity-input"><input id="quantity" type="number" min="1" step="1" inputMode="numeric" value={quantity} onChange={(event) => setQuantity(event.target.value)} required /><span>ml</span></div>
              </div>
              <div className="amount-presets" aria-label="Quantidades rápidas">
                {amountPresets.map((amount) => <button key={amount} type="button" className={quantity === String(amount) ? 'amount-preset selected' : 'amount-preset'} onClick={() => setQuantity(String(amount))}>{amount} ml</button>)}
              </div>
              <button className="record-button" type="submit" disabled={saving}>
                {saving ? <><span className="spinner" aria-hidden="true" />Registrando...</> : 'Registrar consumo'}
              </button>
            </form>
          ) : (
            <div className="empty-beverages"><span aria-hidden="true">⌁</span><p>Nenhuma bebida ativa está disponível para registrar.</p></div>
          )}
        </article>
      </section>
      <p className="dashboard-note">O volume de hidratação considera o fator de cada bebida.</p>
    </div>
  )
}
