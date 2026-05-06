import { Link, useLocation } from 'react-router-dom'
import { Sparkles, Mail } from 'lucide-react'
import { ExperienceBackground } from '../components/ExperienceBackground'

export function CheckEmailPage() {
  const { state } = useLocation()
  const email = (state as { email?: string } | null)?.email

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
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-500/20 bg-violet-500/10">
              <Mail className="h-8 w-8 text-violet-300" />
            </div>

            <h1 className="text-2xl font-black text-white">Check your email</h1>
            <p className="mt-3 text-sm text-white/50">
              We sent a verification link to{' '}
              {email ? <strong className="text-white/80">{email}</strong> : 'your email address'}.
              <br />
              Click the link to activate your account.
            </p>

            <div className="mt-6 rounded-xl border border-white/[0.06] bg-white/[0.03] p-4 text-left text-xs text-white/40 space-y-1">
              <p>• The link expires in <strong className="text-white/60">24 hours</strong></p>
              <p>• Check your spam folder if you don't see it</p>
            </div>

            <p className="mt-8 text-sm text-white/40">
              Already verified?{' '}
              <Link to="/login" className="font-bold text-cyan-200 hover:text-cyan-100">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
