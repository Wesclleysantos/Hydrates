import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthCard, AuthField, AuthLayout } from '../../components/auth/AuthLayout'
import { registerRequest } from '../../services/auth'
import { getApiErrorMessage } from '../../services/apiError'

type Fields = { nome: string; email: string; senha: string; confirmarSenha: string }
type FieldErrors = Partial<Record<keyof Fields, string>>

export default function CadastroPage() {
  const navigate = useNavigate()
  const [fields, setFields] = useState<Fields>({ nome: '', email: '', senha: '', confirmarSenha: '' })
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function updateField(field: keyof Fields, value: string) {
    setFields((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
    setError('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const nextErrors: FieldErrors = {}
    if (!fields.nome.trim()) nextErrors.nome = 'Informe seu nome.'
    if (fields.senha.length < 8) nextErrors.senha = 'A senha precisa ter pelo menos 8 caracteres.'
    if (fields.senha !== fields.confirmarSenha) nextErrors.confirmarSenha = 'As senhas não coincidem.'
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setLoading(true)
    try {
      await registerRequest({ nome: fields.nome.trim(), email: fields.email.trim(), senha: fields.senha })
      navigate('/login', { replace: true, state: { registrationSuccess: true } })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível criar sua conta. Tente novamente.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <AuthCard eyebrow="SEU PRÓXIMO PASSO" title="Crie sua conta" description="Comece uma rotina de hidratação mais consciente." footer={<>Já tem uma conta? <Link to="/login">Voltar ao login</Link></>}>
        {error && <div className="form-notice error" role="alert">{error}</div>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <AuthField id="nome" name="nome" label="Nome" type="text" autoComplete="name" placeholder="Como podemos te chamar?" required maxLength={100} value={fields.nome} onChange={(event) => updateField('nome', event.target.value)} error={fieldErrors.nome} />
          <AuthField id="email" name="email" label="E-mail" type="email" autoComplete="email" placeholder="voce@exemplo.com" required maxLength={255} value={fields.email} onChange={(event) => updateField('email', event.target.value)} error={fieldErrors.email} />
          <AuthField id="senha" name="senha" label="Senha" type="password" autoComplete="new-password" placeholder="Pelo menos 8 caracteres" required minLength={8} value={fields.senha} onChange={(event) => updateField('senha', event.target.value)} error={fieldErrors.senha} />
          <AuthField id="confirmar-senha" name="confirmarSenha" label="Confirme sua senha" type="password" autoComplete="new-password" placeholder="Digite a senha novamente" required value={fields.confirmarSenha} onChange={(event) => updateField('confirmarSenha', event.target.value)} error={fieldErrors.confirmarSenha} />
          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? <><span className="spinner" aria-hidden="true" />Criando conta...</> : 'Criar conta'}
          </button>
        </form>
      </AuthCard>
    </AuthLayout>
  )
}
