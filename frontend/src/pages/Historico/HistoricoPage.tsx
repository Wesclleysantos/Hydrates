import { useEffect, useMemo, useState, type FormEvent } from 'react'
import PageHeading from '../../components/PageHeading'
import { getApiErrorMessage } from '../../services/apiError'
import { getConsumptionHistory } from '../../services/hydration'
import type { ConsumptionHistory } from '../../types/hydration'

type DateRange = { start: string; end: string }
type DailyTotal = { date: string; quantity: number; hydration: number; records: number }

const mlFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const formatMl = (value: number) => mlFormat.format(value)

function localIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function recentRange(days: number): DateRange {
  const end = new Date()
  const start = new Date(end)
  start.setDate(start.getDate() - days + 1)
  return { start: localIsoDate(start), end: localIsoDate(end) }
}

function formatDate(value: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('pt-BR', options).format(new Date(`${value}T12:00:00`))
}

function summarizeDays(history: ConsumptionHistory): DailyTotal[] {
  const totals = new Map<string, DailyTotal>(
    history.datas.map((date) => [date, { date, quantity: 0, hydration: 0, records: 0 }]),
  )

  for (const beverage of history.bebidas) {
    for (const day of beverage.dias) {
      const total = totals.get(day.data)
      if (!total) continue
      total.quantity += day.quantidade_ml
      total.hydration += day.hidratacao_ml
      total.records += day.registros
    }
  }

  return [...totals.values()]
    .filter((day) => day.records > 0)
    .sort((first, second) => second.date.localeCompare(first.date))
}

