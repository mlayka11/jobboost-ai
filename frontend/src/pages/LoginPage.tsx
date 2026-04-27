import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '../store/authStore'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Sparkles, ArrowRight, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const { login } = useAuthStore()
  const navigate = useNavigate()
  const { t } = useTranslation()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(email, password)
      navigate('/dashboard')
    } catch {
      toast.error(t('login.invalidCredentials'))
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
          <blockquote className="text-2xl font-semibold text-white/90 leading-snug mb-4">
            {t('login.quote')}
          </blockquote>
          <p className="text-white/40 text-sm">{t('login.quoteAuthor')}</p>
        </div>

        <div className="relative flex items-center gap-6">
          {[['4', t('login.aiTools')], ['5 min', t('login.setupTime')], ['100%', t('login.freeToStart')]].map(([val, lbl]) => (
            <div key={lbl}>
              <p className="text-2xl font-bold text-white">{val}</p>
              <p className="text-xs text-white/40">{lbl}</p>
            </div>
          ))}
        </div>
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

          <h1 className="text-2xl font-bold text-white mb-1.5">{t('login.welcomeBack')}</h1>
          <p className="text-white/40 text-sm mb-8">{t('login.signInSub')}</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label={t('common.email')}
              type="email"
              placeholder={t('login.emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            <div className="relative">
              <Input
                label={t('common.password')}
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-[34px] text-white/30 hover:text-white/60 transition-colors"
                aria-label={showPassword ? t('register.hidePassword') : t('register.showPassword')}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <Button
              type="submit"
              loading={loading}
              size="lg"
              className="w-full mt-2"
            >
              {!loading && <ArrowRight className="h-4 w-4" />}
              {t('common.signIn')}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-white/40">
            {t('login.noAccount')}{' '}
            <Link to="/register" className="text-brand-400 hover:text-brand-300 font-medium transition-colors">
              {t('login.createOneFree')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
