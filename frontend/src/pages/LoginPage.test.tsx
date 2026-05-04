import '@testing-library/jest-dom'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { LoginPage } from './LoginPage'

const mockLogin = vi.fn()
const mockNavigate = vi.fn()

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en' },
  }),
}))

vi.mock('../store/authStore', () => ({
  useAuthStore: () => ({ login: mockLogin }),
}))

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>()
  return { ...actual, useNavigate: () => mockNavigate }
})

vi.mock('react-hot-toast', () => ({ default: { error: vi.fn(), success: vi.fn() } }))
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div {...props}>{children}</div>,
  },
}))

function renderPage() {
  return render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>
  )
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.clear()
  })

  it('renders email and password inputs', () => {
    renderPage()
    expect(screen.getByText('common.email')).toBeTruthy()
    expect(screen.getByText('common.password')).toBeTruthy()
  })

  it('renders sign-in button', () => {
    renderPage()
    expect(screen.getByRole('button', { name: /common\.signIn/i })).toBeTruthy()
  })

  it('renders link to forgot-password', () => {
    renderPage()
    expect(screen.getByText('login.forgotPassword')).toBeTruthy()
  })

  it('renders link to register', () => {
    renderPage()
    expect(screen.getByText('login.createOneFree')).toBeTruthy()
  })

  it('shows session-expired banner when flag is in sessionStorage', () => {
    sessionStorage.setItem('session_expired', '1')
    renderPage()
    expect(screen.getByText('login.sessionExpired')).toBeTruthy()
  })

  it('clears session_expired flag after rendering', () => {
    sessionStorage.setItem('session_expired', '1')
    renderPage()
    expect(sessionStorage.getItem('session_expired')).toBeNull()
  })

  it('calls login and navigates to dashboard on successful submit', async () => {
    mockLogin.mockResolvedValueOnce(undefined)
    renderPage()

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'test@example.com' } })
    fireEvent.change(document.querySelector('input[type="password"]')!, { target: { value: 'secret' } })
    fireEvent.click(screen.getByRole('button', { name: /common\.signIn/i }))

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('test@example.com', 'secret')
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
    })
  })

  it('shows error toast on failed login', async () => {
    const toast = await import('react-hot-toast')
    mockLogin.mockRejectedValueOnce(new Error('Invalid credentials'))
    renderPage()

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'bad@example.com' } })
    fireEvent.change(document.querySelector('input[type="password"]')!, { target: { value: 'wrong' } })
    fireEvent.click(screen.getByRole('button', { name: /common\.signIn/i }))

    await waitFor(() => {
      expect(toast.default.error).toHaveBeenCalled()
    })
  })

  it('toggles password visibility', () => {
    renderPage()
    const pwInput = document.querySelector('input[type="password"]')!
    const toggleBtn = document.querySelector('button[type="button"]')!
    expect(pwInput.getAttribute('type')).toBe('password')
    fireEvent.click(toggleBtn)
    expect(document.querySelector('input[type="text"]')).toBeTruthy()
  })
})
