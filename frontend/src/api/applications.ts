import { api } from './client'
import type { Application, ApplicationStatus } from '../types'

export interface ApplicationCreate {
  company_name: string
  job_title: string
  job_url?: string
  status?: ApplicationStatus
  notes?: string
  applied_at?: string
  follow_up_date?: string
}

export interface ApplicationAnalytics {
  total: number
  by_status: Record<string, number>
  response_rate: number
  avg_days_to_response: number | null
  top_companies: Array<{ company: string; count: number }>
  applications_per_month: Array<{ month: string; count: number }>
}

export const applicationsApi = {
  list: () => api.get<Application[]>('/applications/').then((r) => r.data),

  get: (id: string) => api.get<Application>(`/applications/${id}`).then((r) => r.data),

  create: (data: ApplicationCreate) =>
    api.post<Application>('/applications/', data).then((r) => r.data),

  update: (id: string, data: Partial<ApplicationCreate> & { status?: ApplicationStatus }) =>
    api.patch<Application>(`/applications/${id}`, data).then((r) => r.data),

  delete: (id: string) => api.delete(`/applications/${id}`),

  analytics: () => api.get<ApplicationAnalytics>('/applications/analytics').then((r) => r.data),
}
