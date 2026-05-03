import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '../components/ui/Button'
import { PageGrid, PageHero } from '../components/PageChrome'
import type { CVBuilderData, SavedCV } from '../types'
import { ChevronLeft, ChevronRight, Check, Save, FolderOpen, X, Trash2, Share2, Copy, Link, FileText } from 'lucide-react'
import { cvBuilderApi } from '../api/cvBuilder'
import toast from 'react-hot-toast'
import { clsx } from 'clsx'
import { STEPS, EMPTY_DATA, PersonalStep, ExperienceStep, EducationStep, ExtrasStep, ExportStep } from './CVBuilderPage.steps'
import { useSavedCVs, useSaveCV, useUpdateSavedCV, useDeleteSavedCV } from '../hooks/useCVBuilder'

export function CVBuilderPage() {
  const { t } = useTranslation()
  const [step, setStep] = useState(0)
  const [data, setData] = useState<CVBuilderData>(EMPTY_DATA)

  const [savedId, setSavedId] = useState<string | null>(null)
  const [savedName, setSavedName] = useState('')
  const [showSaveForm, setShowSaveForm] = useState(false)
  const [showPanel, setShowPanel] = useState(false)
  const [shareToken, setShareToken] = useState<string | null>(null)
  const [shareLoading, setShareLoading] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  const canGoNext = step < STEPS.length - 1
  const canGoPrev = step > 0

  const savedQuery = useSavedCVs()
  const saveMut = useSaveCV()
  const updateMut = useUpdateSavedCV()
  const deleteMut = useDeleteSavedCV()

  const handleSave = () => {
    if (savedId) {
      updateMut.mutate({ id: savedId, data })
    } else {
      setSavedName(data.full_name ? `${data.full_name} CV` : '')
      setShowSaveForm(true)
      setShowPanel(false)
    }
  }

  const handleConfirmSave = () => {
    const name = savedName.trim() || `${data.full_name || 'Untitled'} CV`
    saveMut.mutate({ name, data }, {
      onSuccess: (saved) => {
        setSavedId(saved.id)
        setSavedName(saved.name)
        setShowSaveForm(false)
      },
    })
  }

  const loadCV = (saved: SavedCV) => {
    setData(saved.data as CVBuilderData)
    setSavedId(saved.id)
    setSavedName(saved.name)
    setShareToken(saved.share_token ?? null)
    setShowPanel(false)
    setStep(0)
  }

  const handleShare = async () => {
    if (!savedId) return
    setShareLoading(true)
    try {
      if (shareToken) {
        await cvBuilderApi.unshareCV(savedId)
        setShareToken(null)
        toast.success('Sharing disabled')
      } else {
        const res = await cvBuilderApi.shareCV(savedId)
        setShareToken(res.share_token)
        toast.success('Share link created!')
      }
    } catch {
      toast.error('Failed to update sharing')
    } finally {
      setShareLoading(false)
    }
  }

  const copyShareLink = async () => {
    if (!shareToken) return
    await navigator.clipboard.writeText(`${window.location.origin}/cv/${shareToken}`)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2000)
  }

  const startNewCV = () => {
    setData(EMPTY_DATA)
    setSavedId(null)
    setSavedName('')
    setStep(0)
    setShowPanel(false)
  }

  const stepContent = [
    <PersonalStep data={data} onChange={setData} />,
    <ExperienceStep data={data} onChange={setData} />,
    <EducationStep data={data} onChange={setData} />,
    <ExtrasStep data={data} onChange={setData} />,
    <ExportStep data={data} onOptimized={setData} />,
  ]

  return (
    <PageGrid wide>
      <PageHero
        eyebrow="CV foundry"
        title={t('cvBuilder.title')}
        subtitle={savedId ? <span className="text-brand-400/70">{savedName}</span> : t('cvBuilder.subtitle')}
        icon={FileText}
        accent="#60a5fa"
        metrics={[
          { label: 'Step', value: `${step + 1}/${STEPS.length}` },
          { label: 'Saved CVs', value: savedQuery.data?.length ?? 0 },
          { label: 'Experience', value: data.experience.length },
          { label: 'Share state', value: shareToken ? 'Live' : 'Private' },
        ]}
        actions={
          <>
          <button
            onClick={() => { setShowPanel(!showPanel); setShowSaveForm(false) }}
            className={clsx(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all',
              showPanel
                ? 'bg-surface-2 border-brand-500/30 text-brand-300'
                : 'border-edge text-white/40 hover:text-white/70 hover:border-edge',
            )}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t('cvBuilder.mySavedCVs')}</span>
          </button>
          <button
            onClick={handleSave}
            disabled={saveMut.isPending || updateMut.isPending}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-brand-500/30 bg-brand-500/10 text-brand-300 hover:bg-brand-500/20 transition-all disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {saveMut.isPending || updateMut.isPending ? '...' : savedId ? t('cvBuilder.update') : t('cvBuilder.save')}
            </span>
          </button>
          {savedId && (
            <button
              onClick={handleShare}
              disabled={shareLoading}
              className={clsx(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all disabled:opacity-50',
                shareToken
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                  : 'border-edge text-white/40 hover:text-white/70 hover:border-edge',
            )}
          >
            <Share2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{shareToken ? 'Shared' : 'Share'}</span>
          </button>
          )}
          </>
        }
      />

      {/* Inline save-name form */}
      <AnimatePresence>
        {showSaveForm && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="surface-panel flex items-center gap-3 rounded-2xl border-brand-500/30 p-4"
          >
            <input
              autoFocus
              value={savedName}
              onChange={(e) => setSavedName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleConfirmSave()
                if (e.key === 'Escape') setShowSaveForm(false)
              }}
              placeholder={t('cvBuilder.saveNamePlaceholder')}
              className="flex-1 rounded-xl bg-black/20 border border-white/[0.08] px-4 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all"
            />
            <Button size="sm" onClick={handleConfirmSave} loading={saveMut.isPending}>
              {t('cvBuilder.save')}
            </Button>
            <button
              onClick={() => setShowSaveForm(false)}
              className="p-2 rounded-lg text-white/30 hover:text-white/60 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Share link banner */}
      <AnimatePresence>
        {shareToken && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="flex items-center gap-3 rounded-2xl bg-emerald-500/[0.06] border border-emerald-500/20 p-3"
          >
            <Link className="h-4 w-4 text-emerald-400 flex-shrink-0" />
            <p className="flex-1 text-xs text-emerald-300 truncate">
              {`${window.location.origin}/cv/${shareToken}`}
            </p>
            <button
              onClick={copyShareLink}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-500/20 text-xs text-emerald-300 hover:bg-emerald-500/10 transition-colors flex-shrink-0"
            >
              {copiedLink ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedLink ? 'Copied' : 'Copy'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Saved CVs panel */}
      <AnimatePresence>
        {showPanel && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="surface-panel rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-white">{t('cvBuilder.mySavedCVs')}</p>
              <button onClick={startNewCV} className="text-xs text-brand-400 hover:text-brand-300 transition-colors">
                + {t('cvBuilder.newCV')}
              </button>
            </div>
            {savedQuery.isLoading ? (
              <p className="text-sm text-white/30 text-center py-4">Loading...</p>
            ) : savedQuery.data?.length === 0 ? (
              <p className="text-sm text-white/30 text-center py-4">{t('cvBuilder.noSavedCVs')}</p>
            ) : (
              <div className="space-y-2">
                {savedQuery.data?.map((saved) => (
                  <div
                    key={saved.id}
                    className={clsx(
                      'flex items-center justify-between px-4 py-3 rounded-xl border transition-all',
                      savedId === saved.id ? 'border-brand-500/30 bg-brand-500/5' : 'border-white/[0.08] bg-black/10 hover:border-brand-500/20',
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-white truncate">{saved.name}</p>
                      <p className="text-xs text-white/30">
                        {t('cvBuilder.lastUpdated')} {new Date(saved.updated_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex gap-1.5 flex-shrink-0 ml-3">
                      <button
                        onClick={() => loadCV(saved)}
                        className="px-3 py-1.5 rounded-lg text-xs text-brand-400 border border-brand-500/20 hover:bg-brand-500/10 transition-all"
                      >
                        {t('cvBuilder.loadCV')}
                      </button>
                      <button
                        onClick={() => deleteMut.mutate(saved.id, {
                          onSuccess: () => { if (saved.id === savedId) { setSavedId(null); setSavedName('') } },
                        })}
                        disabled={deleteMut.isPending}
                        className="p-1.5 rounded-lg text-white/20 hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stepper */}
      <div className="surface-panel flex items-center gap-1 rounded-2xl p-2">
        {STEPS.map(({ id, labelKey, icon: Icon }, i) => {
          const isActive = i === step
          const isDone = i < step
          return (
            <button
              key={id}
              onClick={() => setStep(i)}
              className={clsx(
                'flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all flex-1 justify-center',
                isActive ? 'bg-brand-500/10 text-brand-300 border border-brand-500/30'
                  : isDone ? 'text-white/50 hover:text-white/70'
                  : 'text-white/20 hover:text-white/40',
              )}
            >
              {isDone
                ? <Check className="h-3.5 w-3.5 text-emerald-400 flex-shrink-0" />
                : <Icon className="h-3.5 w-3.5 flex-shrink-0" />
              }
              <span className="hidden sm:inline truncate">{t(labelKey)}</span>
            </button>
          )
        })}
      </div>

      {/* Progress bar */}
      <div className="space-y-1.5 -mt-3 px-1">
        <div className="h-1 w-full rounded-full bg-white/[0.06] overflow-hidden">
          <div
            className="h-full rounded-full bg-brand-500 transition-all duration-300"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
        <p className="text-xs text-white/30 sm:hidden text-center">
          Step {step + 1} of {STEPS.length}
        </p>
      </div>

      {/* Step content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
          className="surface-panel rounded-2xl p-6"
        >
          <h2 className="text-base font-semibold text-white mb-5">{t(STEPS[step].labelKey)}</h2>
          {stepContent[step]}
        </motion.div>
      </AnimatePresence>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button variant="outline" disabled={!canGoPrev} onClick={() => setStep((s) => s - 1)}>
          <ChevronLeft className="h-4 w-4" />
          {t('cvBuilder.back')}
        </Button>
        {canGoNext && (
          <Button onClick={() => setStep((s) => s + 1)}>
            {t('cvBuilder.next')}
            <ChevronRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </PageGrid>
  )
}
