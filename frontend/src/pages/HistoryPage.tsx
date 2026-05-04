import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { analysesApi } from '../api/analyses'
import { Badge } from '../components/ui/Badge'
import { EmptyState } from '../components/ui/EmptyState'
import { SkeletonRow } from '../components/ui/Skeleton'
import { ScoreRing } from '../components/ui/ScoreRing'
import { Clock, ChevronDown, ChevronUp, Copy, Check, ChevronLeft, ChevronRight, History } from 'lucide-react'
import { PageGrid, PageHero } from '../components/PageChrome'
import { clsx } from 'clsx'
import { motion, AnimatePresence } from 'framer-motion'
import type { AnalysisType, CVAnalysisResult, CoverLetterResult, InterviewPrepResult, CVMatchResult } from '../types'
import { ResponseSonar } from '../components/ResponseSonar'

const PAGE_SIZE = 10

const COLOR: Record<string, 'purple' | 'blue' | 'yellow' | 'green'> = {
  cv_analysis: 'purple',
  cover_letter: 'blue',
  interview_prep: 'yellow',
  cv_job_match: 'green',
}

const FILTER_TYPES: (AnalysisType | 'all')[] = ['all', 'cv_analysis', 'cover_letter', 'interview_prep', 'cv_job_match']

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const { t } = useTranslation()
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000) }}
      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-white/40 hover:text-white hover:bg-surface-3 transition-all"
    >
      {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
      {copied ? t('common.copied') : t('common.copy')}
    </button>
  )
}

