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
        'rounded-lg p-5 magnetic-card',
        variant === 'default'  && 'surface-panel',
        variant === 'elevated' && 'surface-panel shadow-lg shadow-black/20',
        variant === 'ghost'    && 'bg-transparent border border-edge/50',
        className,
      )}
    />
  )
}
