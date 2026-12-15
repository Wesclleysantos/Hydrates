import { useEffect, useState, type FormEvent } from 'react'
import PageHeading from '../../components/PageHeading'
import DeleteAccountPanel from '../../components/account/DeleteAccountPanel'
import { useAuth } from '../../contexts/AuthContext'
import { getApiErrorMessage } from '../../services/apiError'
import { createBeverage, getHydrationSettings, getReminderAgenda, listBeverages, removeBeverage, updateHydrationSettings } from '../../services/hydration'
import type { Beverage, ReminderAgenda, UserHydrationSettings } from '../../types/hydration'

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

function isWater(beverage: Beverage): boolean {
  return beverage.nome.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() === 'agua'
}

export default function ConfiguracoesPage() {
  const { user, updateProfile } = useAuth()
  const [profileForm, setProfileForm] = useState({ nome: user?.nome ?? '', email: user?.email ?? '' })
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [profileSuccess, setProfileSuccess] = useState('')
  const [form, setForm] = useState<SettingsForm | null>(null)
  const [agenda, setAgenda] = useState<ReminderAgenda | null>(null)
  const [notificationPermission, setNotificationPermission] = useState<'unsupported' | NotificationPermission>(() => typeof Notification === 'undefined' ? 'unsupported' : Notification.permission)
  const [beverages, setBeverages] = useState<Beverage[]>([])
  const [beveragesLoading, setBeveragesLoading] = useState(true)
  const [beverageName, setBeverageName] = useState('')
  const [hydrationFactor, setHydrationFactor] = useState('')
  const [addingBeverage, setAddingBeverage] = useState(false)
  const [removingBeverageId, setRemovingBeverageId] = useState<number | null>(null)
  const [beverageError, setBeverageError] = useState('')
  const [beverageSuccess, setBeverageSuccess] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [agendaError, setAgendaError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    setProfileForm({ nome: user?.nome ?? '', email: user?.email ?? '' })
  }, [user?.nome, user?.email])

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
    listBeverages()
      .then((availableBeverages) => { if (active) setBeverages(availableBeverages) })
      .catch((requestError: unknown) => {
        if (active) setBeverageError(getApiErrorMessage(requestError, 'Não foi possível carregar a lista de bebidas.'))
      })
      .finally(() => { if (active) setBeveragesLoading(false) })
    return () => { active = false }
  }, [loadAttempt])

  function updateField<K extends keyof SettingsForm>(field: K, value: SettingsForm[K]) {
    setForm((current) => current ? { ...current, [field]: value } : current)
    setError('')
    setSuccess('')
  }

  async function refreshBeverages() {
    const availableBeverages = await listBeverages()
    setBeverages(availableBeverages)
    return availableBeverages
  }

  async function handleAddBeverage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBeverageError('')
    setBeverageSuccess('')
    const factor = Number(hydrationFactor)
    if (!beverageName.trim()) {
      setBeverageError('Informe o nome da bebida.')
      return
    }
    if (!Number.isFinite(factor) || factor < 0.01 || factor > 1) {
      setBeverageError('O fator de hidratação deve estar entre 0,01 e 1,00.')
      return
    }

    setAddingBeverage(true)
    try {
      await createBeverage(beverageName.trim(), factor)
      setBeverageName('')
      setHydrationFactor('')
      setBeverageSuccess('Bebida adicionada à sua lista.')
      try {
        await refreshBeverages()
      } catch (refreshError) {
        setBeverageError(getApiErrorMessage(refreshError, 'Bebida salva. Não foi possível atualizar a lista.'))
      }
    } catch (requestError) {
      setBeverageError(getApiErrorMessage(requestError, 'Não foi possível adicionar a bebida.'))
    } finally {
      setAddingBeverage(false)
    }
  }

  async function handleRemoveBeverage(beverage: Beverage) {
    if (isWater(beverage)) return
    const confirmed = window.confirm(`Remover ${beverage.nome} da sua lista? Os registros anteriores serão mantidos.`)
    if (!confirmed) return

    setBeverageError('')
    setBeverageSuccess('')
    setRemovingBeverageId(beverage.id)
    try {
      await removeBeverage(beverage.id)
      setBeverages((current) => current.filter((item) => item.id !== beverage.id))
      setBeverageSuccess(`${beverage.nome} foi removida da sua lista. Os registros anteriores foram mantidos.`)
    } catch (requestError) {
      setBeverageError(getApiErrorMessage(requestError, 'Não foi possível remover a bebida.'))
    } finally {
      setRemovingBeverageId(null)
    }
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
      window.dispatchEvent(new Event('hydrates:reminders-updated'))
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

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProfileError('')
    setProfileSuccess('')
    if (!profileForm.nome.trim()) {
      setProfileError('Informe seu nome.')
      return
    }

    setProfileSaving(true)
    try {
      await updateProfile(profileForm.nome.trim(), profileForm.email.trim())
      setProfileSuccess('Seu perfil foi atualizado.')
    } catch (requestError) {
      setProfileError(getApiErrorMessage(requestError, 'Não foi possível atualizar seu perfil.'))
    } finally {
      setProfileSaving(false)
    }
  }

  async function requestNotificationPermission() {
    if (typeof Notification === 'undefined') {
      setNotificationPermission('unsupported')
      return
    }
    try {
      setNotificationPermission(await Notification.requestPermission())
    } catch {
      setNotificationPermission(Notification.permission)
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
                <div className="notification-delivery-status">
                  {notificationPermission === 'granted' ? (
                    <p className="notification-status granted">Notificações do navegador permitidas. Elas chegam nos horários acima enquanto o Hydrates estiver aberto.</p>
                  ) : notificationPermission === 'default' ? (
                    <div className="notification-permission"><p>Permita notificações para receber lembretes enquanto o Hydrates estiver aberto.</p><button type="button" onClick={requestNotificationPermission}>Permitir notificações</button></div>
                  ) : notificationPermission === 'denied' ? (
                    <p className="notification-status">As notificações estão bloqueadas no navegador. Libere a permissão do site nas configurações do navegador.</p>
                  ) : (
                    <p className="notification-status">Este navegador não oferece suporte a notificações.</p>
                  )}
                  <p className="agenda-disclaimer">Os lembretes dependem do navegador e não são enviados quando ele está fechado.</p>
                </div>
              </>
            ) : <div className="dashboard-skeleton agenda-skeleton" aria-label="Carregando agenda" />}
          </section>

          <section className="settings-card account-settings-card">
            <div className="settings-card-heading">
              <span className="settings-icon soft" aria-hidden="true">○</span>
              <div><p className="card-kicker">SEU PERFIL</p><h2>Conta</h2></div>
            </div>
            {profileError && <div className="dashboard-alert error profile-alert" role="alert">{profileError}</div>}
            {profileSuccess && <div className="dashboard-alert success profile-alert" role="status">{profileSuccess}</div>}
            <form className="profile-form" onSubmit={handleProfileSubmit}>
              <div className="settings-field"><label htmlFor="profile-name">Nome</label><input id="profile-name" type="text" autoComplete="name" maxLength={100} value={profileForm.nome} onChange={(event) => { setProfileForm((current) => ({ ...current, nome: event.target.value })); setProfileError(''); setProfileSuccess('') }} required /></div>
              <div className="settings-field"><label htmlFor="profile-email">E-mail</label><input id="profile-email" type="email" autoComplete="email" maxLength={255} value={profileForm.email} onChange={(event) => { setProfileForm((current) => ({ ...current, email: event.target.value })); setProfileError(''); setProfileSuccess('') }} required /></div>
              <button className="settings-save-button" type="submit" disabled={profileSaving}>{profileSaving ? <><span className="spinner" aria-hidden="true" />Salvando...</> : 'Salvar perfil'}</button>
            </form>
          </section>
        </div>
      </div>

      <section className="settings-card beverage-manager-card">
        <div className="settings-card-heading beverage-manager-heading">
          <span className="settings-icon soft" aria-hidden="true">◉</span>
          <div><p className="card-kicker">SUA LISTA DE CONSUMO</p><h2>Gerenciar bebidas</h2><p>Adicione bebidas personalizadas e remova as opções que não usa.</p></div>
        </div>
        {beverageError && <div className="dashboard-alert error beverage-alert" role="alert">{beverageError}</div>}
        {beverageSuccess && <div className="dashboard-alert success beverage-alert" role="status">{beverageSuccess}</div>}
        <div className="beverage-manager-grid">
          <form className="beverage-create-form" onSubmit={handleAddBeverage}>
            <h3>Adicionar bebida</h3>
            <div className="settings-field"><label htmlFor="new-beverage-name">Nome</label><input id="new-beverage-name" type="text" maxLength={100} placeholder="Ex.: Água de coco" value={beverageName} onChange={(event) => { setBeverageName(event.target.value); setBeverageError(''); setBeverageSuccess('') }} required /></div>
            <div className="settings-field"><label htmlFor="new-beverage-factor">Fator de hidratação</label><div className="settings-input-with-unit"><input id="new-beverage-factor" type="number" min="0.01" max="1" step="0.01" inputMode="decimal" placeholder="0,80" value={hydrationFactor} onChange={(event) => { setHydrationFactor(event.target.value); setBeverageError(''); setBeverageSuccess('') }} required /><span>de 0,01 a 1,00</span></div><p>Esse valor determina quanto da bebida entra no cálculo de hidratação.</p></div>
            <button className="settings-save-button" type="submit" disabled={addingBeverage}>{addingBeverage ? <><span className="spinner" aria-hidden="true" />Adicionando...</> : 'Adicionar à minha lista'}</button>
          </form>

          <div className="beverage-list-panel">
            <div className="beverage-list-heading"><h3>Bebidas disponíveis</h3><span>{beveragesLoading ? 'Carregando…' : `${beverages.length} ${beverages.length === 1 ? 'opção' : 'opções'}`}</span></div>
            {beveragesLoading ? <div className="dashboard-skeleton beverage-list-skeleton" aria-label="Carregando bebidas" /> : beverages.length ? (
              <ul className="managed-beverage-list">
                {beverages.map((beverage) => {
                  const protectedWater = isWater(beverage)
                  const factor = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 0 }).format(beverage.fator_hidratacao)
                  return <li key={beverage.id}><span className="managed-beverage-icon" aria-hidden="true">滴</span><div className="managed-beverage-info"><strong>{beverage.nome}</strong><span>{beverage.usuario_id === null ? 'Do catálogo' : 'Adicionada por você'} · {factor} de hidratação</span></div>{protectedWater ? <span className="protected-water">Água protegida</span> : <button className="beverage-remove-button" type="button" onClick={() => handleRemoveBeverage(beverage)} disabled={removingBeverageId === beverage.id}>{removingBeverageId === beverage.id ? 'Removendo…' : 'Remover'}</button>}</li>
                })}
              </ul>
            ) : <div className="beverage-list-empty"><p>Nenhuma bebida disponível. Adicione uma opção para registrar seus consumos.</p></div>}
          </div>
        </div>
        <p className="beverage-manager-note">Água não pode ser removida. Opções do catálogo são ocultadas apenas para sua conta; bebidas que você adicionou são desativadas. Os registros anteriores permanecem no histórico.</p>
      </section>
      <div className="account-delete-settings-link"><DeleteAccountPanel /></div>
    </div>
  )
}