function ResultDetail({ type, result }: { type: AnalysisType; result: Record<string, unknown> }) {
  const { t } = useTranslation()

  if (type === 'cv_analysis') {
    const r = result as unknown as CVAnalysisResult
    return (
      <div className="space-y-4 text-sm">
        <div className="flex items-start gap-5">
          <ScoreRing score={r.overall_score} size={70} label={t('analyse.overall')} />
          <div className="flex-1">
            <p className="text-white/60 leading-relaxed text-xs">{r.summary}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: t('analyse.structure'), score: r.structure?.score, feedback: r.structure?.feedback },
            { label: t('analyse.clarity'), score: r.clarity?.score, feedback: r.clarity?.feedback },
          ].filter(({ score }) => score != null).map(({ label, score, feedback }) => (
            <div key={label} className="flex items-center gap-3 p-3 rounded-xl bg-surface-1 border border-edge">
              <ScoreRing score={score!} size={44} />
              <div>
                <p className="text-xs font-medium text-white/50 mb-0.5">{label}</p>
                <p className="text-xs text-white/40 leading-snug">{feedback}</p>
              </div>
            </div>
          ))}
        </div>
        {r.action_items?.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">{t('analyse.actionItems')}</p>
            <ul className="space-y-1.5">
              {r.action_items.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-white/60">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-brand-400 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
        {r.keywords?.missing?.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">{t('analyse.missingKeywords')}</p>
            <div className="flex flex-wrap gap-1.5">
              {r.keywords.missing.map((k) => <Badge key={k} variant="red">{k}</Badge>)}
            </div>
          </div>
        )}
      </div>
    )
  }

  if (type === 'cover_letter') {
    const r = result as unknown as CoverLetterResult
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t('analyse.generatedCoverLetter')}</p>
          <CopyBtn text={r.cover_letter} />
        </div>
        <pre className="whitespace-pre-wrap text-xs text-white/60 leading-relaxed bg-surface-1 border border-edge rounded-xl p-4 max-h-64 overflow-y-auto font-sans">
          {r.cover_letter}
        </pre>
        {r.key_points_highlighted?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {r.key_points_highlighted.map((p) => <Badge key={p} variant="purple">{p}</Badge>)}
          </div>
        )}
      </div>
    )
  }

  if (type === 'interview_prep') {
    const r = result as unknown as InterviewPrepResult
    return (
      <div className="space-y-3">
        <p className="text-xs font-semibold text-white/40 uppercase tracking-wider">{r.questions?.length} {t('history.questionsGenerated')}</p>
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {r.questions?.map((q, i) => (
            <div key={i} className="p-3 rounded-xl bg-surface-1 border border-edge">
              <div className="flex items-start justify-between gap-2 mb-1">
                <p className="text-xs font-medium text-white/80 flex-1">{q.question}</p>
                <Badge variant={({ behavioral: 'blue', technical: 'green', situational: 'yellow', motivational: 'purple' } as Record<string, 'blue' | 'green' | 'yellow' | 'purple'>)[q.category] ?? 'purple'}>
                  {q.category}
                </Badge>
              </div>
              <p className="text-xs text-white/35 leading-snug">{q.tip}</p>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (type === 'cv_job_match') {
    const r = result as unknown as CVMatchResult
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-5">
          <ScoreRing score={r.match_score} size={70} label={t('analyse.match')} />
          <div>
            <Badge variant={r.match_score >= 75 ? 'green' : r.match_score >= 50 ? 'yellow' : 'red'}>{r.verdict}</Badge>
            <p className="text-xs text-white/40 mt-2">
              {t('analyse.skillsMatched', { count: r.matched_skills?.length ?? 0 })} · {t('analyse.skillsMissing', { count: r.missing_skills?.length ?? 0 })}
            </p>
          </div>
        </div>
        {r.missing_skills?.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">{t('analyse.missingSkills')}</p>
            <div className="flex flex-wrap gap-1.5">
              {r.missing_skills.map((s) => <Badge key={s} variant="red">{s}</Badge>)}
            </div>
          </div>
        )}
        {r.recommendations?.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">{t('analyse.recommendations')}</p>
            <ul className="space-y-1.5">
              {r.recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-white/60">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-brand-400 flex-shrink-0" />
                  {rec}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    )
  }

  const displayResult = Object.fromEntries(
    Object.entries(result).filter(([key]) => !key.startsWith('_')),
  )

  return (
    <pre className="text-xs text-white/40 whitespace-pre-wrap overflow-auto max-h-64 bg-surface-1 border border-edge rounded-xl p-4">
      {JSON.stringify(displayResult, null, 2)}
    </pre>
  )
}

function ExpandableAnalysis({ analysis }: { analysis: Awaited<ReturnType<typeof analysesApi.list>>[number] }) {
  const [open, setOpen] = useState(false)
  const { t, i18n } = useTranslation()

  const LABEL: Record<string, string> = {
    cv_analysis: t('history.cvAnalysis'),
    cover_letter: t('history.coverLetter'),
    interview_prep: t('history.interviewPrep'),
    cv_job_match: t('history.jobMatch'),
  }

  const score =
    typeof (analysis.result as Record<string, unknown>).overall_score === 'number'
      ? (analysis.result as Record<string, unknown>).overall_score as number
      : typeof (analysis.result as Record<string, unknown>).match_score === 'number'
      ? (analysis.result as Record<string, unknown>).match_score as number
      : null

  const scoreColor =
    score === null ? '' :
    score >= 75 ? 'text-emerald-400' :
    score >= 50 ? 'text-amber-400' : 'text-red-400'

  return (
    <div className="border-b border-edge last:border-0">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-5 py-4 hover:bg-surface-2 transition-colors text-left"
      >
        <Badge variant={COLOR[analysis.analysis_type] ?? 'purple'}>
          {LABEL[analysis.analysis_type] ?? analysis.analysis_type}
        </Badge>
        <span className="flex-1 text-xs text-white/30 hidden sm:block">
          {new Date(analysis.created_at).toLocaleString(i18n.language === 'fr' ? 'fr-FR' : 'en-GB', {
            day: '2-digit', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit',
          })}
        </span>
        {score !== null && (
          <span className={`text-sm font-bold tabular-nums ${scoreColor}`}>
            {score}<span className="text-xs font-normal text-white/30">/100</span>
          </span>
        )}
        {open
          ? <ChevronUp className="h-4 w-4 text-white/25 flex-shrink-0 ml-1" />
          : <ChevronDown className="h-4 w-4 text-white/25 flex-shrink-0 ml-1" />
        }
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="border-t border-edge px-5 py-4 bg-surface-0">
              <ResultDetail type={analysis.analysis_type} result={analysis.result} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function HistoryPage() {
  const [filter, setFilter] = useState<AnalysisType | 'all'>('all')
  const [page, setPage] = useState(0)
  const { t } = useTranslation()

  const activeType = filter === 'all' ? undefined : filter

  const { data: analyses, isLoading } = useQuery({
    queryKey: ['analyses', filter, page],
    queryFn: () => analysesApi.list(page * PAGE_SIZE, PAGE_SIZE, activeType),
  })

  const { data: countData } = useQuery({
    queryKey: ['analysesCount', filter],
    queryFn: () => analysesApi.count(activeType),
  })

  const { data: sonarAnalyses = [] } = useQuery({
    queryKey: ['analyses-sonar'],
    queryFn: () => analysesApi.list(0, 60),
  })

  const total = countData?.count ?? 0
  const totalPages = Math.ceil(total / PAGE_SIZE)

  const FILTER_LABEL: Record<string, string> = {
    all: t('history.filterAll'),
    cv_analysis: t('history.cvAnalysis'),
    cover_letter: t('history.coverLetter'),
    interview_prep: t('history.interviewPrep'),
    cv_job_match: t('history.jobMatch'),
  }

  const handleFilter = (type: AnalysisType | 'all') => {
    setFilter(type)
    setPage(0)
  }

  return (
    <PageGrid>
      <PageHero
        eyebrow={t('history.eyebrow')}
        title={t('history.title')}
        subtitle={t('history.subtitle')}
        icon={History}
        accent="#f87171"
        metrics={[
          { label: t('history.totalEvents'), value: total },
          { label: t('history.pageLabel'), value: totalPages ? `${page + 1}/${totalPages}` : '1/1' },
          { label: t('history.filterLabel'), value: filter === 'all' ? t('history.allActivity') : filter.replace(/_/g, ' ') },
          { label: t('history.batchSize'), value: PAGE_SIZE },
        ]}
      />

      <ResponseSonar analyses={sonarAnalyses} />

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2">
        {FILTER_TYPES.map((type) => {
          const active = filter === type
          return (
            <button
              key={type}
              onClick={() => handleFilter(type)}
              className={clsx(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all duration-150 border',
                active
                  ? 'bg-brand-500/10 border-brand-500/30 text-brand-300'
                  : 'bg-surface-1 border-edge text-white/50 hover:text-white hover:border-brand-500/20',
              )}
            >
              {FILTER_LABEL[type]}
            </button>
          )
        })}
      </div>

      <div className="surface-panel rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="divide-y divide-edge">
            {Array.from({ length: PAGE_SIZE }).map((_, i) => <SkeletonRow key={i} />)}
          </div>
        ) : (analyses?.length ?? 0) === 0 ? (
          <EmptyState
            icon={Clock}
            title={t('history.noAnalysesYet')}
            description={t('history.noAnalysesSub')}
            action={{ label: t('history.runFirstAnalysis'), to: '/analyse' }}
          />
        ) : (
          analyses!.map((a) => <ExpandableAnalysis key={a.id} analysis={a} />)
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-white/30">
            {t('history.showing', { from: page * PAGE_SIZE + 1, to: Math.min((page + 1) * PAGE_SIZE, total), total })}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="p-2 rounded-lg text-white/40 hover:text-white hover:bg-surface-2 disabled:opacity-25 disabled:cursor-not-allowed transition-all"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {Array.from({ length: totalPages }).map((_, i) => (
              <button
                key={i}
                onClick={() => setPage(i)}
                className={clsx(
                  'w-8 h-8 rounded-lg text-xs font-medium transition-all',
                  i === page
                    ? 'bg-brand-500/20 text-brand-300'
                    : 'text-white/40 hover:text-white hover:bg-surface-2',
                )}
              >
                {i + 1}
              </button>
            ))}
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="p-2 rounded-lg text-white/40 hover:text-white hover:bg-surface-2 disabled:opacity-25 disabled:cursor-not-allowed transition-all"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </PageGrid>
  )
}
