import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { usersApi } from '../api/users'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Skeleton } from '../components/ui/Skeleton'
import { Sparkles, Lock, FileText, Zap, Briefcase, Star, Trash2, AlertTriangle } from 'lucide-react'
import toast from 'react-hot-toast'

export function ProfilePage() {
  const { user, loadUser, logout } = useAuthStore()
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState(user?.full_name ?? '')
  const [jobTitle, setJobTitle] = useState(user?.job_title ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')

  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [showDeleteZone, setShowDeleteZone] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['userStats'],
    queryFn: usersApi.stats,
  })

  const profileMut = useMutation({
    mutationFn: () => usersApi.updateProfile({ full_name: fullName, job_title: jobTitle, bio }),
    onSuccess: async () => {
      await loadUser()
      toast.success(t('profile.profileUpdated'))
    },
    onError: () => toast.error(t('profile.updateFailed')),
  })

  const deleteAccountMut = useMutation({
    mutationFn: () => usersApi.deleteAccount(),
    onSuccess: () => {
      logout()
      toast.success(t('profile.deleteAccountSuccess'))
      navigate('/')
    },
    onError: () => toast.error(t('profile.deleteAccountFailed')),
  })

  const passwordMut = useMutation({
    mutationFn: () => {
      if (newPw !== confirmPw) throw new Error(t('profile.passwordMismatch'))
      return usersApi.changePassword({ current_password: currentPw, new_password: newPw })
    },
    onSuccess: () => {
      toast.success(t('profile.passwordChanged'))
      setCurrentPw('')
      setNewPw('')
      setConfirmPw('')
    },
    onError: (err: { message?: string; response?: { data?: { detail?: string } } }) => {
      toast.error(err.response?.data?.detail ?? err.message ?? t('profile.changePasswordFailed'))
    },
  })

  const initials = user?.full_name
    ? user.full_name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : user?.email?.[0]?.toUpperCase() ?? '?'

  const memberSince = user
    ? new Date(user.created_at).toLocaleDateString(i18n.language === 'fr' ? 'fr-FR' : 'en-GB', {
        day: '2-digit', month: 'long', year: 'numeric',
      })
    : '—'

  const accountStats = [
    { icon: FileText, label: t('profile.statsDocuments'), value: stats?.total_documents ?? 0, color: 'text-brand-400', bg: 'bg-brand-500/10' },
    { icon: Zap, label: t('profile.statsAnalyses'), value: stats?.total_analyses ?? 0, color: 'text-sky-400', bg: 'bg-sky-500/10' },
    { icon: Briefcase, label: t('profile.statsApplications'), value: stats?.total_applications ?? 0, color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { icon: Star, label: t('profile.statsAvgScore'), value: stats?.avg_cv_score != null ? `${stats.avg_cv_score}/100` : '—', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  ]

  return (
    <div className="animate-fade-in space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-white">{t('profile.title')}</h1>
        <p className="text-white/40 text-sm mt-1">{t('profile.subtitle')}</p>
      </div>

      {/* Avatar + meta */}
      <div className="flex items-center gap-5 p-6 rounded-2xl bg-surface-1 border border-edge">
        <div className="flex-shrink-0 w-16 h-16 rounded-2xl bg-gradient-brand flex items-center justify-center text-2xl font-bold text-white select-none">
          {initials}
        </div>
        <div>
          <p className="text-base font-semibold text-white">{user?.full_name ?? '—'}</p>
          {user?.job_title && <p className="text-sm text-white/50">{user.job_title}</p>}
          <p className="text-xs text-white/30 mt-1">{user?.email}</p>
        </div>
        <div className="ml-auto text-right hidden sm:block">
          <p className="text-xs text-white/30">{t('profile.memberSince')}</p>
          <p className="text-sm text-white/50 font-medium">{memberSince}</p>
        </div>
      </div>

      {/* Account stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {accountStats.map(({ icon: Icon, label, value, color, bg }) => (
          <div key={label} className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-surface-1 border border-edge text-center">
            {statsLoading ? (
              <>
                <Skeleton className="w-9 h-9 rounded-xl" />
                <Skeleton className="h-5 w-8 mx-auto" />
                <Skeleton className="h-3 w-16 mx-auto" />
              </>
            ) : (
              <>
                <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center`}>
                  <Icon className={`h-4 w-4 ${color}`} />
                </div>
                <p className="text-lg font-bold text-white leading-none">{value}</p>
                <p className="text-xs text-white/40 leading-snug">{label}</p>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Edit form */}
      <div className="rounded-2xl bg-surface-1 border border-edge p-6 space-y-5">
        <h2 className="text-xs font-semibold text-white/50 uppercase tracking-widest">{t('profile.editProfile')}</h2>

        <div className="space-y-1">
          <p className="text-xs font-medium text-white/40 mb-1.5">{t('common.email')}</p>
          <p className="text-sm text-white/60 px-4 py-2.5 rounded-xl bg-surface-2 border border-edge">
            {user?.email}
          </p>
          <p className="text-xs text-white/25 px-1">{t('profile.emailCannotChange')}</p>
        </div>

        <Input
          label={t('common.fullName')}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Jane Doe"
        />

        <Input
          label={t('profile.jobTitle')}
          placeholder={t('profile.jobTitlePlaceholder')}
          value={jobTitle}
          onChange={(e) => setJobTitle(e.target.value)}
        />

        <div>
          <label className="block text-sm font-medium text-white/60 mb-2">{t('profile.bio')}</label>
          <textarea
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder={t('profile.bioPlaceholder')}
            maxLength={1000}
            className="w-full rounded-xl bg-surface-2 border border-edge px-4 py-3 text-sm text-white placeholder-white/20 resize-none focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/50 transition-all"
          />
          <p className="text-xs text-white/25 mt-1.5 text-right">{bio.length}/1000</p>
        </div>

        <Button
          onClick={() => profileMut.mutate()}
          loading={profileMut.isPending}
          size="lg"
        >
          <Sparkles className="h-4 w-4" />
          {t('profile.saveChanges')}
        </Button>
      </div>

      {/* Change password */}
      <div className="rounded-2xl bg-surface-1 border border-edge p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center">
            <Lock className="h-4 w-4 text-red-400" />
          </div>
          <h2 className="text-xs font-semibold text-white/50 uppercase tracking-widest">{t('profile.changePassword')}</h2>
        </div>

        <Input
          label={t('profile.currentPassword')}
          type="password"
          value={currentPw}
          onChange={(e) => setCurrentPw(e.target.value)}
          placeholder="••••••••"
        />
        <Input
          label={t('profile.newPassword')}
          type="password"
          value={newPw}
          onChange={(e) => setNewPw(e.target.value)}
          placeholder={t('register.passwordPlaceholder')}
        />
        <Input
          label={t('profile.confirmNewPassword')}
          type="password"
          value={confirmPw}
          onChange={(e) => setConfirmPw(e.target.value)}
          placeholder="••••••••"
        />

        <Button
          onClick={() => passwordMut.mutate()}
          loading={passwordMut.isPending}
          variant="secondary"
          size="lg"
          disabled={!currentPw || !newPw || !confirmPw}
        >
          <Lock className="h-4 w-4" />
          {t('profile.updatePassword')}
        </Button>
      </div>

      {/* Danger zone */}
      <div className="rounded-2xl bg-surface-1 border border-red-500/20 p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center">
            <AlertTriangle className="h-4 w-4 text-red-400" />
          </div>
          <h2 className="text-xs font-semibold text-red-400/80 uppercase tracking-widest">{t('profile.deleteAccount')}</h2>
        </div>

        <p className="text-sm text-white/40 leading-relaxed">{t('profile.deleteAccountWarning')}</p>

        {!showDeleteZone ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowDeleteZone(true)}
            className="border-red-500/30 text-red-400 hover:bg-red-500/10 hover:border-red-500/50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('profile.deleteAccount')}
          </Button>
        ) : (
          <div className="space-y-3 pt-2 border-t border-red-500/10">
            <p className="text-xs text-red-400/70">{t('profile.deleteAccountConfirm')}</p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder={i18n.language === 'fr' ? 'SUPPRIMER' : 'DELETE'}
              className="w-full rounded-xl bg-surface-2 border border-red-500/30 px-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-red-500/30 transition-all"
            />
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => { setShowDeleteZone(false); setDeleteConfirmText('') }}
              >
                {t('common.cancel')}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                loading={deleteAccountMut.isPending}
                disabled={deleteConfirmText !== (i18n.language === 'fr' ? 'SUPPRIMER' : 'DELETE')}
                onClick={() => deleteAccountMut.mutate()}
                className="border-red-500/40 text-red-400 hover:bg-red-500/10 disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t('profile.deleteAccount')}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
