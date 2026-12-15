import { useEffect, useState, type FormEvent } from 'react'
import PageHeading from '../../components/PageHeading'
import { getApiErrorMessage } from '../../services/apiError'
import { getDailyProgress, setDailyGoal } from '../../services/hydration'
import type { DailyProgress } from '../../types/hydration'

const mlFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const formatMl = (value: number) => mlFormat.format(value)

export default function MetasPage() {
  const [progress, setProgress] = useState<DailyProgress | null>(null)
  const [target, setTarget] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    getDailyProgress()
      .then((today) => {
        if (!active) return
        setProgress(today)
        setTarget(today.meta_ml === null ? '' : String(today.meta_ml))
        setError('')
      })
      .catch((requestError: unknown) => {
        if (active) setError(getApiErrorMessage(requestError, 'Não foi possível carregar o progresso de hoje.'))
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
    const amount = Number(target)
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setError('Informe uma meta inteira maior que zero.')
      return
    }

    setSaving(true)
    try {
      const saved = await setDailyGoal(amount)
      const consumed = progress?.consumido_ml ?? 0
      setProgress({
        usuario_id: saved.usuario_id,
        meta_ml: saved.quantidade_ml,
        consumido_ml: consumed,
        restante_ml: Math.max(saved.quantidade_ml - consumed, 0),
        progresso_percentual: Number(((consumed / saved.quantidade_ml) * 100).toFixed(2)),
        meta_atingida: consumed >= saved.quantidade_ml,
      })
      setTarget(String(saved.quantidade_ml))
      setSuccess('Sua meta de hoje foi salva.')
      try {
        setProgress(await getDailyProgress())
      } catch (refreshError) {
        setError(getApiErrorMessage(refreshError, 'Meta salva, mas não foi possível atualizar o resumo.'))
      }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível salvar sua meta.'))
    } finally {
      setSaving(false)
    }
  }

  const consumed = progress?.consumido_ml ?? 0
  const currentGoal = progress?.meta_ml ?? null
  const rawPercent = progress?.progresso_percentual ?? 0
  const percent = Math.min(Math.max(rawPercent, 0), 100)
  const remaining = progress?.restante_ml ?? (currentGoal === null ? null : Math.max(currentGoal - consumed, 0))

  return (
    <div className="goals-page">
      <PageHeading eyebrow="UM OBJETIVO DE CADA VEZ" title="Metas que fazem sentido." description="Defina o quanto você quer se hidratar hoje e acompanhe seu progresso ao longo do dia." />

      {error && <div className="dashboard-alert error" role="alert">{error}</div>}
      {success && <div className="dashboard-alert success" role="status">{success}</div>}

      <section className="goals-grid" aria-label="Meta diária de hidratação">
        <article className="goal-setting-card">
          <div className="goal-card-icon" aria-hidden="true">◎</div>
          <p className="card-kicker">SUA META DIÁRIA</p>
          <h2>{currentGoal === null ? 'Escolha seu objetivo' : 'Ajuste sua meta'}</h2>
          <p className="goal-card-description">A meta vale para hoje. Você pode atualizar o valor sempre que precisar.</p>
          <form className="goal-form" onSubmit={handleSubmit}>
            <label htmlFor="daily-goal">Quantidade de hidratação</label>
            <div className="goal-input-wrap">
              <input id="daily-goal" name="quantidade_ml" type="number" min="1" step="1" inputMode="numeric" placeholder="Ex.: 2000" value={target} onChange={(event) => { setTarget(event.target.value); setError(''); setSuccess('') }} required />
              <span>ml por dia</span>
            </div>
            <p className="goal-input-hint">Use um número inteiro maior que zero.</p>
            <button className="goal-save-button" type="submit" disabled={saving || loading}>
              {saving ? <><span className="spinner" aria-hidden="true" />Salvando...</> : currentGoal === null ? 'Salvar meta de hoje' : 'Atualizar meta de hoje'}
            </button>
          </form>
        </article>

        <article className="goal-progress-card">
          <div className="goal-progress-header">
            <div><p className="card-kicker">PROGRESSO DE HOJE</p><h2>Seu caminho até a meta</h2></div>
            <span className="goal-water-mark" aria-hidden="true">滴</span>
          </div>
          {loading ? (
            <div className="dashboard-skeleton goal-skeleton" aria-label="Carregando progresso" />
          ) : (
            <div className="goal-progress-content">
              <div className="goal-ring" style={{ background: `conic-gradient(#55b4a7 ${percent * 3.6}deg, #e8f2ef ${percent * 3.6}deg)` }} role="progressbar" aria-label="Progresso da meta diária" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
                <div className="goal-ring-center">
                  {currentGoal === null ? <span className="goal-ring-empty">Defina sua meta</span> : <><strong>{formatMl(rawPercent)}%</strong><span>concluído</span></>}
                </div>
              </div>
              <div className="goal-stats">
                <div className="goal-stat"><span>Hidratação hoje</span><strong>{formatMl(consumed)} <small>ml</small></strong></div>
                <div className="goal-stat"><span>Meta diária</span><strong>{currentGoal === null ? '—' : <>{formatMl(currentGoal)} <small>ml</small></>}</strong></div>
                <div className="goal-stat remaining-stat"><span>{currentGoal === null ? 'Defina uma meta para ver o restante' : 'Falta para a meta'}</span><strong>{remaining === null ? '—' : <>{formatMl(remaining)} <small>ml</small></>}</strong></div>
              </div>
            </div>
          )}
          <p className="goal-progress-note">O progresso considera o volume de hidratação calculado para cada bebida.</p>
        </article>
      </section>
    </div>
  )
}
