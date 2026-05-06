import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api } from '../api/client'
import { Button } from '../components/ui/Button'
import { FormAlert } from '../components/ui/FormAlert'
import { Input } from '../components/ui/Input'
import { ExperienceBackground } from '../components/ExperienceBackground'
import { getAuthErrorMessage } from '../utils/authErrors'
import { Sparkles, ArrowLeft, CheckCircle2 } from 'lucide-react'
import toast from 'react-hot-toast'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [debugUrl, setDebugUrl] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const { t } = useTranslation()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setFormError(null)
    try {
      const res = await api.post<{ message: string; debug_url?: string }>('/auth/forgot-password', { email: email.trim() })
      setSent(true)
      if (res.data.debug_url) setDebugUrl(res.data.debug_url)
    } catch (err) {
      const msg = getAuthErrorMessage(err, t, 'forgotPassword')
      setFormError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="experience-shell min-h-screen flex items-center justify-center overflow-hidden p-6 text-white">
      <ExperienceBackground variant="auth" />
      <div className="surface-panel w-full max-w-md rounded-2xl p-7 animate-slide-up sm:p-8">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-sm text-white/40 hover:text-white/70 transition-colors mb-8">
          <ArrowLeft className="h-4 w-4" /> {t('login.backToLogin')}
        </Link>

        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-9 h-9 rounded-lg border border-white/10 bg-white/[0.06] flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-cyan-200" />
          </div>
          <span className="font-bold text-white tracking-tight">JobBoost AI</span>
        </div>

        {sent ? (
          <div className="text-center">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-300/20 flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 className="h-7 w-7 text-emerald-400" />
            </div>
            <h1 className="text-xl font-bold text-white mb-2">{t('login.resetSent')}</h1>
            <p className="text-white/40 text-sm leading-relaxed mb-6">{t('login.resetSentSub')}</p>

            {/* Dev-mode helper: show the reset link directly */}
            {debugUrl && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-4 mb-6 text-left">
                <p className="text-xs font-semibold text-amber-400 mb-2">Dev mode — reset link:</p>
                <a href={debugUrl} className="text-xs text-amber-300 break-all hover:underline">{debugUrl}</a>
              </div>
            )}

            <Link to="/login" className="text-brand-400 hover:text-brand-300 text-sm font-medium transition-colors">
              {t('login.backToLogin')}
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-3xl font-black tracking-normal text-white mb-1.5">{t('login.forgotPassword')}</h1>
            <p className="text-white/40 text-sm mb-8">{t('login.forgotSub')}</p>

            {formError && (
              <div className="mb-4">
                <FormAlert id="forgot-password-error">{formError}</FormAlert>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label={t('common.email')}
                type="email"
                placeholder={t('login.emailPlaceholder')}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (formError) setFormError(null)
                }}
                required
                autoComplete="email"
                aria-describedby={formError ? 'forgot-password-error' : undefined}
              />
              <Button type="submit" loading={loading} size="lg" className="w-full">
                {t('login.sendResetLink')}
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
