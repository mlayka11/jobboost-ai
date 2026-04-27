import { clsx } from 'clsx'

interface Props {
  children: React.ReactNode
  variant?: 'blue' | 'green' | 'yellow' | 'red' | 'slate' | 'gray' | 'purple'
}

const variants = {
  blue:   'bg-blue-500/10 text-blue-300 ring-blue-500/20',
  green:  'bg-emerald-500/10 text-emerald-300 ring-emerald-500/20',
  yellow: 'bg-amber-500/10 text-amber-300 ring-amber-500/20',
  red:    'bg-red-500/10 text-red-300 ring-red-500/20',
  purple: 'bg-brand-500/10 text-brand-300 ring-brand-500/20',
  slate:  'bg-white/5 text-white/50 ring-white/10',
  gray:   'bg-white/5 text-white/50 ring-white/10',
}

export function Badge({ children, variant = 'blue' }: Props) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap',
        variants[variant],
      )}
    >
      {children}
    </span>
  )
}
