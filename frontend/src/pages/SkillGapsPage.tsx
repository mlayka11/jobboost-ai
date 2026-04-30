import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { analysesApi } from '../api/analyses'
import { SkeletonRow } from '../components/ui/Skeleton'
import { TrendingUp, Target, Info } from 'lucide-react'

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.04 } } }
const fadeUp = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }

const TIER_COLOR = (pct: number) => {
  if (pct >= 70) return { bar: '#f87171', text: 'text-red-400', label: 'Critical' }
  if (pct >= 40) return { bar: '#fbbf24', text: 'text-amber-400', label: 'Important' }
  return { bar: '#38bdf8', text: 'text-sky-400', label: 'Nice to have' }
}

export function SkillGapsPage() {
  const { t } = useTranslation()
  const { data, isLoading } = useQuery({
    queryKey: ['skillGaps'],
    queryFn: analysesApi.skillGaps,
  })

  const gaps = data?.gaps ?? []
  const totalAnalyses = data?.total_analyses ?? 0

  return (
    <div className="animate-fade-in space-y-8 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">{t('skillGaps.title', 'Skill Gap Tracker')}</h1>
        <p className="text-white/40 text-sm mt-1">
          {t('skillGaps.subtitle', 'Skills most frequently missing across your job match analyses')}
        </p>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 p-4 rounded-xl border border-sky-500/20 bg-sky-500/5">
        <Info className="h-4 w-4 text-sky-400 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-white/50 leading-relaxed">
          {totalAnalyses === 0
            ? t('skillGaps.noDataHint', 'Run some CV Job Match analyses first — this page will aggregate the missing skills across all of them.')
            : t('skillGaps.dataHint', 'Based on {{count}} job match analyses. Skills appearing in more analyses are more critical to develop.', { count: totalAnalyses })}
        </p>
      </div>

      {isLoading ? (
        <div className="rounded-2xl bg-surface-1 border border-edge overflow-hidden divide-y divide-edge">
          {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)}
        </div>
      ) : gaps.length === 0 ? (
        <div className="rounded-2xl bg-surface-1 border border-edge py-20 text-center">
          <Target className="h-12 w-12 text-white/[0.08] mx-auto mb-3" />
          <p className="text-white/40 text-sm font-medium">
            {t('skillGaps.empty', 'No skill gap data yet')}
          </p>
          <p className="text-white/20 text-xs mt-1">
            {t('skillGaps.emptySub', 'Use CV Job Match to compare your CV against job postings')}
          </p>
        </div>
      ) : (
        <>
          {/* Summary stats */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: t('skillGaps.totalGaps', 'Unique gaps'), value: gaps.length, color: '#8b5cf6' },
              { label: t('skillGaps.criticalGaps', 'Critical (≥70%)'), value: gaps.filter(g => g.percentage >= 70).length, color: '#f87171' },
              { label: t('skillGaps.analyses', 'Analyses'), value: totalAnalyses, color: '#38bdf8' },
            ].map(({ label, value, color }) => (
              <div key={label} className="rounded-xl bg-surface-1 border border-edge p-4 text-center">
                <p className="text-2xl font-black text-white" style={{ color }}>{value}</p>
                <p className="text-xs text-white/35 mt-1">{label}</p>
              </div>
            ))}
          </div>

          {/* Skill gap bars */}
          <div className="rounded-2xl bg-surface-1 border border-edge p-6">
            <div className="flex items-center gap-2 mb-6">
              <TrendingUp className="h-4 w-4 text-brand-400" />
              <h2 className="text-sm font-semibold text-white">
                {t('skillGaps.rankedList', 'Skills to develop — ranked by frequency')}
              </h2>
            </div>

            <motion.div
              variants={stagger}
              initial="hidden"
              animate="show"
              className="space-y-4"
            >
              {gaps.map((gap, i) => {
                const tier = TIER_COLOR(gap.percentage)
                return (
                  <motion.div key={gap.skill} variants={fadeUp}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-white/25 w-5 tabular-nums">{i + 1}</span>
                        <span className="text-sm font-medium text-white">{gap.skill}</span>
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${tier.text}`}
                          style={{ background: `${tier.bar}15`, border: `1px solid ${tier.bar}30` }}>
                          {tier.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-white/40">
                        <span>{gap.frequency}/{totalAnalyses} {t('skillGaps.jobs', 'jobs')}</span>
                        <span className="font-bold tabular-nums" style={{ color: tier.bar }}>{gap.percentage}%</span>
                      </div>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${gap.percentage}%` }}
                        transition={{ duration: 0.7, delay: i * 0.03, ease: 'easeOut' }}
                        className="h-full rounded-full"
                        style={{ background: tier.bar }}
                      />
                    </div>
                  </motion.div>
                )
              })}
            </motion.div>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-6 text-xs text-white/30">
            {[
              { color: '#f87171', label: 'Critical: ≥70% of your target jobs require this' },
              { color: '#fbbf24', label: 'Important: 40–70%' },
              { color: '#38bdf8', label: 'Nice to have: <40%' },
            ].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ background: color }} />
                {label}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
