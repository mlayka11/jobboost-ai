import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'

import { useAuthStore } from './store/authStore'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Layout } from './components/Layout'
import { ErrorBoundary } from './components/ErrorBoundary'
import { CommandPalette } from './components/CommandPalette'
import { CursorGlow } from './components/CursorGlow'
import { Skeleton } from './components/ui/Skeleton'

const LandingPage = lazy(() => import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })))
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })))
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })))
const CheckEmailPage = lazy(() => import('./pages/CheckEmailPage').then((m) => ({ default: m.CheckEmailPage })))
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage })))
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const DocumentsPage = lazy(() => import('./pages/DocumentsPage').then((m) => ({ default: m.DocumentsPage })))
const AnalysePage = lazy(() => import('./pages/AnalysePage').then((m) => ({ default: m.AnalysePage })))
const HistoryPage = lazy(() => import('./pages/HistoryPage').then((m) => ({ default: m.HistoryPage })))
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })))
const ApplicationsPage = lazy(() => import('./pages/ApplicationsPage').then((m) => ({ default: m.ApplicationsPage })))
const InterviewSimPage = lazy(() => import('./pages/InterviewSimPage').then((m) => ({ default: m.InterviewSimPage })))
const CVBuilderPage = lazy(() => import('./pages/CVBuilderPage').then((m) => ({ default: m.CVBuilderPage })))
const InterviewReportsPage = lazy(() => import('./pages/InterviewReportsPage').then((m) => ({ default: m.InterviewReportsPage })))
const SkillGapsPage = lazy(() => import('./pages/SkillGapsPage').then((m) => ({ default: m.SkillGapsPage })))
const PublicInterviewsPage = lazy(() => import('./pages/PublicInterviewsPage').then((m) => ({ default: m.PublicInterviewsPage })))
const ATSScannerPage = lazy(() => import('./pages/ATSScannerPage').then((m) => ({ default: m.ATSScannerPage })))
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })))
const OfferComparePage = lazy(() => import('./pages/OfferComparePage').then((m) => ({ default: m.OfferComparePage })))
const LinkedInOptimizerPage = lazy(() => import('./pages/LinkedInOptimizerPage').then((m) => ({ default: m.LinkedInOptimizerPage })))
const CVDiffPage = lazy(() => import('./pages/CVDiffPage').then((m) => ({ default: m.CVDiffPage })))
const PublicCVPage = lazy(() => import('./pages/PublicCVPage').then((m) => ({ default: m.PublicCVPage })))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })))
const CalendarPage    = lazy(() => import('./pages/CalendarPage').then(m => ({ default: m.CalendarPage })))
const CoverLetterPage = lazy(() => import('./pages/CoverLetterPage').then(m => ({ default: m.CoverLetterPage })))
const RemindersPage   = lazy(() => import('./pages/RemindersPage').then(m => ({ default: m.RemindersPage })))

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

function AppRoutes() {
  const { loadUser } = useAuthStore()
  const location = useLocation()
  useEffect(() => { loadUser() }, [loadUser])

  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes location={location}>
        {/* Public pages — each handles its own entry animation internally */}
        <Route path="/"                element={<LandingPage />} />
        <Route path="/login"           element={<LoginPage />} />
        <Route path="/register"        element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password"  element={<ResetPasswordPage />} />
        <Route path="/check-email"     element={<CheckEmailPage />} />
        <Route path="/verify-email"    element={<VerifyEmailPage />} />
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
            <Route path="/calendar"      element={<CalendarPage />} />
            <Route path="/cover-letter"  element={<CoverLetterPage />} />
            <Route path="/reminders"     element={<RemindersPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}

function RouteFallback() {
  return (
    <div className="relative z-10 min-h-screen p-6">
      <div className="mx-auto flex min-h-[60vh] max-w-6xl flex-col gap-5 pt-24">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-5 w-full max-w-xl" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ErrorBoundary>
          <AppRoutes />
        </ErrorBoundary>

        <CursorGlow />

        {/* ── Global command palette ── */}
        <CommandPalette />

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              background: 'rgba(13,17,23,0.96)',
              color: '#f4f7fb',
              border: '1px solid rgba(180,195,215,0.14)',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 500,
              boxShadow: '0 12px 32px rgba(0,0,0,0.32)',
              backdropFilter: 'blur(12px)',
              padding: '12px 16px',
            },
            success: {
              iconTheme: { primary: '#10b981', secondary: '#f4f7fb' },
              style: { borderColor: 'rgba(16,185,129,0.25)' },
            },
            error: {
              iconTheme: { primary: '#f87171', secondary: '#f4f7fb' },
              style: { borderColor: 'rgba(248,113,113,0.25)' },
            },
          }}
        />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
