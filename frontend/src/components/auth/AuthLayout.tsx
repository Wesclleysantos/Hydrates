import type { InputHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth-page">
      <section className="auth-story" aria-label="Sobre o Hydrates">
        <Link className="auth-brand" to="/login"><span className="auth-brand-mark" aria-hidden="true">滴</span>hydrates</Link>
        <div className="story-copy">
          <p className="eyebrow">UM CUIDADO DE CADA VEZ</p>
          <h1>Seu bem-estar começa com um gole.</h1>
          <p>Acompanhe sua hidratação e construa uma rotina mais leve, no seu ritmo.</p>
        </div>
        <div className="water-art" aria-hidden="true"><span className="water-drop">滴</span><span className="water-orbit orbit-one" /><span className="water-orbit orbit-two" /></div>
        <p className="story-note">Pequenos goles, bons hábitos.</p>
      </section>
      <section className="auth-main">{children}</section>
    </main>
  )
}

type AuthCardProps = { eyebrow: string; title: string; description: string; children: ReactNode; footer: ReactNode }

export function AuthCard({ eyebrow, title, description, children, footer }: AuthCardProps) {
  return (
    <div className="auth-card-wrap">
      <div className="auth-card-heading"><p className="eyebrow">{eyebrow}</p><h2>{title}</h2><p>{description}</p></div>
      <div className="auth-card">{children}</div>
      <div className="auth-footer">{footer}</div>
    </div>
  )
}

type AuthFieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }

export function AuthField({ label, id, error, ...inputProps }: AuthFieldProps) {
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...inputProps} />
      {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
    </div>
  )
}
