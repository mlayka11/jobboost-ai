interface Props {
  score: number
  size?: number
  label?: string
}

export function ScoreRing({ score, size = 80, label }: Props) {
  const strokeWidth = size < 70 ? 6 : 8
  const radius = (size - strokeWidth * 2) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (Math.max(0, Math.min(100, score)) / 100) * circumference

  const color =
    score >= 75 ? '#10b981' :
    score >= 50 ? '#f59e0b' :
                  '#ef4444'

  const trackColor = '#1a1730'

  return (
    <div className="flex flex-col items-center gap-1 flex-shrink-0">
      <div style={{ width: size, height: size, position: 'relative' }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.6s cubic-bezier(0.4,0,0.2,1)' }}
          />
        </svg>
        <span
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color,
            fontSize: size < 70 ? 13 : 18,
            fontWeight: 700,
            lineHeight: 1,
          }}
        >
          {score}
        </span>
      </div>
      {label && (
        <span className="text-xs text-white/40 font-medium">{label}</span>
      )}
    </div>
  )
}
