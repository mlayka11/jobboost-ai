import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Sparkles, CheckCircle2, XCircle, Loader2 } from 'lucide-react'
import { ExperienceBackground } from '../components/ExperienceBackground'
import { api } from '../api/client'
import { AxiosError } from 'axios'

type State = 'loading' | 'success' | 'error'

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const [state, setState] = useState<State>('loading')
  const [errorMsg, setErrorMsg] = useState('Invalid or expired verification link.')

  useEffect(() => {
    const token = searchParams.get('token')
    if (!token) {
      setState('error')
      return
    }
    api.get(`/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then(() => setState('success'))
      .catch((err: AxiosError) => {
        const detail = (err.response?.data as { detail?: string })?.detail
        if (detail) setErrorMsg(detail)
        setState('error')
      })
  }, [searchParams])

  return (
    <div className="experience-shell min-h-screen overflow-x-hidden text-white">
      <ExperienceBackground variant="auth" />
      <div className="flex min-h-screen flex-col items-center justify-center px-5">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-10 flex items-center justify-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06]">
              <Sparkles className="h-4 w-4 text-cyan-200" />
            </span>
            <span className="text-sm font-black text-white">JobBoost AI</span>
          </Link>

          <div className="surface-panel rounded-2xl p-8 text-center">
            {state === 'loading' && (
              <>
                <Loader2 className="mx-auto mb-4 h-12 w-12 animate-spin text-violet-400" />
                <h1 className="text-xl font-black text-white">Verifying your email…</h1>
              </>
            )}

            {state === 'success' && (
              <>
                <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10">
                  <CheckCircle2 className="h-8 w-8 text-emerald-300" />
                </div>
                <h1 className="text-2xl font-black text-white">Email verified!</h1>
                <p className="mt-3 text-sm text-white/50">Your account is now active. You can sign in.</p>
                <Link
                  to="/login"
                  className="mt-8 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-violet-500"
                >
                  Sign in
                </Link>
              </>
            )}

            {state === 'error' && (
              <>
                <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
                  <XCircle className="h-8 w-8 text-red-400" />
                </div>
                <h1 className="text-2xl font-black text-white">Verification failed</h1>
                <p className="mt-3 text-sm text-white/50">{errorMsg}</p>
                <Link
                  to="/register"
                  className="mt-8 inline-flex items-center gap-2 rounded-xl border border-white/10 px-6 py-3 text-sm font-bold text-white/70 transition-colors hover:text-white"
                >
                  Back to register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
