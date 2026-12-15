import { useEffect, useState, type FormEvent } from 'react'
import PageHeading from '../../components/PageHeading'
import { useAuth } from '../../contexts/AuthContext'
import { getApiErrorMessage } from '../../services/apiError'
import { getHydrationSettings, getReminderAgenda, updateHydrationSettings } from '../../services/hydration'
import type { ReminderAgenda, UserHydrationSettings } from '../../types/hydration'

type SettingsForm = {
  lembretes_ativos: boolean
  intervalo_lembrete_minutos: string
  horario_inicio: string
  horario_fim: string
}

function normalizeTime(value: string | number | null): string {
  if (value === null) return ''
  if (typeof value === 'number' || /^\d+(\.\d+)?$/.test(value)) {
    const seconds = (Number(value) % 86_400 + 86_400) % 86_400
    const hours = Math.floor(seconds / 3_600)
    const minutes = Math.floor((seconds % 3_600) / 60)
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
  }
  return value.slice(0, 5)
}

function toForm(settings: UserHydrationSettings): SettingsForm {
  return {
    lembretes_ativos: settings.lembretes_ativos,
    intervalo_lembrete_minutos: String(settings.intervalo_lembrete_minutos),
    horario_inicio: normalizeTime(settings.horario_inicio),
    horario_fim: normalizeTime(settings.horario_fim),
  }
}

