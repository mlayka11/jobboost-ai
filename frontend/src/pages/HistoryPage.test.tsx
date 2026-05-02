import '@testing-library/jest-dom'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HistoryPage } from './HistoryPage'
import { analysesApi } from '../api/analyses'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts ? `${key}:${JSON.stringify(opts)}` : key,
    i18n: { language: 'en' },
  }),
}))

vi.mock('../api/analyses', () => ({
  analysesApi: {
    list: vi.fn().mockResolvedValue([]),
    count: vi.fn().mockResolvedValue({ count: 0 }),
  },
}))

vi.mock('../components/ui/Skeleton', () => ({
  SkeletonRow: () => <div data-testid="skeleton-row" />,
}))

vi.mock('../components/ui/ScoreRing', () => ({
  ScoreRing: ({ score }: { score: number }) => <span data-testid="score-ring">{score}</span>,
}))

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

function makeClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } })
}

function renderPage() {
  return render(
    <QueryClientProvider client={makeClient()}>
      <MemoryRouter>
        <HistoryPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('HistoryPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders page title and subtitle', () => {
    renderPage()
    expect(screen.getByText('history.title')).toBeTruthy()
    expect(screen.getByText('history.subtitle')).toBeTruthy()
  })

  it('renders all filter tab buttons', () => {
    renderPage()
    expect(screen.getByText('history.filterAll')).toBeTruthy()
    expect(screen.getByText('history.cvAnalysis')).toBeTruthy()
    expect(screen.getByText('history.coverLetter')).toBeTruthy()
    expect(screen.getByText('history.interviewPrep')).toBeTruthy()
    expect(screen.getByText('history.jobMatch')).toBeTruthy()
  })

  it('renders skeleton rows on initial load', () => {
    renderPage()
    expect(screen.getAllByTestId('skeleton-row').length).toBeGreaterThan(0)
  })

  it('highlights the active filter tab', () => {
    renderPage()
    const allTab = screen.getByText('history.filterAll')
    expect(allTab.closest('button')?.className).toMatch(/brand/)
  })

  it('switches active filter when a tab is clicked', () => {
    renderPage()
    const cvTab = screen.getByText('history.cvAnalysis')
    fireEvent.click(cvTab)
    expect(cvTab.closest('button')?.className).toMatch(/brand/)
  })

  it('resets page to 0 when filter changes', () => {
    renderPage()
    fireEvent.click(screen.getByText('history.coverLetter'))
    expect(vi.mocked(analysesApi.list)).toHaveBeenCalledWith(0, expect.any(Number), 'cover_letter')
  })
})
