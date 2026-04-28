import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api } from '../api/client'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Sparkles, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import type { AxiosError } from 'axios'

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { t } = useTranslation()

  const mismatch = confirm.length > 0 && password !== confirm

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== confirm) { toast.error(t('register.passwordMismatch')); return }
    setLoading(true)
    try {
      await api.post('/auth/reset-password', { token, new_password: password })
      toast.success(t('login.passwordReset'))
      navigate('/login')
    } catch (err) {
      const detail = (err as AxiosError<{ detail: string }>).response?.data?.detail
      toast.error(detail ?? t('common.error'))
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-surface-0 flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-white/50 mb-4">{t('login.invalidResetLink')}</p>
          <Link to="/forgot-password" className="text-brand-400 hover:text-brand-300 text-sm">{t('login.requestNewLink')}</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface-0 flex items-center justify-center p-6">
      <div className="w-full max-w-md animate-slide-up">
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-8 h-8 rounded-lg bg-gradient-brand flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold text-white tracking-tight">JobBoost AI</span>
        </div>

        <h1 className="text-2xl font-bold text-white mb-1.5">{t('login.newPassword')}</h1>
        <p className="text-white/40 text-sm mb-8">{t('login.newPasswordSub')}</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Input
              label={t('profile.newPassword')}
              type={showPw ? 'text' : 'password'}
              placeholder={t('register.passwordPlaceholder')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="button" onClick={() => setShowPw((v) => !v)}
              className="absolute right-3 top-[34px] text-white/30 hover:text-white/60 transition-colors">
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <Input
            label={t('profile.confirmNewPassword')}
            type="password"
            placeholder="••••••••"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />
          {mismatch && <p className="text-xs text-red-400 -mt-2">{t('register.passwordMismatch')}</p>}

          <Button type="submit" loading={loading} disabled={mismatch} size="lg" className="w-full">
            {t('login.setNewPassword')}
          </Button>
        </form>
      </div>
    </div>
  )
}
