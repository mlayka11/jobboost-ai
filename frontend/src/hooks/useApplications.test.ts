import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createElement } from 'react'
import { useApplicationsList, useDeleteApplication } from './useApplications'
import type { Application } from '../types'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en' },
  }),
}))

vi.mock('react-hot-toast', () => ({ default: { error: vi.fn(), success: vi.fn() } }))

vi.mock('../api/applications', () => ({
  applicationsApi: {
    list: vi.fn(),
    delete: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
}))

const mockApplications: Application[] = [
  {
    id: 'app-1',
    user_id: 'user-1',
    company_name: 'Acme Corp',
    job_title: 'Engineer',
    status: 'applied',
    created_at: '2024-01-01',
    updated_at: '2024-01-01',
  },
]

function makeWrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client: qc }, children)
}

describe('useApplicationsList', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    const { applicationsApi } = await import('../api/applications')
    vi.mocked(applicationsApi.list).mockResolvedValue(mockApplications)
  })

  it('fetches and returns applications', async () => {
    const { result } = renderHook(() => useApplicationsList(), { wrapper: makeWrapper() })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toHaveLength(1)
    expect(result.current.data![0].company_name).toBe('Acme Corp')
  })
})

describe('useDeleteApplication', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    const { applicationsApi } = await import('../api/applications')
    vi.mocked(applicationsApi.delete).mockResolvedValue({} as never)
  })

  it('calls applicationsApi.delete with the given id', async () => {
    const { result } = renderHook(() => useDeleteApplication(), { wrapper: makeWrapper() })
    result.current.mutate('app-1')
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const { applicationsApi } = await import('../api/applications')
    expect(applicationsApi.delete).toHaveBeenCalledWith('app-1')
  })
})
