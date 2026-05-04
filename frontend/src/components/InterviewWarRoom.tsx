import { clsx } from 'clsx'

interface Props {
  topics: string[]
  selected: string
  onSelect: (topic: string) => void
  label?: string
}

export function InterviewWarRoom({ topics, selected, onSelect, label = 'Select topic' }: Props) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-black/20 overflow-hidden">
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.06] bg-black/20">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400/70">
            ◈ Mission Objectives
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-white/25 font-mono">
            {selected ? `LOCKED ON: ${selected.toUpperCase()}` : `SELECT ${label.toUpperCase()}`}
          </span>
          <span
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ background: selected ? '#34d399' : '#fbbf24' }}
          />
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-3 gap-px bg-white/[0.04] sm:grid-cols-4 lg:grid-cols-5">
        {topics.map((topic) => {
          const isActive = topic === selected
          return (
            <button
              key={topic}
              onClick={() => onSelect(topic)}
              className={clsx(
                'group relative flex flex-col items-start gap-1 px-3 py-2.5 text-left transition-all duration-150',
                isActive
                  ? 'bg-amber-500/[0.08]'
                  : 'bg-black/30 hover:bg-white/[0.04]',
              )}
            >
              {/* Active indicator */}
              {isActive && (
                <span
                  className="absolute top-0 left-0 right-0 h-px"
                  style={{ background: 'linear-gradient(90deg, transparent, #fbbf24, transparent)' }}
                />
              )}

              <span
                className={clsx(
                  'text-xs font-semibold leading-snug transition-colors',
                  isActive ? 'text-amber-300' : 'text-white/50 group-hover:text-white/80',
                )}
              >
                {topic}
              </span>

              <span
                className={clsx(
                  'text-[9px] font-mono font-bold uppercase tracking-widest transition-colors',
                  isActive ? 'text-amber-400/70' : 'text-white/15',
                )}
              >
                {isActive ? '● ACTIVE' : '○ IDLE'}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
