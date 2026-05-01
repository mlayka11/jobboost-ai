import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { useAuthStore } from '../store/authStore'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Sparkles, ArrowRight, Eye, EyeOff, Zap, FileSearch, MessageSquare } from 'lucide-react'
import toast from 'react-hot-toast'

export function LoginPage() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw]     = useState(false)
  const [loading, setLoading]   = useState(false)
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
    try { await login(email, password); navigate('/dashboard') }
    catch { toast.error(t('login.invalidCredentials')) }
    finally { setLoading(false) }
  }

  const highlights = [
    { icon: FileSearch,    text: 'AI-powered CV analysis & scoring' },
    { icon: Zap,           text: 'Cover letters generated in seconds' },
    { icon: MessageSquare, text: 'Mock interviews with an AI coach' },
  ]

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-[46%] flex-col justify-between p-12 relative overflow-hidden border-r border-white/[0.06]"
        style={{ background: 'linear-gradient(160deg, #100d2a 0%, #080618 60%, #0a0820 100%)' }}>
        {/* Decorative orbs */}
        <div aria-hidden className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.18) 0%, transparent 70%)' }} />
        <div aria-hidden className="absolute inset-0 dot-grid opacity-50 pointer-events-none" />

        <Link to="/" className="relative flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-brand flex items-center justify-center shadow-lg shadow-brand-900/50">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold text-lg text-white">JobBoost AI</span>
        </Link>

        <motion.div className="relative" initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3, duration: 0.6 }}>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-brand-500/25 bg-brand-500/8 text-brand-300 text-xs font-semibold uppercase tracking-wider mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse" />
            Powered by Mistral AI
          </div>
          <blockquote className="text-3xl font-black text-white leading-tight mb-3">
            {t('login.quote')}
          </blockquote>
          <p className="text-white/35 text-sm mb-10">{t('login.quoteAuthor')}</p>
          <div className="space-y-3">
            {highlights.map(({ icon: Icon, text }, i) => (
              <motion.div key={text} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + i * 0.1 }}
                className="flex items-center gap-3 px-4 py-3 rounded-xl border border-white/[0.07]"
                style={{ background: 'rgba(255,255,255,0.03)' }}>
                <div className="w-8 h-8 rounded-lg bg-brand-500/15 flex items-center justify-center flex-shrink-0">
                  <Icon className="h-4 w-4 text-brand-400" />
                </div>
                <span className="text-sm text-white/65">{text}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <div className="relative grid grid-cols-3 gap-3">
          {[['4', t('login.aiTools')], ['5 min', t('login.setupTime')], ['100%', t('login.freeToStart')]].map(([val, lbl]) => (
            <div key={String(lbl)} className="rounded-xl border border-white/[0.07] p-4 text-center" style={{ background: 'rgba(255,255,255,0.03)' }}>
              <p className="text-2xl font-black text-white mb-0.5">{val}</p>
              <p className="text-[11px] text-white/35">{lbl}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-16">
        <motion.div className="w-full max-w-md" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <Link to="/" className="lg:hidden flex items-center gap-2.5 justify-center mb-10">
            <div className="w-8 h-8 rounded-xl bg-gradient-brand flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-white">JobBoost AI</span>
          </Link>

          <div className="p-8 rounded-2xl border border-white/[0.07]" style={{ background: '#0d0b1e' }}>
            <h1 className="text-2xl font-black text-white mb-1.5">{t('login.welcomeBack')}</h1>
            <p className="text-white/35 text-sm mb-8">{t('login.signInSub')}</p>

            {sessionExpired && (
              <div className="flex items-start gap-3 rounded-xl bg-amber-500/10 border border-amber-500/20 px-4 py-3 mb-6">
                <span className="text-amber-400 leading-none mt-0.5">🔒</span>
                <p className="text-sm text-amber-200/80">Your session expired. Please sign in again.</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <Input label={t('common.email')} type="email" placeholder={t('login.emailPlaceholder')}
                value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" />
              <div className="relative">
                <Input label={t('common.password')} type={showPw ? 'text' : 'password'} placeholder="••••••••"
                  value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  className="absolute right-3.5 top-[38px] text-white/25 hover:text-white/60 transition-colors">
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="text-right -mt-2">
                <Link to="/forgot-password" className="text-xs text-white/30 hover:text-brand-400 transition-colors">
                  {t('login.forgotPassword')}
                </Link>
              </div>
              <Button type="submit" loading={loading} size="lg" className="w-full">
                {!loading && <ArrowRight className="h-4 w-4" />}
                {t('common.signIn')}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-white/35">
              {t('login.noAccount')}{' '}
              <Link to="/register" className="text-brand-400 hover:text-brand-300 font-semibold transition-colors">
                {t('login.createOneFree')}
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
