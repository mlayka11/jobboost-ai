import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { ProtectedRoute } from './ProtectedRoute'

const mockStore = { isAuthenticated: false, isLoading: false }

vi.mock('../store/authStore', () => ({
  useAuthStore: () => mockStore,
}))

function renderRoute(path = '/dashboard') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<div>Protected Content</div>} />
        </Route>
        <Route path="/login" element={<div>Login Page</div>} />
      </Routes>
    </MemoryRouter>
  )
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    mockStore.isAuthenticated = false
    mockStore.isLoading = false
  })

  it('redirects to /login when not authenticated', () => {
    renderRoute()
    expect(screen.getByText('Login Page')).toBeTruthy()
  })

  it('renders protected content when authenticated', () => {
    mockStore.isAuthenticated = true
    renderRoute()
    expect(screen.getByText('Protected Content')).toBeTruthy()
  })

  it('shows loading spinner while auth state is resolving', () => {
    mockStore.isLoading = true
    const { container } = renderRoute()
    expect(container.querySelector('svg')).toBeTruthy()
    expect(screen.queryByText('Login Page')).toBeNull()
    expect(screen.queryByText('Protected Content')).toBeNull()
  })
})
