import { useEffect, useRef, useState } from 'react'

interface Props {
  score: number
  size?: number
  label?: string
  animate?: boolean
}

function verdict(score: number) {
  if (score >= 80) return 'Excellent'
  if (score >= 65) return 'Good'
  if (score >= 45) return 'Fair'
  return 'Needs work'
}

export function ScoreRing({ score, size = 80, label, animate = true }: Props) {
  const strokeWidth = size < 70 ? 6 : 8
  const radius = (size - strokeWidth * 2) / 2
  const circumference = 2 * Math.PI * radius
  const clampedScore = Math.max(0, Math.min(100, score))
  const targetOffset = circumference - (clampedScore / 100) * circumference

  const [displayScore, setDisplayScore] = useState(animate ? 0 : clampedScore)
  const [offset, setOffset] = useState(animate ? circumference : targetOffset)
  const rafRef = useRef<number | null>(null)
  const DURATION = 1200

  useEffect(() => {
    if (!animate) {
      setDisplayScore(clampedScore)
      setOffset(targetOffset)
      return
    }

    const start = performance.now()

    const tick = (now: number) => {
      const elapsed = now - start
      const t = Math.min(elapsed / DURATION, 1)
      const eased = t < 1
        ? 1 - Math.pow(1 - t, 3) * (1 + 1.56 * (1 - t))
        : 1
      const clamped = Math.max(0, Math.min(1, eased))

      setDisplayScore(Math.round(clamped * clampedScore))
      setOffset(circumference - (clamped * clampedScore / 100) * circumference)

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        setDisplayScore(clampedScore)
        setOffset(targetOffset)
      }
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
    }
  }, [score]) // eslint-disable-line react-hooks/exhaustive-deps

  const color =
    clampedScore >= 75 ? '#10b981' :
    clampedScore >= 50 ? '#f59e0b' :
                         '#ef4444'

  const glowColor =
    clampedScore >= 75 ? 'rgba(16,185,129,0.4)' :
    clampedScore >= 50 ? 'rgba(245,158,11,0.4)' :
                         'rgba(239,68,68,0.4)'

  const trackColor = '#1a1730'
  const showVerdict = size >= 70

  return (
    <div className="flex flex-col items-center gap-1 flex-shrink-0">
      <div style={{ width: size, height: size, position: 'relative' }}>
        <svg
          width={size}
          height={size}
          style={{ transform: 'rotate(-90deg)', filter: `drop-shadow(0 0 ${size * 0.1}px ${glowColor})` }}
        >
          {/* Track */}
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={trackColor} strokeWidth={strokeWidth} />
          {/* Progress */}
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none" stroke={color} strokeWidth={strokeWidth}
            strokeDasharray={circumference} strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>

        {/* Score + optional verdict */}
        <span
          style={{
            position: 'absolute', inset: 0,
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            gap: showVerdict ? 2 : 0,
          }}
        >
          <span style={{
            color,
            fontSize: size < 70 ? 13 : 18,
            fontWeight: 700,
            lineHeight: 1,
            textShadow: `0 0 12px ${glowColor}`,
          }}>
            {displayScore}
          </span>
          {showVerdict && (
            <span style={{
              color,
              fontSize: 8,
              fontWeight: 700,
              opacity: 0.6,
              lineHeight: 1,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}>
              {verdict(displayScore)}
            </span>
          )}
        </span>
      </div>

      {label && (
        <span className="text-xs text-white/40 font-medium">{label}</span>
      )}
    </div>
  )
}
