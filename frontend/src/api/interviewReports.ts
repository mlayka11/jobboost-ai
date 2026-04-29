import { api } from './client'

export interface InterviewReportCreate {
  company_name: string
  job_title: string
  questions: string[]
  difficulty?: string
  outcome?: string
  interview_date?: string
  is_anonymous: boolean
}

export interface InterviewReport {
  id: string
  company_name: string
  job_title: string
  questions: string[]
  difficulty: string | null
  outcome: string | null
  interview_date: string | null
  is_anonymous: boolean
  submitted_by: string | null
  created_at: string
  is_own: boolean
}

export const interviewReportsApi = {
  search: (company = '', job = '') =>
    api.get<InterviewReport[]>('/interview-reports/', { params: { company, job } }).then((r) => r.data),

  create: (data: InterviewReportCreate) =>
    api.post<InterviewReport>('/interview-reports/', data).then((r) => r.data),

  delete: (id: string) => api.delete(`/interview-reports/${id}`),
}
