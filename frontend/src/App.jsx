import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import DashboardPage from './pages/DashboardPage'
import FormPage from './pages/FormPage'
import InvestmentPage from './pages/InvestmentPage'
import LoginPage from './pages/LoginPage'
import PlanPage from './pages/PlanPage'
import useStore from './store/useStore'

function ProtectedRoute({ children }) {
  const isLoggedIn = useStore((s) => s.isLoggedIn)
  return isLoggedIn ? children : <Navigate to="/login" replace />
}

function FormGuard({ children }) {
  const isLoggedIn = useStore((s) => s.isLoggedIn)
  const formCompleted = useStore((s) => s.formCompleted)
  if (!isLoggedIn) return <Navigate to="/login" replace />
  if (!formCompleted) return <Navigate to="/form" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/form"
          element={
            <ProtectedRoute>
              <FormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <FormGuard>
              <DashboardPage />
            </FormGuard>
          }
        />
        <Route
          path="/plan"
          element={
            <FormGuard>
              <PlanPage />
            </FormGuard>
          }
        />
        <Route
          path="/investments"
          element={
            <FormGuard>
              <InvestmentPage />
            </FormGuard>
          }
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
