import axios from 'axios'
import { api } from './client'
import type { InterviewReportPublic } from '../types'

const BASE_URL = (import.meta as any).env.VITE_API_URL ?? '/api/v1'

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

const publicApi = axios.create({ baseURL: BASE_URL })

export const interviewReportsApi = {
  search: (company = '', job = '') =>
    api.get<InterviewReport[]>('/interview-reports/', { params: { company, job } }).then((r) => r.data),

  create: (data: InterviewReportCreate) =>
    api.post<InterviewReport>('/interview-reports/', data).then((r) => r.data),

  delete: (id: string) => api.delete(`/interview-reports/${id}`),

  searchPublic: (params: { company?: string; job?: string; difficulty?: string; outcome?: string; skip?: number; limit?: number } = {}) =>
    publicApi.get<InterviewReportPublic[]>('/interview-reports/public', { params }).then((r) => r.data),
}
