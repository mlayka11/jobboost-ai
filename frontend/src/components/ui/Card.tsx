import { clsx } from 'clsx'
import type { HTMLAttributes } from 'react'
import { SpotlightCard } from './SpotlightCard'

interface Props extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'ghost'
}

export function Card({ className, variant = 'default', ...props }: Props) {
  return (
    <SpotlightCard
      {...props}
      className={clsx(
        'rounded-lg p-5',
        variant === 'default'  && 'bg-surface-1 border border-edge',
        variant === 'elevated' && 'bg-surface-2 border border-edge shadow-lg shadow-black/20',
        variant === 'ghost'    && 'bg-transparent border border-edge/50',
        className,
      )}
    />
  )
}
