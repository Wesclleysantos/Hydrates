import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './layout/AppLayout'
import CadastroPage from './pages/Cadastro/CadastroPage'
import ConquistasPage from './pages/Conquistas/ConquistasPage'
import ConfiguracoesPage from './pages/Configuracoes/ConfiguracoesPage'
import DeleteAccountPage from './pages/DeleteAccount/DeleteAccountPage'
import DashboardPage from './pages/Dashboard/DashboardPage'
import HistoricoPage from './pages/Historico/HistoricoPage'
import LoginPage from './pages/Login/LoginPage'
import MetasPage from './pages/Metas/MetasPage'
import { RedirectAuthenticated, RequireAuth } from './routes/AuthRoutes'

export default function App() {
  return (
    <Routes>
      <Route element={<RedirectAuthenticated />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cadastro" element={<CadastroPage />} />
      </Route>
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/historico" element={<HistoricoPage />} />
          <Route path="/metas" element={<MetasPage />} />
          <Route path="/conquistas" element={<ConquistasPage />} />
          <Route path="/configuracoes" element={<ConfiguracoesPage />} />
          <Route path="/excluir-conta" element={<DeleteAccountPage />} />
        </Route>
      </Route>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
