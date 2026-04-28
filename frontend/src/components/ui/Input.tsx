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
        <label htmlFor={inputId} className="text-xs font-semibold text-white/45 uppercase tracking-widest">
          {label}
        </label>
      )}
      <input
        id={inputId}
        {...props}
        className={clsx(
          'w-full rounded-xl px-4 py-3 text-sm text-white bg-white/[0.05] outline-none transition-all duration-150',
          'placeholder-white/20 border',
          error
            ? 'border-red-500/40 focus:border-red-500/60 focus:ring-2 focus:ring-red-500/20'
            : 'border-white/[0.08] focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/20 focus:bg-white/[0.07]',
          className,
        )}
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  )
}
