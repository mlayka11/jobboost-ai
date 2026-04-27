import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'

const LANGS = [
    { code: 'en', label: 'EN' },
    { code: 'fr', label: 'FR' },
] as const

export function LanguageSwitcher({ className }: { className?: string }) {
    const { i18n } = useTranslation()

    return (
        <div className={clsx('flex items-center rounded-lg bg-surface-2 border border-edge p-0.5', className)}>
            {LANGS.map(({ code, label }) => (
                <button
                    key={code}
                    onClick={() => i18n.changeLanguage(code)}
                    className={clsx(
                        'px-2.5 py-1 rounded-md text-xs font-semibold transition-all duration-150',
                        i18n.language === code
                            ? 'bg-gradient-brand text-white shadow-sm'
                            : 'text-white/40 hover:text-white/70',
                    )}
                >
                    {label}
                </button>
            ))}
        </div>
    )
}
