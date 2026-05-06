import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { useAuthStore } from '../store/authStore'
import { Button } from '../components/ui/Button'
import { FormAlert } from '../components/ui/FormAlert'
import { Input } from '../components/ui/Input'
import { ExperienceBackground } from '../components/ExperienceBackground'
import { getAuthErrorMessage } from '../utils/authErrors'
import {
  ArrowRight, BarChart3, Briefcase, Eye, EyeOff, FileSearch,
  MessageSquare, Sparkles, Target, Zap,
} from 'lucide-react'
import toast from 'react-hot-toast'

export function LoginPage() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw]     = useState(false)
  const [loading, setLoading]   = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const { login }               = useAuthStore()
  const navigate                = useNavigate()
  const { t }                   = useTranslation()

  const [sessionExpired] = useState(() => {
    const expired = !!sessionStorage.getItem('session_expired')
    if (expired) sessionStorage.removeItem('session_expired')
    return expired
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setFormError(null)

    try {
      await login(email.trim(), password)
      navigate('/dashboard')
    } catch (err) {
      const msg = getAuthErrorMessage(err, t, 'login')
      setFormError(msg)
      toast.error(msg)
    }
    finally { setLoading(false) }
  }

  const highlights = [
    { icon: FileSearch, text: t('login.cvSignal'), color: '#60a5fa' },
    { icon: Briefcase, text: t('login.appDossiers'), color: '#fbbf24' },
    { icon: MessageSquare, text: t('login.interviewPrep'), color: '#34d399' },
  ]

  return (
    <div className="experience-shell min-h-screen overflow-hidden text-white">
      <ExperienceBackground variant="auth" />
      <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
        <div className="relative hidden min-h-screen flex-col justify-between border-r border-white/[0.08] p-10 lg:flex">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06]">
              <Sparkles className="h-4 w-4 text-cyan-200" />
            </span>
            <span className="text-sm font-black text-white">JobBoost AI</span>
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65 }}
            className="max-w-xl"
          >
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-cyan-100">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              {t('login.returnToCommand')}
            </p>
            <blockquote className="text-5xl font-black leading-[1.02] tracking-normal text-white">
              {t('login.quote')}
            </blockquote>
            <p className="mt-4 text-sm text-white/38">{t('login.quoteAuthor')}</p>

            <div className="mt-10 grid gap-3">
              {highlights.map(({ icon: Icon, text, color }, i) => (
                <motion.div
                  key={text}
                  initial={{ opacity: 0, x: -18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 + i * 0.1 }}
                  className="surface-panel flex items-center gap-3 rounded-xl p-4"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg" style={{ background: `${color}18` }}>
                    <Icon className="h-5 w-5" style={{ color }} />
                  </span>
                  <span className="text-sm font-semibold text-white/70">{text}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <div className="grid grid-cols-3 gap-3">
            {[
              { value: '12+', label: t('login.aiTools'), icon: Zap },
              { value: '86', label: t('login.avgCvLift'), icon: Target },
              { value: 'Live', label: t('login.livePipeline'), icon: BarChart3 },
            ].map(({ value, label, icon: Icon }) => (
              <div key={label} className="rounded-xl border border-white/[0.08] bg-white/[0.035] p-4">
                <Icon className="mb-4 h-4 w-4 text-cyan-200" />
                <p className="text-2xl font-black text-white">{value}</p>
                <p className="mt-1 text-[11px] text-white/35">{label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
          <motion.div
            initial={{ opacity: 0, y: 22, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md"
          >
            <Link to="/" className="mb-10 flex items-center justify-center gap-2.5 lg:hidden">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06]">
                <Sparkles className="h-4 w-4 text-cyan-200" />
              </span>
              <span className="text-sm font-black text-white">JobBoost AI</span>
            </Link>

            <div className="surface-panel rounded-2xl p-7 sm:p-8">
              <h1 className="text-3xl font-black tracking-normal text-white">{t('login.welcomeBack')}</h1>
              <p className="mt-2 text-sm text-white/40">{t('login.signInSub')}</p>

              {sessionExpired && (
                <div className="mt-6">
                  <FormAlert tone="warning">{t('login.sessionExpired')}</FormAlert>
                </div>
              )}

              {formError && (
                <div className={sessionExpired ? 'mt-4' : 'mt-6'}>
                  <FormAlert id="login-error">{formError}</FormAlert>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                <Input
                  label={t('common.email')}
                  type="email"
                  placeholder={t('login.emailPlaceholder')}
                  value={email}
                  onChange={e => {
                    setEmail(e.target.value)
                    if (formError) setFormError(null)
                  }}
                  required
                  autoComplete="email"
                  autoFocus
                />

                <div className="relative">
                  <Input
                    label={t('common.password')}
                    type={showPw ? 'text' : 'password'}
                    placeholder="********"
                    value={password}
                    onChange={e => {
                      setPassword(e.target.value)
                      if (formError) setFormError(null)
                    }}
                    required
                    autoComplete="current-password"
                    aria-describedby={formError ? 'login-error' : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(v => !v)}
                    className="absolute right-3.5 top-[35px] rounded-md p-1 text-white/28 transition-colors hover:bg-white/[0.06] hover:text-white/70"
                    aria-label={showPw ? t('register.hidePassword') : t('register.showPassword')}
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="text-right -mt-2">
                  <Link to="/forgot-password" className="text-xs font-semibold text-white/35 transition-colors hover:text-cyan-200">
                    {t('login.forgotPassword')}
                  </Link>
                </div>

                <Button type="submit" loading={loading} size="lg" className="w-full">
                  {!loading && <ArrowRight className="h-4 w-4" />}
                  {loading ? t('login.signingIn') : t('common.signIn')}
                </Button>
              </form>

              <p className="mt-7 text-center text-sm text-white/38">
                {t('login.noAccount')}{' '}
                <Link to="/register" className="font-bold text-cyan-200 transition-colors hover:text-cyan-100">
                  {t('login.createOneFree')}
                </Link>
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
