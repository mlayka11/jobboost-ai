import { clsx } from 'clsx'
import type { InputHTMLAttributes } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
}

export function Input({ label, error, helperText, className, id, ...props }: Props) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')
  const messageId = inputId ? `${inputId}-message` : undefined

  return (
    <div className="group flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-xs font-semibold text-white/60 uppercase tracking-wider">
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || helperText ? messageId : undefined}
        {...props}
        className={clsx(
          'w-full rounded-lg px-3.5 py-2.5 text-sm text-white bg-surface-1 outline-none transition-all duration-200',
          'placeholder-white/25 border',
          error
            ? 'border-red-500/40 focus:border-red-500/60 focus:ring-2 focus:ring-red-500/20'
            : 'border-white/[0.08] focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/20 focus:bg-white/[0.07] hover:border-white/[0.16]',
          className,
        )}
      />
      {(error || helperText) && (
        <p id={messageId} className={clsx('text-xs', error ? 'text-red-400' : 'text-white/35')}>
          {error ?? helperText}
        </p>
      )}
    </div>
  )
}
