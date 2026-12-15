import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import ReminderScheduler from '../components/notifications/ReminderScheduler'

const links = [
  ['Dashboard', '/dashboard'],
  ['Histórico', '/historico'],
  ['Metas', '/metas'],
  ['Conquistas', '/conquistas'],
  ['Configurações', '/configuracoes'],
]

export default function AppLayout() {
  const { user, logout } = useAuth()
  return (
    <div className="app-shell">
      <ReminderScheduler />
      <header className="topbar">
        <NavLink className="brand" to="/dashboard" aria-label="Hydrates, início">
          <span className="brand-mark" aria-hidden="true">滴</span>hydrates
        </NavLink>
        <nav className="main-nav" aria-label="Navegação principal">
          {links.map(([label, to]) => (
            <NavLink key={to} to={to} className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="account-actions">
          <span className="account-name">Olá, {user?.nome}</span>
          <button className="account-link logout-button" type="button" onClick={logout}>Sair</button>
        </div>
      </header>
      <main className="page-content"><Outlet /></main>
      <footer className="footer">Pequenos goles, bons hábitos.</footer>
    </div>
  )
}
