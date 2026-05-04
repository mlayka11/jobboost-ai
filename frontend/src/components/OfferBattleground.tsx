import { motion } from 'framer-motion'
import type { OfferCompareResult } from '../types'

const SCORE_COLOR = (s: number) =>
  s >= 70 ? '#34d399' : s >= 40 ? '#fbbf24' : '#f87171'

const CATEGORY_KEYS = ['compensation', 'growth', 'work_life_balance', 'culture', 'priorities_match'] as const
const CATEGORY_LABEL: Record<string, string> = {
  compensation: 'Compensation',
  growth: 'Growth',
  work_life_balance: 'Work-life',
  culture: 'Culture',
  priorities_match: 'Priority fit',
}

export function OfferBattleground({ result }: { result: OfferCompareResult }) {
  const { offers, recommendation } = result

  const maxPerCategory = CATEGORY_KEYS.reduce<Record<string, number>>((acc, key) => {
    acc[key] = Math.max(...offers.map((o) => o.scores[key as keyof typeof o.scores] ?? 0))
    return acc
  }, {})

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 pt-5 pb-4 border-b border-white/[0.06]">
        <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-300 text-sm">⚔</div>
        <div>
          <p className="text-sm font-black text-white">Battle Analysis</p>
          <p className="text-xs text-white/30">{offers.length} offers in combat — bars clash per category</p>
        </div>
        <div className="ml-auto text-right">
          <p className="text-[10px] text-white/30 uppercase tracking-wider">Winner</p>
          <p className="text-sm font-bold text-amber-300">{recommendation}</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px]">
          <thead>
            <tr className="border-b border-white/[0.05]">
              <th className="px-5 py-3 text-left text-[10px] font-semibold text-white/30 uppercase tracking-wider w-28">
                Category
              </th>
              {offers.map((offer) => (
                <th key={offer.name} className="px-3 py-3 text-center">
                  <div className="flex flex-col items-center gap-1">
                    {offer.name === recommendation && (
                      <span className="text-amber-300 text-sm">🏆</span>
                    )}
                    <span className={`text-xs font-bold ${offer.name === recommendation ? 'text-amber-300' : 'text-white/70'}`}>
                      {offer.name}
                    </span>
                    <span className={`text-lg font-black tabular-nums`} style={{ color: SCORE_COLOR(offer.overall_score) }}>
                      {offer.overall_score}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CATEGORY_KEYS.map((key, rowIndex) => (
              <tr key={key} className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors">
                <td className="px-5 py-3.5">
                  <span className="text-xs font-medium text-white/50">{CATEGORY_LABEL[key]}</span>
                </td>
                {offers.map((offer) => {
                  const score = offer.scores[key as keyof typeof offer.scores] ?? 0
                  const isWinner = score === maxPerCategory[key]
                  const color = SCORE_COLOR(score)

                  return (
                    <td key={offer.name} className="px-3 py-3.5">
                      <div className="flex flex-col items-center gap-1.5">
                        <span className="text-xs font-bold tabular-nums" style={{ color }}>
                          {score}
                        </span>
                        <div className="w-full h-2 rounded-full overflow-hidden bg-white/[0.06]">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${score}%` }}
                            transition={{ duration: 0.7, delay: rowIndex * 0.08, ease: 'easeOut' }}
                            className="h-full rounded-full"
                            style={{
                              background: color,
                              boxShadow: isWinner ? `0 0 8px ${color}80` : 'none',
                            }}
                          />
                        </div>
                        {isWinner && offers.length > 1 && (
                          <motion.span
                            initial={{ opacity: 0, scale: 0.6 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: rowIndex * 0.08 + 0.5 }}
                            className="text-[9px] font-bold uppercase tracking-wider"
                            style={{ color }}
                          >
                            ▲ best
                          </motion.span>
                        )}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}

            {/* Overall row */}
            <tr className="bg-white/[0.02]">
              <td className="px-5 py-4">
                <span className="text-xs font-bold text-white/70 uppercase tracking-wider">Overall</span>
              </td>
              {offers.map((offer) => {
                const color = SCORE_COLOR(offer.overall_score)
                const isWinner = offer.name === recommendation
                return (
                  <td key={offer.name} className="px-3 py-4">
                    <div className="flex flex-col items-center gap-1.5">
                      <motion.span
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: CATEGORY_KEYS.length * 0.08 + 0.3 }}
                        className="text-xl font-black tabular-nums"
                        style={{ color, filter: isWinner ? `drop-shadow(0 0 6px ${color})` : 'none' }}
                      >
                        {offer.overall_score}
                      </motion.span>
                      <div className="w-full h-2.5 rounded-full overflow-hidden bg-white/[0.06]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${offer.overall_score}%` }}
                          transition={{ duration: 1, delay: CATEGORY_KEYS.length * 0.08 + 0.2, ease: 'easeOut' }}
                          className="h-full rounded-full"
                          style={{
                            background: `linear-gradient(90deg, ${color}88, ${color})`,
                            boxShadow: isWinner ? `0 0 12px ${color}60` : 'none',
                          }}
                        />
                      </div>
                    </div>
                  </td>
                )
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
