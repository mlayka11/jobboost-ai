import { clsx } from 'clsx'
import type { HTMLAttributes } from 'react'

interface Props extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'ghost'
}

export function Card({ className, variant = 'default', ...props }: Props) {
  return (
    <div
      {...props}
      className={clsx(
        'rounded-2xl p-6',
        variant === 'default'  && 'bg-surface-1 border border-edge',
        variant === 'elevated' && 'bg-surface-2 border border-edge shadow-xl shadow-black/30',
        variant === 'ghost'    && 'bg-transparent border border-edge/50',
        className,
      )}
    />
  )
}
