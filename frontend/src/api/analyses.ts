import { api } from './client'
import type { Analysis, AnswerEvalResult } from '../types'

export const analysesApi = {
  list: (skip = 0, limit = 20, analysis_type?: string) =>
    api.get<Analysis[]>('/analyses/', { params: { skip, limit, ...(analysis_type ? { analysis_type } : {}) } }).then((r) => r.data),

  count: (analysis_type?: string) =>
    api.get<{ count: number }>('/analyses/count', { params: analysis_type ? { analysis_type } : {} }).then((r) => r.data),

  get: (id: string) => api.get<Analysis>(`/analyses/${id}`).then((r) => r.data),

  analyzeCV: (document_id: string, job_description?: string) =>
    api.post<Analysis>('/analyses/cv', { document_id, job_description }).then((r) => r.data),

  generateCoverLetter: (document_id: string, job_description: string, tone = 'professional') =>
    api
      .post<Analysis>('/analyses/cover-letter', { document_id, job_description, tone })
      .then((r) => r.data),

  interviewPrep: (document_id: string, job_description: string, num_questions = 10) =>
    api
      .post<Analysis>('/analyses/interview-prep', { document_id, job_description, num_questions })
      .then((r) => r.data),

  cvJobMatch: (document_id: string, job_description: string) =>
    api.post<Analysis>('/analyses/match', { document_id, job_description }).then((r) => r.data),

  evaluateAnswer: (question: string, answer: string, document_id?: string) =>
    api
      .post<AnswerEvalResult>('/analyses/evaluate-answer', { question, answer, document_id })
      .then((r) => r.data),
}
