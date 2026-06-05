import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import SoldiersPage from './pages/SoldiersPage'
import SoldierProfilePage from './pages/SoldierProfilePage'
import ExercisesPage from './pages/ExercisesPage'
import WeaponsPage from './pages/WeaponsPage'
import TargetsPage from './pages/TargetsPage'
import SessionsPage from './pages/SessionsPage'
import SessionPage from './pages/SessionPage'
import ReportsPage from './pages/ReportsPage'
import UsersPage from './pages/UsersPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center text-stal">
      Завантаження…
    </div>
  )
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth()
  if (isLoading) return null
  return user?.role === 'admin' ? <>{children}</> : <Navigate to="/soldiers" replace />
}

function AppRoutes() {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center text-stal">
      Завантаження…
    </div>
  )

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/soldiers" replace /> : <LoginPage />}
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/soldiers" replace />} />
        <Route path="soldiers"      element={<SoldiersPage />} />
        <Route path="soldiers/:id"  element={<SoldierProfilePage />} />
        <Route path="exercises"     element={<ExercisesPage />} />
        <Route path="weapons"       element={<WeaponsPage />} />
        <Route path="targets"       element={<TargetsPage />} />
        <Route path="sessions"      element={<SessionsPage />} />
        <Route path="sessions/:id"  element={<SessionPage />} />
        <Route path="reports"       element={<ReportsPage />} />
        <Route path="users" element={<AdminRoute><UsersPage /></AdminRoute>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
