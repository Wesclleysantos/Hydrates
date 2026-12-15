import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthCard, AuthField, AuthLayout } from '../../components/auth/AuthLayout'
import { useAuth } from '../../contexts/AuthContext'
import { getApiErrorMessage } from '../../services/apiError'

type LocationState = { from?: { pathname?: string }; registrationSuccess?: boolean }

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as LocationState | null
  const accountDeleted = new URLSearchParams(location.search).get('deleted') === '1'
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email.trim(), senha)
      const target = state?.from?.pathname?.startsWith('/') ? state.from.pathname : '/dashboard'
      navigate(target, { replace: true })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível entrar. Tente novamente.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <AuthCard eyebrow="QUE BOM TER VOCÊ DE VOLTA" title="Entre na sua conta" description="Acesse seu espaço e continue cuidando de você." footer={<>Ainda não tem uma conta? <Link to="/cadastro">Criar conta</Link></>}>
        {state?.registrationSuccess && <div className="form-notice success" role="status">Cadastro realizado! Entre com seu e-mail e senha para continuar.</div>}
        {accountDeleted && <div className="form-notice success" role="status">Sua conta e os dados associados foram excluídos.</div>}
        {error && <div className="form-notice error" role="alert">{error}</div>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <AuthField id="email" name="email" label="E-mail" type="email" autoComplete="email" placeholder="voce@exemplo.com" required maxLength={255} value={email} onChange={(event) => setEmail(event.target.value)} />
          <AuthField id="senha" name="senha" label="Senha" type="password" autoComplete="current-password" placeholder="Sua senha" required value={senha} onChange={(event) => setSenha(event.target.value)} />
          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? <><span className="spinner" aria-hidden="true" />Entrando...</> : 'Entrar'}
          </button>
        </form>
      </AuthCard>
    </AuthLayout>
  )
}
