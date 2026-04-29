import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '../store/authStore'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Sparkles, ArrowRight, CheckCircle2, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import { AxiosError } from 'axios'

export function RegisterPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const { register } = useAuthStore()
  const navigate = useNavigate()
  const { t } = useTranslation()

  const perks = [
    t('register.perk1'),
    t('register.perk2'),
    t('register.perk3'),
    t('register.perk4'),
  ]

  const passwordMismatch = confirmPassword.length > 0 && password !== confirmPassword
  const pwRules = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    digit: /[0-9]/.test(password),
  }
  const passwordValid = pwRules.length && pwRules.upper && pwRules.digit

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!passwordValid) {
      toast.error('Password must be at least 8 characters with one uppercase letter and one digit')
      return
    }
    if (password !== confirmPassword) {
      toast.error(t('register.passwordMismatch'))
      return
    }
    setLoading(true)
    try {
      await register(email, password, fullName)
      navigate('/dashboard')
    } catch (err) {
      let msg = t('register.registrationFailed')
      if (err instanceof AxiosError) {
        const detail = err.response?.data?.detail
        if (typeof detail === 'string') {
          msg = detail
        } else if (Array.isArray(detail) && detail.length > 0) {
          msg = detail[0]?.msg?.replace(/^Value error, /, '') ?? msg
        }
      }
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface-0 flex">
      {/* Left — branding panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden flex-col justify-between p-12">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-900/60 via-surface-1 to-surface-0" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand-600/15 rounded-full blur-[100px] pointer-events-none" />

        <Link to="/" className="relative flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-brand flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold text-white tracking-tight">JobBoost AI</span>
        </Link>

        <div className="relative">
          <h2 className="text-2xl font-bold text-white mb-6">
            {t('register.perksTitle')}
          </h2>
          <ul className="space-y-3">
            {perks.map((p) => (
              <li key={p} className="flex items-center gap-3 text-sm text-white/70">
                <CheckCircle2 className="h-4 w-4 text-brand-400 flex-shrink-0" />
                {p}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/25">
          {t('register.freeSub')}
        </p>
      </div>

      {/* Right — form panel */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md animate-slide-up">
          {/* Mobile logo */}
          <Link to="/" className="lg:hidden flex items-center gap-2 justify-center mb-10">
            <div className="w-8 h-8 rounded-lg bg-gradient-brand flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-white">JobBoost AI</span>
          </Link>

          <h1 className="text-2xl font-bold text-white mb-1.5">{t('register.createAccount')}</h1>
          <p className="text-white/40 text-sm mb-8">{t('register.createAccountSub')}</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label={t('common.fullName')}
              type="text"
              placeholder={t('register.fullNamePlaceholder')}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              autoComplete="name"
            />
            <Input
              label={t('common.email')}
              type="email"
              placeholder={t('register.emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />

            {/* Password with show/hide toggle */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-white/70">{t('common.password')}</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={t('register.passwordPlaceholder')}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  className="w-full rounded-xl bg-surface-2 border border-edge px-4 py-2.5 pr-11 text-sm text-white placeholder-white/25 outline-none transition-all duration-200 focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
                  tabIndex={-1}
                  aria-label={showPassword ? t('register.hidePassword') : t('register.showPassword')}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {password.length > 0 && (
                <div className="flex gap-3 flex-wrap mt-1">
                  {[
                    { ok: pwRules.length, label: '8+ chars' },
                    { ok: pwRules.upper, label: 'Uppercase' },
                    { ok: pwRules.digit, label: 'Number' },
                  ].map(({ ok, label }) => (
                    <span key={label} className={`flex items-center gap-1 text-xs transition-colors ${ok ? 'text-green-400' : 'text-white/30'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${ok ? 'bg-green-400' : 'bg-white/20'}`} />
                      {label}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-white/70">{t('register.confirmPassword')}</label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  placeholder={t('register.confirmPasswordPlaceholder')}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  className={`w-full rounded-xl bg-surface-2 border px-4 py-2.5 pr-11 text-sm text-white placeholder-white/25 outline-none transition-all duration-200 focus:ring-2 focus:ring-brand-500/40 ${passwordMismatch
                      ? 'border-red-500/60 focus:border-red-500/50'
                      : 'border-edge focus:border-brand-500/50'
                    }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
                  tabIndex={-1}
                  aria-label={showConfirm ? t('register.hidePassword') : t('register.showPassword')}
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {passwordMismatch && (
                <p className="text-xs text-red-400">{t('register.passwordMismatch')}</p>
              )}
            </div>

            <Button
              type="submit"
              loading={loading}
              disabled={passwordMismatch || (password.length > 0 && !passwordValid)}
              size="lg"
              className="w-full mt-2"
            >
              {!loading && <ArrowRight className="h-4 w-4" />}
              {t('register.createBtn')}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-white/40">
            {t('register.alreadyHaveAccount')}{' '}
            <Link to="/login" className="text-brand-400 hover:text-brand-300 font-medium transition-colors">
              {t('common.signIn')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
