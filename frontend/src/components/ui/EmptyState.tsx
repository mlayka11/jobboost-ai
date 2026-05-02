import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from './Button'

interface Action {
  label: string
  onClick?: () => void
  to?: string
}

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: string
  action?: Action
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      {/* Icon with glow halo */}
      <div className="relative mb-6">
        <div
          aria-hidden
          className="absolute -inset-4 rounded-3xl blur-2xl pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.18) 0%, transparent 70%)' }}
        />
        <div
          className="relative w-16 h-16 rounded-2xl flex items-center justify-center border"
          style={{
            background: 'linear-gradient(135deg, rgba(139,92,246,0.12) 0%, rgba(139,92,246,0.04) 100%)',
            borderColor: 'rgba(139,92,246,0.2)',
          }}
        >
          <Icon className="h-8 w-8 text-brand-400/60" strokeWidth={1.5} />
        </div>
      </div>

      <p className="text-sm font-semibold text-white/70 mb-1.5">{title}</p>

      {description && (
        <p className="text-xs text-white/30 max-w-xs leading-relaxed mb-5">{description}</p>
      )}

      {action && (
        action.to ? (
          <Link to={action.to}>
            <Button size="sm" variant="outline">{action.label}</Button>
          </Link>
        ) : (
          <Button size="sm" variant="outline" onClick={action.onClick}>
            {action.label}
          </Button>
        )
      )}
    </div>
  )
}
