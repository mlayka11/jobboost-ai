import { render } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { LanguageSwitcher } from './LanguageSwitcher'

// Mock i18next
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string) => key,
        i18n: { changeLanguage: vi.fn(), language: 'en' },
    }),
}))

describe('LanguageSwitcher', () => {
    it('renders without crashing and shows EN and FR buttons', () => {
        const { getByText } = render(<LanguageSwitcher />)
        expect(getByText('EN')).toBeTruthy()
        expect(getByText('FR')).toBeTruthy()
    })
})
