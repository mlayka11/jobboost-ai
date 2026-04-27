import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '../store/authStore'
import { usersApi } from '../api/users'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'

export function ProfilePage() {
  const { user, loadUser } = useAuthStore()
  const qc = useQueryClient()
  const { t, i18n } = useTranslation()

  const [fullName, setFullName] = useState(user?.full_name ?? '')
  const [jobTitle, setJobTitle] = useState(user?.job_title ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')

  const mutation = useMutation({
    mutationFn: () => usersApi.updateProfile({ full_name: fullName, job_title: jobTitle, bio }),
    onSuccess: async () => {
      await loadUser()
      qc.invalidateQueries({ queryKey: ['user'] })
      toast.success(t('profile.profileUpdated'))
    },
    onError: () => toast.error(t('profile.updateFailed')),
  })

  const initials = user?.full_name
    ? user.full_name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : user?.email?.[0]?.toUpperCase() ?? '?'

  const memberSince = user
    ? new Date(user.created_at).toLocaleDateString(i18n.language === 'fr' ? 'fr-FR' : 'en-GB', {
      day: '2-digit', month: 'long', year: 'numeric',
    })
    : '—'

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

      {/* Edit form */}
      <div className="rounded-2xl bg-surface-1 border border-edge p-6 space-y-5">
        <h2 className="text-sm font-semibold text-white/50 uppercase tracking-widest">{t('profile.editProfile')}</h2>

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
          onClick={() => mutation.mutate()}
          loading={mutation.isPending}
          size="lg"
        >
          <Sparkles className="h-4 w-4" />
          {t('profile.saveChanges')}
        </Button>
      </div>
    </div>
  )
}
