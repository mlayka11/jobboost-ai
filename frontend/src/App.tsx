import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'

import { useAuthStore } from './store/authStore'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Layout } from './components/Layout'
import { ErrorBoundary } from './components/ErrorBoundary'
import { CursorGlow } from './components/CursorGlow'
import { CommandPalette } from './components/CommandPalette'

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
import { SkillGapsPage }         from './pages/SkillGapsPage'
import { PublicInterviewsPage }  from './pages/PublicInterviewsPage'
import { ATSScannerPage }        from './pages/ATSScannerPage'
import { AnalyticsPage }         from './pages/AnalyticsPage'
import { OfferComparePage }      from './pages/OfferComparePage'
import { LinkedInOptimizerPage } from './pages/LinkedInOptimizerPage'
import { CVDiffPage }            from './pages/CVDiffPage'
import { PublicCVPage }          from './pages/PublicCVPage'
import { NotFoundPage }     from './pages/NotFoundPage'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

function AppRoutes() {
  const { loadUser } = useAuthStore()
  const location = useLocation()
  useEffect(() => { loadUser() }, [loadUser])

  return (
    <Routes location={location}>
      {/* Public pages — each handles its own entry animation internally */}
      <Route path="/"                element={<LandingPage />} />
      <Route path="/login"           element={<LoginPage />} />
      <Route path="/register"        element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password"  element={<ResetPasswordPage />} />
      <Route path="/interviews"      element={<PublicInterviewsPage />} />
      <Route path="/cv/:token"       element={<PublicCVPage />} />

      {/* Authenticated pages — Layout.tsx handles content transitions via its own AnimatePresence */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/dashboard"         element={<DashboardPage />} />
          <Route path="/documents"         element={<DocumentsPage />} />
          <Route path="/analyse"           element={<AnalysePage />} />
          <Route path="/applications"      element={<ApplicationsPage />} />
          <Route path="/cv-builder"        element={<CVBuilderPage />} />
          <Route path="/interview-sim"     element={<InterviewSimPage />} />
          <Route path="/interview-reports" element={<InterviewReportsPage />} />
          <Route path="/skill-gaps"        element={<SkillGapsPage />} />
          <Route path="/ats-scanner"       element={<ATSScannerPage />} />
          <Route path="/analytics"         element={<AnalyticsPage />} />
          <Route path="/offer-compare"     element={<OfferComparePage />} />
          <Route path="/linkedin"          element={<LinkedInOptimizerPage />} />
          <Route path="/cv-diff"           element={<CVDiffPage />} />
          <Route path="/history"           element={<HistoryPage />} />
          <Route path="/profile"           element={<ProfilePage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        {/* ── Animated aurora orbs (behind everything) ── */}
        <div aria-hidden className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
          <div className="animate-orb-1 absolute rounded-full opacity-[0.22]"
            style={{ background: 'radial-gradient(circle, #7c3aed, transparent 70%)', width: '72vw', height: '72vh', top: '-18%', left: '-8%', filter: 'blur(72px)' }} />
          <div className="animate-orb-2 absolute rounded-full opacity-[0.16]"
            style={{ background: 'radial-gradient(circle, #4f46e5, transparent 70%)', width: '60vw', height: '62vh', bottom: '-14%', right: '-8%', filter: 'blur(72px)' }} />
          <div className="animate-orb-3 absolute rounded-full opacity-[0.10]"
            style={{ background: 'radial-gradient(circle, #0ea5e9, transparent 70%)', width: '50vw', height: '52vh', top: '-8%', right: '-6%', filter: 'blur(80px)' }} />
        </div>

        {/* ── Noise texture (subtle grain for depth) ── */}
        <div
          aria-hidden
          className="fixed inset-0 pointer-events-none select-none"
          style={{
            zIndex: 9999,
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)'/%3E%3C/svg%3E")`,
            backgroundRepeat: 'repeat',
            backgroundSize: '200px 200px',
            opacity: 0.032,
            mixBlendMode: 'overlay',
          }}
        />

        {/* ── Cursor spotlight (above bg, below content) ── */}
        <CursorGlow />

        <ErrorBoundary>
          <AppRoutes />
        </ErrorBoundary>

        {/* ── Global command palette ── */}
        <CommandPalette />

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              background: 'rgba(10,8,24,0.95)',
              color: '#f0eeff',
              border: '1px solid rgba(255,255,255,0.09)',
              borderRadius: '14px',
              fontSize: '13px',
              fontWeight: 500,
              boxShadow: '0 8px 40px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.05)',
              backdropFilter: 'blur(16px)',
              padding: '12px 16px',
            },
            success: {
              iconTheme: { primary: '#10b981', secondary: '#f0eeff' },
              style: { borderColor: 'rgba(16,185,129,0.25)' },
            },
            error: {
              iconTheme: { primary: '#f87171', secondary: '#f0eeff' },
              style: { borderColor: 'rgba(248,113,113,0.25)' },
            },
          }}
        />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
