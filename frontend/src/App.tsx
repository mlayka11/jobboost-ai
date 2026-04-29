import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { AnimatePresence, motion } from 'framer-motion'

import { useAuthStore } from './store/authStore'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Layout } from './components/Layout'
import { ErrorBoundary } from './components/ErrorBoundary'

import { LandingPage }      from './pages/LandingPage'
import { LoginPage }        from './pages/LoginPage'
import { RegisterPage }     from './pages/RegisterPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { ResetPasswordPage }  from './pages/ResetPasswordPage'
import { DashboardPage }    from './pages/DashboardPage'
import { DocumentsPage }    from './pages/DocumentsPage'
import { AnalysePage }      from './pages/AnalysePage'
import { HistoryPage }      from './pages/HistoryPage'
import { ProfilePage }      from './pages/ProfilePage'
import { ApplicationsPage } from './pages/ApplicationsPage'
import { InterviewSimPage }     from './pages/InterviewSimPage'
import { CVBuilderPage }         from './pages/CVBuilderPage'
import { InterviewReportsPage }  from './pages/InterviewReportsPage'
import { NotFoundPage }     from './pages/NotFoundPage'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

const pageTransition = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit:    { opacity: 0, y: -6 },
  transition: { duration: 0.2, ease: 'easeOut' as const },
}

function AppRoutes() {
  const { loadUser } = useAuthStore()
  const location = useLocation()
  useEffect(() => { loadUser() }, [loadUser])

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={location.pathname} {...pageTransition} style={{ minHeight: '100vh' }}>
        <Routes location={location}>
          <Route path="/"                element={<LandingPage />} />
          <Route path="/login"           element={<LoginPage />} />
          <Route path="/register"        element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password"  element={<ResetPasswordPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/dashboard"    element={<DashboardPage />} />
              <Route path="/documents"    element={<DocumentsPage />} />
              <Route path="/analyse"      element={<AnalysePage />} />
              <Route path="/applications" element={<ApplicationsPage />} />
              <Route path="/cv-builder"    element={<CVBuilderPage />} />
              <Route path="/interview-sim"       element={<InterviewSimPage />} />
              <Route path="/interview-reports"   element={<InterviewReportsPage />} />
              <Route path="/history"      element={<HistoryPage />} />
              <Route path="/profile"      element={<ProfilePage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ErrorBoundary>
          <AppRoutes />
        </ErrorBoundary>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#0d0b1e',
              color: '#f0eeff',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '14px',
              fontSize: '14px',
              boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
            },
            success: { iconTheme: { primary: '#8b5cf6', secondary: '#f0eeff' } },
            error:   { iconTheme: { primary: '#f87171', secondary: '#f0eeff' } },
          }}
        />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