export default function HistoricoPage() {
  const initialRange = useMemo(() => recentRange(30), [])
  const [startDate, setStartDate] = useState(initialRange.start)
  const [endDate, setEndDate] = useState(initialRange.end)
  const [appliedRange, setAppliedRange] = useState<DateRange>(initialRange)
  const [quickRange, setQuickRange] = useState('30')
  const [history, setHistory] = useState<ConsumptionHistory | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [rangeError, setRangeError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setHistory(null)
    getConsumptionHistory(appliedRange.start, appliedRange.end)
      .then((data) => { if (active) setHistory(data) })
      .catch((requestError: unknown) => {
        if (active) setError(getApiErrorMessage(requestError, 'Não foi possível carregar o histórico.'))
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [appliedRange])

  function applyQuickRange(days: number) {
    const range = recentRange(days)
    setStartDate(range.start)
    setEndDate(range.end)
    setQuickRange(String(days))
    setRangeError('')
    setAppliedRange(range)
  }

  function applyCustomRange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setRangeError('')
    if (!startDate || !endDate) {
      setRangeError('Informe as datas inicial e final.')
      return
    }
    const start = Date.parse(`${startDate}T00:00:00Z`)
    const end = Date.parse(`${endDate}T00:00:00Z`)
    if (Number.isNaN(start) || Number.isNaN(end)) {
      setRangeError('Informe datas válidas.')
      return
    }
    if (start > end) {
      setRangeError('A data inicial deve ser anterior ou igual à data final.')
      return
    }
    const days = Math.floor((end - start) / 86_400_000) + 1
    if (days > 366) {
      setRangeError('Escolha um período de até 366 dias.')
      return
    }
    setQuickRange('custom')
    setAppliedRange({ start: startDate, end: endDate })
  }

  const dailyTotals = useMemo(() => history ? summarizeDays(history) : [], [history])
  const maxDailyHydration = Math.max(...dailyTotals.map((day) => day.hydration), 0)
  const beverageTotals = [...(history?.bebidas ?? [])].sort((first, second) => second.total_hidratacao_ml - first.total_hidratacao_ml)

  return (
    <div className="history-page">
      <PageHeading eyebrow="SUA JORNADA, DIA A DIA" title="Seu histórico." description="Acompanhe seus registros e veja como sua hidratação evolui com o tempo." />

      <section className="history-filter-card" aria-label="Filtrar período do histórico">
        <div className="history-filter-top">
          <div><p className="card-kicker">PERÍODO</p><h2>Escolha um intervalo</h2></div>
          <div className="history-quick-filters" aria-label="Períodos rápidos">
            {[7, 30, 90].map((days) => <button key={days} type="button" className={quickRange === String(days) ? 'history-quick active' : 'history-quick'} onClick={() => applyQuickRange(days)}>{days} dias</button>)}
          </div>
        </div>
        <form className="history-date-form" onSubmit={applyCustomRange}>
          <div className="history-date-field"><label htmlFor="history-start">De</label><input id="history-start" type="date" value={startDate} onChange={(event) => { setStartDate(event.target.value); setQuickRange('custom'); setRangeError('') }} required /></div>
          <span className="history-date-separator" aria-hidden="true">até</span>
          <div className="history-date-field"><label htmlFor="history-end">Até</label><input id="history-end" type="date" value={endDate} onChange={(event) => { setEndDate(event.target.value); setQuickRange('custom'); setRangeError('') }} required /></div>
          <button className="history-apply-button" type="submit" disabled={loading}>Aplicar período</button>
        </form>
        {rangeError && <p className="history-range-error" role="alert">{rangeError}</p>}
      </section>

      {error && <div className="dashboard-alert error history-alert" role="alert">{error}</div>}

      {loading ? (
        <div className="history-loading" aria-label="Carregando histórico"><div /><div /><div /></div>
      ) : history ? (
        <>
          <section className="history-summary-grid" aria-label="Resumo do período">
            <article className="history-summary-card featured"><span className="history-summary-icon" aria-hidden="true">滴</span><p>Hidratação total</p><strong>{formatMl(history.total_hidratacao_ml)} <small>ml</small></strong><span className="summary-caption">volume de hidratação calculado</span></article>
            <article className="history-summary-card"><span className="history-summary-icon pale" aria-hidden="true">◌</span><p>Volume ingerido</p><strong>{formatMl(history.total_quantidade_ml)} <small>ml</small></strong><span className="summary-caption">quantidade total de bebidas</span></article>
            <article className="history-summary-card"><span className="history-summary-icon pale" aria-hidden="true">↗</span><p>Registros</p><strong>{history.total_registros}</strong><span className="summary-caption">em {dailyTotals.length} dias com consumo</span></article>
          </section>

          <div className="history-content-grid">
            <section className="history-section-card daily-history">
              <div className="history-section-heading"><div><p className="card-kicker">DIA A DIA</p><h2>Consumo por dia</h2></div><span className="history-date-range">{formatDate(history.data_inicio, { day: '2-digit', month: 'short' })} – {formatDate(history.data_fim, { day: '2-digit', month: 'short', year: 'numeric' })}</span></div>
              {dailyTotals.length ? (
                <div className="daily-history-list">
                  {dailyTotals.map((day) => {
                    const barWidth = maxDailyHydration ? Math.max(4, (day.hydration / maxDailyHydration) * 100) : 0
                    return (
                      <article className="daily-history-row" key={day.date}>
                        <div className="daily-date"><strong>{formatDate(day.date, { day: '2-digit', month: 'short' })}</strong><span>{formatDate(day.date, { weekday: 'short' })}</span></div>
                        <div className="daily-value"><div className="daily-value-top"><strong>{formatMl(day.hydration)} <small>ml</small></strong><span>{day.records} {day.records === 1 ? 'registro' : 'registros'}</span></div><div className="daily-bar"><span style={{ width: `${barWidth}%` }} /></div></div>
                      </article>
                    )
                  })}
                </div>
              ) : (
                <div className="history-empty"><span aria-hidden="true">⌁</span><h3>Nenhum consumo neste período</h3><p>Quando você registrar bebidas, os seus dias aparecerão aqui.</p></div>
              )}
            </section>

            <aside className="history-section-card beverage-history">
              <div className="history-section-heading"><div><p className="card-kicker">DIVISÃO DO PERÍODO</p><h2>Por bebida</h2></div></div>
              {beverageTotals.length ? (
                <ul className="beverage-history-list">
                  {beverageTotals.map((beverage) => {
                    const share = history.total_hidratacao_ml ? Math.min((beverage.total_hidratacao_ml / history.total_hidratacao_ml) * 100, 100) : 0
                    return <li key={beverage.bebida_id}><div className="beverage-history-top"><strong>{beverage.bebida}</strong><span>{formatMl(beverage.total_hidratacao_ml)} ml</span></div><div className="beverage-bar"><span style={{ width: `${share}%` }} /></div><div className="beverage-history-foot"><span>{beverage.total_registros} {beverage.total_registros === 1 ? 'registro' : 'registros'}</span><span>{formatMl(share)}%</span></div></li>
                  })}
                </ul>
              ) : (
                <p className="beverage-empty">Sem consumo de bebidas no intervalo selecionado.</p>
              )}
              <p className="beverage-history-note">Os valores de hidratação consideram o fator de cada bebida.</p>
            </aside>
          </div>
        </>
      ) : null}
    </div>
  )
}
