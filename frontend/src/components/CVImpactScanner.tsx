import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { ATSScanResult } from '../types'

interface Section {
  key: string
  label: string
  icon: string
}

const SECTIONS: Section[] = [
  { key: 'contact', label: 'Contact Info', icon: '◎' },
  { key: 'parsing', label: 'Document Parse', icon: '⬡' },
  { key: 'readability', label: 'Readability', icon: '≡' },
  { key: 'keywords', label: 'Keyword Match', icon: '◈' },
  { key: 'format', label: 'Format & Layout', icon: '▦' },
]

function scoreColor(s: number): string {
  if (s >= 70) return '#34d399'
  if (s >= 40) return '#fbbf24'
  return '#f87171'
}

function scoreLabel(s: number): string {
  if (s >= 70) return 'Strong'
  if (s >= 40) return 'Needs work'
  return 'Critical'
}

export function CVImpactScanner({
  result,
  scanning,
}: {
  result: ATSScanResult | null
  scanning: boolean
}) {
  const [scanLine, setScanLine] = useState(0) // 0-100 percentage
  const [revealed, setRevealed] = useState<Set<string>>(new Set())
  const rafRef = useRef<number>()
  const startRef = useRef<number>(0)
  const SCAN_DURATION = 2200

  useEffect(() => {
    if (!scanning) return
    setRevealed(new Set())
    setScanLine(0)
    startRef.current = performance.now()

    const animate = (ts: number) => {
      const elapsed = ts - startRef.current
      const progress = Math.min(elapsed / SCAN_DURATION, 1)
      setScanLine(progress * 100)
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate)
      }
    }
    rafRef.current = requestAnimationFrame(animate)
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [scanning])

  useEffect(() => {
    if (!result) return
    setScanLine(100)
    // reveal sections progressively
    SECTIONS.forEach((s, i) => {
      setTimeout(() => setRevealed((prev) => new Set([...prev, s.key])), i * 120)
    })
  }, [result])

  const getScore = (key: string): number | null => {
    if (!result) return null
    if (key === 'contact') return Math.round((result.ats_score + (result.section_scores.parsing ?? 50)) / 2)
    return result.section_scores[key] ?? null
  }

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-black/20 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 pt-5 pb-4 border-b border-white/[0.06]">
        <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center">
          <span className="text-violet-300 text-sm">⬡</span>
        </div>
        <div>
          <p className="text-sm font-black text-white">CV Impact Scanner</p>
          <p className="text-xs text-white/30">
            {scanning ? 'Scanning sections…' : result ? 'Scan complete' : 'Waiting for scan'}
          </p>
        </div>
        {(scanning || result) && (
          <div className="ml-auto flex items-center gap-2">
            {scanning && (
              <span className="flex h-2 w-2">
                <span className="animate-ping absolute h-2 w-2 rounded-full bg-violet-400 opacity-75" />
                <span className="relative h-2 w-2 rounded-full bg-violet-500" />
              </span>
            )}
            {result && !scanning && (
              <span className="text-xs font-bold text-emerald-400">✓ Done</span>
            )}
          </div>
        )}
      </div>

      <div className="p-5 space-y-2 relative">
        {/* scan line beam */}
        {(scanning || (result && scanLine < 100)) && (
          <div
            className="absolute left-0 right-0 z-10 pointer-events-none"
            style={{ top: `${scanLine}%`, transition: 'top 0.05s linear' }}
          >
            <div className="h-px w-full bg-gradient-to-r from-transparent via-violet-400 to-transparent opacity-80" />
            <div className="h-4 w-full bg-gradient-to-b from-violet-400/20 to-transparent -mt-2" />
          </div>
        )}

        {SECTIONS.map((section, i) => {
          const sectionTop = (i / SECTIONS.length) * 100
          const score = getScore(section.key)
          const isRevealed = revealed.has(section.key)
          const isScanning = scanning && scanLine >= sectionTop && !result
          const color = score !== null ? scoreColor(score) : '#64748b'

          return (
            <div
              key={section.key}
              className="relative flex items-center gap-3 rounded-xl border px-4 py-3 transition-all duration-300"
              style={{
                borderColor: isScanning ? 'rgba(167,139,250,0.4)' : isRevealed ? `${color}25` : 'rgba(255,255,255,0.05)',
                background: isScanning ? 'rgba(167,139,250,0.06)' : isRevealed ? `${color}08` : 'transparent',
              }}
            >
              <span className="text-base w-5 text-center" style={{ color: isRevealed ? color : '#ffffff30' }}>
                {section.icon}
              </span>
              <span className="flex-1 text-sm font-medium" style={{ color: isRevealed ? '#ffffffcc' : '#ffffff40' }}>
                {section.label}
              </span>

              <AnimatePresence>
                {isRevealed && score !== null && (
                  <motion.div
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-3"
                  >
                    {/* bar */}
                    <div className="w-24 h-1.5 rounded-full overflow-hidden bg-white/[0.06]">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${score}%` }}
                        transition={{ duration: 0.6, ease: 'easeOut' }}
                        className="h-full rounded-full"
                        style={{ background: color }}
                      />
                    </div>
                    <span className="text-xs font-bold w-6 tabular-nums" style={{ color }}>{score}</span>
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{ color, background: `${color}18`, border: `1px solid ${color}30` }}>
                      {scoreLabel(score)}
                    </span>
                  </motion.div>
                )}

                {isScanning && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ repeat: Infinity, duration: 0.6 }}
                    className="text-xs text-violet-300 font-mono"
                  >
                    scanning…
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
    </div>
  )
}