export default function ConfiguracoesPage() {
  const { user } = useAuth()
  const [form, setForm] = useState<SettingsForm | null>(null)
  const [agenda, setAgenda] = useState<ReminderAgenda | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [agendaError, setAgendaError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setAgendaError('')
    getHydrationSettings()
      .then((settings) => { if (active) setForm(toForm(settings)) })
      .catch((requestError: unknown) => {
        if (active) setError(getApiErrorMessage(requestError, 'Não foi possível carregar suas configurações.'))
      })
      .finally(() => { if (active) setLoading(false) })

    getReminderAgenda()
      .then((currentAgenda) => { if (active) setAgenda(currentAgenda) })
      .catch((requestError: unknown) => {
        if (active) setAgendaError(getApiErrorMessage(requestError, 'Não foi possível carregar a prévia dos lembretes.'))
      })
    return () => { active = false }
  }, [loadAttempt])

  function updateField<K extends keyof SettingsForm>(field: K, value: SettingsForm[K]) {
    setForm((current) => current ? { ...current, [field]: value } : current)
    setError('')
    setSuccess('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form) return
    setError('')
    setAgendaError('')
    setSuccess('')

    const interval = Number(form.intervalo_lembrete_minutos)
    if (!Number.isSafeInteger(interval) || interval <= 0) {
      setError('O intervalo deve ser um número inteiro maior que zero.')
      return
    }
    if (Boolean(form.horario_inicio) !== Boolean(form.horario_fim)) {
      setError('Informe os horários de início e fim juntos, ou deixe os dois vazios.')
      return
    }
    if (form.horario_inicio && form.horario_inicio >= form.horario_fim) {
      setError('O horário de início deve ser anterior ao horário de fim.')
      return
    }

    setSaving(true)
    try {
      const saved = await updateHydrationSettings({
        lembretes_ativos: form.lembretes_ativos,
        intervalo_lembrete_minutos: interval,
        horario_inicio: form.horario_inicio || null,
        horario_fim: form.horario_fim || null,
      })
      setForm(toForm(saved))
      setSuccess('Suas configurações foram salvas.')
      try {
        setAgenda(await getReminderAgenda())
      } catch (requestError) {
        setAgendaError(getApiErrorMessage(requestError, 'Configurações salvas, mas não foi possível atualizar a prévia.'))
      }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível salvar suas configurações.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="settings-page">
      <PageHeading eyebrow="PREFERÊNCIAS" title="Do seu jeito." description="Ajuste seus lembretes e consulte as informações da sua conta." />

      {error && <div className="dashboard-alert error" role="alert">{error}</div>}
      {success && <div className="dashboard-alert success" role="status">{success}</div>}

      <div className="settings-layout">
        <section className="settings-card reminder-settings-card">
          <div className="settings-card-heading">
            <span className="settings-icon" aria-hidden="true">◷</span>
            <div><p className="card-kicker">ROTINA DE HIDRATAÇÃO</p><h2>Lembretes</h2></div>
          </div>
          {loading || !form ? (
            loading ? <div className="dashboard-skeleton settings-skeleton" aria-label="Carregando configurações" /> : (
              <div className="settings-load-error"><p>Não foi possível carregar as preferências agora.</p><button type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Tentar novamente</button></div>
            )
          ) : (
            <form className="settings-form" onSubmit={handleSubmit}>
              <label className="reminder-toggle">
                <span className="reminder-toggle-copy"><strong>Ativar lembretes</strong><small>Organize uma agenda para lembrar de beber água.</small></span>
                <input type="checkbox" checked={form.lembretes_ativos} onChange={(event) => updateField('lembretes_ativos', event.target.checked)} />
                <span className="toggle-track" aria-hidden="true"><span /></span>
              </label>

              <div className="settings-field">
                <label htmlFor="reminder-interval">Intervalo entre lembretes</label>
                <div className="settings-input-with-unit"><input id="reminder-interval" type="number" min="1" step="1" inputMode="numeric" value={form.intervalo_lembrete_minutos} onChange={(event) => updateField('intervalo_lembrete_minutos', event.target.value)} required /><span>minutos</span></div>
                <p>Escolha de quantos em quantos minutos a agenda deve sugerir um lembrete.</p>
              </div>

              <div className="settings-time-fields">
                <div className="settings-field"><label htmlFor="reminder-start">Início da janela</label><input id="reminder-start" type="time" value={form.horario_inicio} onChange={(event) => updateField('horario_inicio', event.target.value)} /></div>
                <div className="settings-field"><label htmlFor="reminder-end">Fim da janela</label><input id="reminder-end" type="time" value={form.horario_fim} onChange={(event) => updateField('horario_fim', event.target.value)} /></div>
              </div>
              <p className="settings-hint">Os dois horários são opcionais, mas precisam ser preenchidos juntos. O início deve ser anterior ao fim.</p>
              <button className="settings-save-button" type="submit" disabled={saving}>{saving ? <><span className="spinner" aria-hidden="true" />Salvando...</> : 'Salvar configurações'}</button>
            </form>
          )}
        </section>

        <div className="settings-side-column">
          <section className="settings-card agenda-card">
            <div className="settings-card-heading">
              <span className="settings-icon soft" aria-hidden="true">◷</span>
              <div><p className="card-kicker">PRÉVIA DA AGENDA</p><h2>Seus horários</h2></div>
            </div>
            {agendaError ? <p className="settings-inline-error" role="alert">{agendaError}</p> : agenda ? (
              <>
                {agenda.horarios.length ? (
                  <div className="reminder-times" aria-label="Horários calculados">
                    {agenda.horarios.map((time) => <span key={time}>{time}</span>)}
                  </div>
                ) : (
                  <p className="agenda-empty">{!agenda.lembretes_ativos ? 'Ative os lembretes para montar uma agenda.' : 'Defina uma janela de início e fim para ver os horários.'}</p>
                )}
                {!agenda.entrega_implementada && <p className="agenda-disclaimer">Esta é apenas uma prévia. O envio automático de notificações ainda não está implementado.</p>}
              </>
            ) : <div className="dashboard-skeleton agenda-skeleton" aria-label="Carregando agenda" />}
          </section>

          <section className="settings-card account-settings-card">
            <div className="settings-card-heading">
              <span className="settings-icon soft" aria-hidden="true">○</span>
              <div><p className="card-kicker">SEU PERFIL</p><h2>Conta</h2></div>
            </div>
            <dl className="account-details">
              <div><dt>Nome</dt><dd>{user?.nome ?? '—'}</dd></div>
              <div><dt>E-mail</dt><dd>{user?.email ?? '—'}</dd></div>
            </dl>
            <p className="account-readonly-note">Os dados do perfil são exibidos aqui. A API atual não oferece edição de nome ou e-mail.</p>
          </section>
        </div>
      </div>
    </div>
  )
}
