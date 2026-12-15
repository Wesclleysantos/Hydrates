import { useState, type FormEvent } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { getApiErrorMessage } from '../../services/apiError'

export default function DeleteAccountPanel() {
  const { deleteAccount } = useAuth()
  const [password, setPassword] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!confirmed) {
      setError('Confirme que entende que a exclusão é permanente.')
      return
    }

    setLoading(true)
    try {
      await deleteAccount(password)
      window.location.replace('/login?deleted=1')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível excluir sua conta. Tente novamente.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="settings-card account-delete-card">
      <div className="settings-card-heading">
        <span className="settings-icon soft" aria-hidden="true">!</span>
        <div><p className="card-kicker">DADOS DA CONTA</p><h2>Excluir conta</h2></div>
      </div>
      <p className="account-delete-copy">A exclusão remove sua conta e os registros de hidratação associados. Essa ação é permanente e encerra sua sessão.</p>
      {error && <div className="dashboard-alert error profile-alert" role="alert">{error}</div>}
      <form className="account-deletion-form" onSubmit={handleSubmit}>
        <div className="settings-field">
          <label htmlFor="delete-account-password">Confirme sua senha atual</label>
          <input id="delete-account-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </div>
        <label className="account-delete-confirmation">
          <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
          <span>Entendo que minha conta e os dados associados serão excluídos e não poderão ser recuperados.</span>
        </label>
        <button className="account-delete-button" type="submit" disabled={loading || !password || !confirmed}>
          {loading ? <><span className="spinner" aria-hidden="true" />Excluindo...</> : 'Excluir minha conta permanentemente'}
        </button>
      </form>
    </section>
  )
}
