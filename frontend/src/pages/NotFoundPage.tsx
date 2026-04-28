import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '../store/authStore'
import { Sparkles, ArrowLeft } from 'lucide-react'
import { Button } from '../components/ui/Button'

export function NotFoundPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()

  return (
    <div className="min-h-screen bg-surface-0 flex items-center justify-center p-6">
      {/* Ambient glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand-600/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative text-center animate-slide-up max-w-md">
        <div className="flex items-center justify-center gap-2.5 mb-12">
          <div className="w-8 h-8 rounded-lg bg-gradient-brand flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold text-white tracking-tight">JobBoost AI</span>
        </div>

        <p className="text-8xl font-black text-white/5 select-none leading-none mb-4">404</p>
        <h1 className="text-2xl font-bold text-white mb-2">{t('notFound.title')}</h1>
        <p className="text-white/40 text-sm mb-8 leading-relaxed">{t('notFound.subtitle')}</p>

        <div className="flex items-center justify-center gap-3">
          <Link to={user ? '/dashboard' : '/'}>
            <Button size="lg">
              <ArrowLeft className="h-4 w-4" />
              {user ? t('notFound.goToDashboard') : t('notFound.goHome')}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
