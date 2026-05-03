import { clsx } from 'clsx'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import type { ButtonHTMLAttributes, MouseEvent } from 'react'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}

const variants = {
  primary:
    'bg-brand-500 text-white shadow-sm shadow-brand-950/30 hover:bg-brand-400 border border-brand-300/20 hover:shadow-lg hover:shadow-brand-950/40',
  secondary:
    'bg-surface-2 text-white/85 hover:bg-surface-3 hover:text-white border border-edge',
  danger:
    'bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:text-red-300 border border-red-500/25',
  ghost:
    'bg-transparent text-white/50 hover:bg-white/[0.05] hover:text-white',
  outline:
    'border border-edge text-white/60 hover:border-brand-500/40 hover:text-white hover:bg-brand-500/[0.06]',
}

const sizes = {
  sm: 'h-8  px-3.5 text-xs  gap-1.5 rounded-lg',
  md: 'h-10 px-5   text-sm  gap-2   rounded-lg',
  lg: 'h-12 px-7   text-sm  gap-2.5 rounded-lg',
}

interface Ripple { id: number; x: number; y: number }

export function Button({
  variant = 'primary', size = 'md', loading, disabled,
  className, children, onClick, ...props
}: Props) {
  const [ripples, setRipples] = useState<Ripple[]>([])

  const addRipple = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const id = Date.now()
    setRipples(p => [...p, { id, x: e.clientX - r.left, y: e.clientY - r.top }])
    setTimeout(() => setRipples(p => p.filter(r => r.id !== id)), 700)
    onClick?.(e)
  }

  return (
    <button
      {...props}
      onClick={addRipple}
      disabled={disabled || loading}
      className={clsx(
        'group relative inline-flex items-center justify-center font-semibold overflow-hidden',
        'transition-all duration-200 active:scale-[0.98] hover:-translate-y-0.5',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-1',
        'disabled:opacity-40 disabled:cursor-not-allowed',
        variants[variant], sizes[size], className,
      )}
    >
      <span
        aria-hidden
        className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover:translate-x-full"
      />
      {/* Click ripples */}
      {ripples.map(({ id, x, y }) => (
        <span
          key={id}
          aria-hidden
          className="absolute rounded-full bg-white/20 pointer-events-none"
          style={{ left: x, top: y, width: 8, height: 8, marginLeft: -4, marginTop: -4, animation: 'ripple 0.65s linear forwards', zIndex: 0 }}
        />
      ))}

      {/* Content — always on top */}
      <span className="relative flex items-center gap-[inherit] pointer-events-none" style={{ zIndex: 1 }}>
        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {children}
      </span>
    </button>
  )
}
