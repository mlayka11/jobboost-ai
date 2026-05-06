import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

type Tone = 'error' | 'warning' | 'success' | 'info'

interface Props {
  children: ReactNode
  tone?: Tone
  title?: string
  id?: string
}

const toneStyles: Record<Tone, string> = {
  error: 'border-red-400/25 bg-red-500/10 text-red-100',
  warning: 'border-amber-400/25 bg-amber-500/10 text-amber-100',
  success: 'border-emerald-400/25 bg-emerald-500/10 text-emerald-100',
  info: 'border-cyan-300/20 bg-cyan-300/10 text-cyan-100',
}

const icons = {
  error: AlertCircle,
  warning: TriangleAlert,
  success: CheckCircle2,
  info: Info,
}

export function FormAlert({ children, tone = 'error', title, id }: Props) {
  const Icon = icons[tone]

  return (
    <div
      id={id}
      role={tone === 'error' || tone === 'warning' ? 'alert' : 'status'}
      aria-live={tone === 'error' || tone === 'warning' ? 'assertive' : 'polite'}
      className={`flex gap-3 rounded-xl border px-4 py-3 ${toneStyles[tone]}`}
    >
      <Icon className="mt-0.5 h-4 w-4 flex-shrink-0" />
      <div className="min-w-0">
        {title && <p className="text-sm font-bold leading-5">{title}</p>}
        <p className="text-sm leading-5 opacity-85">{children}</p>
      </div>
    </div>
  )
}
