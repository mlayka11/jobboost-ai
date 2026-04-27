import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { analysesApi } from '../api/analyses'
import { Badge } from '../components/ui/Badge'
import { Loader2, ChevronDown, ChevronUp, Clock } from 'lucide-react'

const COLOR: Record<string, 'purple' | 'blue' | 'yellow' | 'green'> = {
  cv_analysis: 'purple',
  cover_letter: 'blue',
  interview_prep: 'yellow',
  cv_job_match: 'green',
}

function ScorePill({ result }: { result: Record<string, unknown> }) {
  const score =
    typeof result.overall_score === 'number' ? result.overall_score :
      typeof result.match_score === 'number' ? result.match_score :
        null

  if (score === null) return null

  const color =
    score >= 75 ? 'text-emerald-400' :
      score >= 50 ? 'text-amber-400' :
        'text-red-400'

  return (
    <span className={`text-sm font-bold tabular-nums ${color}`}>{score}<span className="text-xs font-normal text-white/30">/100</span></span>
  )
}

function ExpandableAnalysis({
  analysis,
}: {
  analysis: Awaited<ReturnType<typeof analysesApi.list>>[number]
}) {
  const [open, setOpen] = useState(false)
  const { t, i18n } = useTranslation()

  const LABEL: Record<string, string> = {
    cv_analysis: t('history.cvAnalysis'),
    cover_letter: t('history.coverLetter'),
    interview_prep: t('history.interviewPrep'),
    cv_job_match: t('history.jobMatch'),
  }

  return (
    <div className="border-b border-edge last:border-0">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-5 py-4 hover:bg-surface-2 transition-colors text-left"
      >
        <Badge variant={COLOR[analysis.analysis_type] ?? 'purple'}>
          {LABEL[analysis.analysis_type] ?? analysis.analysis_type}
        </Badge>
        <span className="flex-1 text-xs text-white/30">
          {new Date(analysis.created_at).toLocaleString(i18n.language === 'fr' ? 'fr-FR' : 'en-GB', {
            day: '2-digit', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit',
          })}
        </span>
        <ScorePill result={analysis.result} />
        {open ? (
          <ChevronUp className="h-4 w-4 text-white/25 flex-shrink-0 ml-2" />
        ) : (
          <ChevronDown className="h-4 w-4 text-white/25 flex-shrink-0 ml-2" />
        )}
      </button>

      {open && (
        <div className="border-t border-edge px-5 py-4 bg-surface-0 animate-fade-in">
          <p className="text-xs text-white/25 mb-3">
            {t('common.model')}: <span className="text-white/40">{analysis.model_used}</span>
          </p>
          <pre className="text-xs text-white/50 whitespace-pre-wrap overflow-auto max-h-96 bg-surface-1 border border-edge rounded-xl p-4 leading-relaxed">
            {JSON.stringify(analysis.result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  )
}

export function HistoryPage() {
  const { data: analyses, isLoading } = useQuery({
    queryKey: ['analyses'],
    queryFn: analysesApi.list,
  })
  const { t } = useTranslation()

  return (
    <div className="animate-fade-in space-y-8 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">{t('history.title')}</h1>
        <p className="text-white/40 text-sm mt-1">{t('history.subtitle')}</p>
      </div>

      <div className="rounded-2xl bg-surface-1 border border-edge overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
          </div>
        ) : !analyses?.length ? (
          <div className="py-16 text-center">
            <Clock className="h-10 w-10 text-white/10 mx-auto mb-3" />
            <p className="text-white/40 text-sm">{t('history.noAnalysesYet')}</p>
            <p className="text-white/25 text-xs mt-1">{t('history.noAnalysesSub')}</p>
          </div>
        ) : (
          analyses.map((a) => <ExpandableAnalysis key={a.id} analysis={a} />)
        )}
      </div>
    </div>
  )
}
