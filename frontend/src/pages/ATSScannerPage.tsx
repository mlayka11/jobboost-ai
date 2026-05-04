import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { ShieldCheck, AlertTriangle, XCircle, ChevronDown, ChevronUp, Target } from 'lucide-react'
import { analysesApi } from '../api/analyses'
import { documentsApi } from '../api/documents'
import { Button } from '../components/ui/Button'
import { PageGrid, PageHero } from '../components/PageChrome'
import type { ATSScanResult, Analysis } from '../types'
import { CVImpactScanner } from '../components/CVImpactScanner'

export function ATSScannerPage() {
  const { t } = useTranslation()
  const [documentId, setDocumentId] = useState('')
  const [jd, setJd] = useState('')
  const [result, setResult] = useState<ATSScanResult | null>(null)
  const [showMatched, setShowMatched] = useState(false)

  const { data: docs = [] } = useQuery({ queryKey: ['documents'], queryFn: documentsApi.list })

  const mutation = useMutation({
    mutationFn: () => analysesApi.atsScan(documentId, jd),
    onSuccess: (analysis: Analysis) => {
      setResult(analysis.result as unknown as ATSScanResult)
      toast.success(t('atsScanner.scanComplete'))
    },
    onError: () => toast.error(t('atsScanner.scanFailed')),
  })

  const verdictConfig = {
    Pass: { color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30', Icon: ShieldCheck },
    Borderline: { color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30', Icon: AlertTriangle },
    Fail: { color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/30', Icon: XCircle },
  }

  const importanceColor = (imp: string) =>
    imp === 'high' ? 'text-red-400' : imp === 'medium' ? 'text-amber-400' : 'text-white/40'

  const cvDocs = docs.filter((d) => d.document_type === 'cv')

  return (
    <PageGrid wide>
      <PageHero
        eyebrow={t('atsScanner.eyebrow')}
        title={t('atsScanner.title')}
        subtitle={t('atsScanner.subtitle')}
        icon={ShieldCheck}
        accent="#8b5cf6"
        metrics={[
          { label: t('atsScanner.cvsReady'), value: cvDocs.length },
          { label: t('atsScanner.jobSignal'), value: jd.trim() ? `${jd.trim().length} chars` : t('atsScanner.waiting') },
          { label: t('atsScanner.verdict'), value: result?.verdict ?? t('atsScanner.pending') },
          { label: t('atsScanner.score'), value: result ? `${result.ats_score}/100` : '-' },
        ]}
      />

      {/* Form */}
      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="surface-panel rounded-2xl p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-white/70 mb-1.5">{t('atsScanner.cvDocumentLabel')}</label>
            <select
              value={documentId}
              onChange={(e) => setDocumentId(e.target.value)}
              className="w-full bg-black/20 border border-white/[0.1] rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500/50"
            >
              <option value="">{t('atsScanner.selectDocument')}</option>
              {cvDocs.map((d) => (
                <option key={d.id} value={d.id}>{d.filename}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-white/70 mb-1.5">
              {t('atsScanner.jobDescriptionLabel')} <span className="text-white/30">{t('atsScanner.required')}</span>
            </label>
            <textarea
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              rows={8}
              placeholder={t('atsScanner.jobDescPlaceholder')}
              className="w-full bg-black/20 border border-white/[0.1] rounded-xl px-3 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-violet-500/50 resize-none"
            />
          </div>

          <Button
            onClick={() => {
              if (!documentId) return toast.error(t('atsScanner.selectCvError'))
              if (!jd.trim()) return toast.error(t('atsScanner.pasteJdError'))
              mutation.mutate()
            }}
            loading={mutation.isPending}
            size="lg"
            className="w-full"
          >
            <ShieldCheck className="h-4 w-4" />
            {t('atsScanner.runScan')}
          </Button>
        </div>

        <div className="surface-panel relative overflow-hidden rounded-2xl p-6">
          <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-violet-300/50 to-transparent" />
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-black text-white">{t('atsScanner.signalGauntlet')}</p>
              <p className="text-xs text-white/35">{t('atsScanner.signalGauntletDesc')}</p>
            </div>
          </div>
          <div className="mt-6 space-y-3">
            {[
              { label: t('atsScanner.docStructure'), value: documentId ? t('atsScanner.loaded') : t('atsScanner.selectCv'), color: '#60a5fa' },
              { label: t('atsScanner.roleLang'), value: jd.trim() ? t('atsScanner.captured') : t('atsScanner.waiting'), color: '#a78bfa' },
              { label: t('atsScanner.keywordMatrix'), value: result ? `${result.matched_keywords.length} ${t('atsScanner.matched', { count: result.matched_keywords.length }).replace(/\d+ /, '')}` : t('atsScanner.pending'), color: '#34d399' },
              { label: t('atsScanner.riskFlags'), value: result ? result.formatting_flags.length : t('atsScanner.pending'), color: '#f59e0b' },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-white/[0.08] bg-black/20 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-white/65">{item.label}</span>
                  <span className="text-xs font-black uppercase tracking-widest" style={{ color: item.color }}>{item.value}</span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: item.value === 'Pending' || item.value === 'Waiting' || item.value === 'Select CV' ? '22%' : '82%', background: item.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Scanner visualization — shows while scanning and stays visible with results */}
      {(mutation.isPending || result) && (
        <CVImpactScanner result={result} scanning={mutation.isPending} />
      )}

      {/* Result */}
      {result && (
        <div className="space-y-5">
          {/* Score + verdict */}
          <div className="surface-panel rounded-2xl p-6 flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex-shrink-0 w-24 h-24 rounded-full border-4 flex items-center justify-center"
              style={{ borderColor: result.verdict === 'Pass' ? '#10b981' : result.verdict === 'Borderline' ? '#f59e0b' : '#ef4444' }}>
              <span className="text-3xl font-bold text-white">{result.ats_score}</span>
            </div>
            <div>
              {(() => {
                const cfg = verdictConfig[result.verdict] ?? verdictConfig.Fail
                return (
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-sm font-semibold ${cfg.bg} ${cfg.color}`}>
                    <cfg.Icon className="h-4 w-4" />
                    {result.verdict}
                  </span>
                )
              })()}
              <p className="text-white/60 text-sm mt-2">{result.summary}</p>
            </div>
          </div>

          {/* Section scores */}
          <div className="surface-panel rounded-2xl p-6">
            <h3 className="text-sm font-semibold text-white/80 mb-4">{t('atsScanner.sectionScores')}</h3>
            <div className="space-y-3">
              {Object.entries(result.section_scores).map(([section, score]) => (
                <div key={section}>
                  <div className="flex justify-between text-xs text-white/50 mb-1">
                    <span className="capitalize">{section}</span>
                    <span>{score}/100</span>
                  </div>
                  <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${score}%`,
                        background: score >= 70 ? '#10b981' : score >= 40 ? '#f59e0b' : '#ef4444',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Missing keywords */}
          {result.missing_keywords.length > 0 && (
            <div className="rounded-2xl border border-red-500/20 bg-red-500/[0.04] p-6">
              <h3 className="text-sm font-semibold text-red-400 mb-3">
                {t('atsScanner.missingKeywords')} ({result.missing_keywords.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {result.missing_keywords.map((k) => (
                  <span key={k.keyword} className={`px-2.5 py-1 rounded-lg border text-xs font-medium border-white/[0.08] bg-white/[0.04] ${importanceColor(k.importance)}`}>
                    {k.keyword}
                    <span className="ml-1 opacity-50">({k.importance})</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Matched keywords (collapsible) */}
          {result.matched_keywords.length > 0 && (
            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-6">
              <button
                onClick={() => setShowMatched((v) => !v)}
                className="w-full flex items-center justify-between text-sm font-semibold text-emerald-400"
              >
                <span>{t('atsScanner.matchedKeywords')} ({result.matched_keywords.length})</span>
                {showMatched ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {showMatched && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {result.matched_keywords.map((k) => (
                    <span key={k.keyword} className="px-2.5 py-1 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] text-xs text-emerald-300">
                      {k.keyword}
                      <span className="ml-1 opacity-50">×{k.occurrences}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Quick wins */}
          {result.quick_wins.length > 0 && (
            <div className="surface-panel rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-white/80 mb-3">{t('atsScanner.quickWins')}</h3>
              <ul className="space-y-2">
                {result.quick_wins.map((tip, i) => (
                  <li key={i} className="flex gap-2 text-sm text-white/60">
                    <span className="text-violet-400 flex-shrink-0">→</span>
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Formatting flags */}
          {result.formatting_flags.length > 0 && (
            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.04] p-6">
              <h3 className="text-sm font-semibold text-amber-400 mb-3">{t('atsScanner.formattingFlags')}</h3>
              <ul className="space-y-1.5">
                {result.formatting_flags.map((f, i) => (
                  <li key={i} className="text-sm text-white/60 flex gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </PageGrid>
  )
}
