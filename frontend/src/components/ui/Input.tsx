import { clsx } from 'clsx'
import type { InputHTMLAttributes } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export function Input({ label, error, className, id, ...props }: Props) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-white/70">
          {label}
        </label>
      )}
      <input
        id={inputId}
        {...props}
        className={clsx(
          'w-full rounded-xl bg-surface-2 border px-4 py-2.5 text-sm text-white',
          'placeholder-white/25 outline-none transition-all duration-200',
          'focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/50',
          error ? 'border-red-500/60' : 'border-edge focus:border-brand-600/50',
          className,
        )}
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  )
}
