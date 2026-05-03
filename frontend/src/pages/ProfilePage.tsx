import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { usersApi } from '../api/users'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Skeleton } from '../components/ui/Skeleton'
import { Sparkles, Lock, FileText, Zap, Briefcase, Star, Trash2, AlertTriangle, UserRound } from 'lucide-react'
import { PageGrid, PageHero } from '../components/PageChrome'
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
    <PageGrid wide>
      <PageHero
        eyebrow="Account cockpit"
        title={t('profile.title')}
        subtitle={t('profile.subtitle')}
        icon={UserRound}
        accent="#34d399"
        metrics={[
          { label: t('profile.statsDocuments'), value: statsLoading ? '...' : stats?.total_documents ?? 0 },
          { label: t('profile.statsAnalyses'), value: statsLoading ? '...' : stats?.total_analyses ?? 0 },
          { label: t('profile.statsApplications'), value: statsLoading ? '...' : stats?.total_applications ?? 0 },
          { label: t('profile.memberSince'), value: memberSince },
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-6">

      {/* Avatar + meta */}
          <div className="surface-panel relative overflow-hidden rounded-2xl p-6">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/50 to-transparent" />
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="relative flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-2xl border border-emerald-300/25 bg-emerald-400/10 text-3xl font-black text-white shadow-[0_0_50px_rgba(52,211,153,0.18)] select-none">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xl font-black text-white">{user?.full_name ?? '-'}</p>
                {user?.job_title && <p className="mt-1 text-sm text-emerald-200/70">{user.job_title}</p>}
                <p className="mt-2 truncate text-xs font-medium text-white/35">{user?.email}</p>
              </div>
            </div>
            <div className="mt-6 rounded-xl border border-white/[0.08] bg-black/20 p-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-white/28">{t('profile.memberSince')}</p>
              <p className="mt-1 text-sm font-semibold text-white/60">{memberSince}</p>
            </div>
          </div>

      {/* Account stats */}
          <div className="grid grid-cols-2 gap-3">
            {accountStats.map(({ icon: Icon, label, value, color, bg }) => (
              <div key={label} className="magnetic-card flex min-h-[132px] flex-col justify-between rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4 text-left">
                {statsLoading ? (
                  <>
                    <Skeleton className="w-9 h-9 rounded-xl" />
                    <Skeleton className="h-6 w-10" />
                    <Skeleton className="h-3 w-20" />
                  </>
                ) : (
                  <>
                    <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center`}>
                      <Icon className={`h-4 w-4 ${color}`} />
                    </div>
                    <div>
                      <p className="text-2xl font-black leading-none text-white">{value}</p>
                      <p className="mt-1 text-xs leading-snug text-white/40">{label}</p>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">

      {/* Edit form */}
          <div className="surface-panel rounded-2xl p-6 space-y-5">
            <h2 className="text-xs font-semibold text-white/50 uppercase tracking-widest">{t('profile.editProfile')}</h2>

            <div className="space-y-1">
              <p className="text-xs font-medium text-white/40 mb-1.5">{t('common.email')}</p>
              <p className="text-sm text-white/60 px-4 py-2.5 rounded-xl border border-white/[0.08] bg-black/20">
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
                className="w-full rounded-xl bg-black/20 border border-white/[0.08] px-4 py-3 text-sm text-white placeholder-white/20 resize-none focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/50 transition-all"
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
          <div className="surface-panel rounded-2xl p-6 space-y-5">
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
          <div className="surface-panel rounded-2xl border-red-500/20 p-6 space-y-4">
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
      </div>
    </PageGrid>
  )
}
