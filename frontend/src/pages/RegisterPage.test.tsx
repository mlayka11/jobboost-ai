import '@testing-library/jest-dom'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { RegisterPage } from './RegisterPage'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en' },
  }),
}))

vi.mock('../store/authStore', () => ({
  useAuthStore: () => ({
    register: vi.fn(),
  }),
}))

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>()
  return { ...actual, useNavigate: () => vi.fn() }
})

vi.mock('react-hot-toast', () => ({ default: { error: vi.fn(), success: vi.fn() } }))

function renderPage() {
  return render(
    <MemoryRouter>
      <RegisterPage />
    </MemoryRouter>
  )
}

describe('RegisterPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders form fields', () => {
    renderPage()
    expect(screen.getByText('common.fullName')).toBeTruthy()
    expect(screen.getByText('common.email')).toBeTruthy()
    expect(screen.getByText('common.password')).toBeTruthy()
    expect(screen.getByText('register.confirmPassword')).toBeTruthy()
  })

  it('shows password hint indicators when typing', () => {
    renderPage()
    const passwordInput = screen.getAllByRole('textbox').find(
      (el) => el.getAttribute('autocomplete') === 'new-password'
    ) ?? document.querySelector('input[autocomplete="new-password"]')!
    fireEvent.change(passwordInput, { target: { value: 'abc' } })
    expect(screen.getByText('register.pwLength')).toBeTruthy()
    expect(screen.getByText('register.pwUpper')).toBeTruthy()
    expect(screen.getByText('register.pwDigit')).toBeTruthy()
  })

  it('disables submit when password is invalid', () => {
    renderPage()
    const passwordInput = document.querySelector('input[autocomplete="new-password"]')!
    fireEvent.change(passwordInput, { target: { value: 'short' } })
    const submitBtn = screen.getByRole('button', { name: /register\.createBtn/i })
    expect(submitBtn).toBeDisabled()
  })

  it('enables submit when password meets all rules', () => {
    renderPage()
    const passwordInputs = document.querySelectorAll('input[type="password"]')
    fireEvent.change(passwordInputs[0], { target: { value: 'Secure1Pass' } })
    fireEvent.change(passwordInputs[1], { target: { value: 'Secure1Pass' } })
    const submitBtn = screen.getByRole('button', { name: /register\.createBtn/i })
    expect(submitBtn).not.toBeDisabled()
  })

  it('shows password mismatch error', () => {
    renderPage()
    const passwordInputs = document.querySelectorAll('input[type="password"]')
    fireEvent.change(passwordInputs[0], { target: { value: 'Secure1Pass' } })
    fireEvent.change(passwordInputs[1], { target: { value: 'Different1' } })
    expect(screen.getByText('register.passwordMismatch')).toBeTruthy()
  })
})
