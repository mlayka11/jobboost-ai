import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ApplicationsPage } from './ApplicationsPage'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key}(${JSON.stringify(opts)})` : key,
    i18n: { language: 'en' },
  }),
}))

vi.mock('react-hot-toast', () => ({ default: { error: vi.fn(), success: vi.fn() } }))

vi.mock('../api/applications', () => ({
  applicationsApi: {
    list: vi.fn().mockResolvedValue([]),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}))

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <ApplicationsPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('ApplicationsPage', () => {
  it('renders heading and add button', () => {
    renderPage()
    expect(screen.getByText('applications.title')).toBeTruthy()
    expect(screen.getAllByText('applications.addApplication').length).toBeGreaterThan(0)
  })

  it('shows empty state in kanban view when no applications', async () => {
    renderPage()
    const empty = await screen.findByText('applications.noApplicationsYet')
    expect(empty).toBeTruthy()
  })

  it('renders view-toggle buttons', () => {
    renderPage()
    // Kanban and List toggle buttons exist (they use icon-only, so check by role)
    const buttons = screen.getAllByRole('button')
    expect(buttons.length).toBeGreaterThan(1)
  })
})
