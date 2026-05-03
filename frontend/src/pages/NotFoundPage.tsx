import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '../store/authStore'
import { Sparkles, ArrowLeft } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { ExperienceBackground } from '../components/ExperienceBackground'

export function NotFoundPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()

  return (
    <div className="relative min-h-screen bg-surface-0 flex items-center justify-center overflow-hidden p-6">
      <ExperienceBackground />

      <div className="surface-panel relative z-10 max-w-md rounded-2xl p-8 text-center animate-slide-up">
        <div className="flex items-center justify-center gap-2.5 mb-12">
          <div className="w-8 h-8 rounded-lg bg-gradient-brand flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold text-white tracking-tight">JobBoost AI</span>
        </div>

        <p className="text-cinematic text-8xl font-black text-white/10 select-none leading-none mb-4">404</p>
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
