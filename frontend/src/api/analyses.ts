import { api } from './client'
import type { Analysis, AnswerEvalResult, ColdEmailResult, CVScoreHistory, ExtractedJob, SkillGapsResult } from '../types'

export const analysesApi = {
  list: (skip = 0, limit = 20, analysis_type?: string) =>
    api.get<Analysis[]>('/analyses/', { params: { skip, limit, ...(analysis_type ? { analysis_type } : {}) } }).then((r) => r.data),

  count: (analysis_type?: string) =>
    api.get<{ count: number }>('/analyses/count', { params: analysis_type ? { analysis_type } : {} }).then((r) => r.data),

  get: (id: string) => api.get<Analysis>(`/analyses/${id}`).then((r) => r.data),

  analyzeCV: (document_id: string, job_description?: string, output_language = 'en') =>
    api.post<Analysis>('/analyses/cv', { document_id, job_description, output_language }).then((r) => r.data),

  generateCoverLetter: (document_id: string, job_description: string, tone = 'professional', output_language = 'en') =>
    api
      .post<Analysis>('/analyses/cover-letter', { document_id, job_description, tone, output_language })
      .then((r) => r.data),

  interviewPrep: (document_id: string, job_description: string, num_questions = 10, output_language = 'en') =>
    api
      .post<Analysis>('/analyses/interview-prep', { document_id, job_description, num_questions, output_language })
      .then((r) => r.data),

  cvJobMatch: (document_id: string, job_description: string, output_language = 'en') =>
    api.post<Analysis>('/analyses/match', { document_id, job_description, output_language }).then((r) => r.data),

  evaluateAnswer: (question: string, answer: string, document_id?: string, output_language = 'en') =>
    api
      .post<AnswerEvalResult>('/analyses/evaluate-answer', { question, answer, document_id, output_language })
      .then((r) => r.data),

  technicalInterview: (topic: string, context: string | undefined, num_questions = 10, output_language = 'en') =>
    api.post<import('../types').Analysis>('/analyses/technical-interview', { topic, context, num_questions, output_language }).then((r) => r.data),

  generateCodingChallenge: (topic: string, difficulty = 'medium') =>
    api.post('/analyses/coding-challenge', { topic, difficulty }).then((r) => r.data),

  runCode: (code: string, language: string, stdin = '') =>
    api.post<{ stdout: string; stderr: string; code: number; language: string }>(
      '/analyses/run-code', { code, language, stdin }
    ).then((r) => r.data),

  evaluateCode: (payload: {
    problem_title: string
    problem_description: string
    code: string
    language: string
    execution_result?: { stdout: string; stderr: string; code: number } | null
  }) => api.post('/analyses/evaluate-code', payload).then((r) => r.data),

  exportLatex: async (analysis_id: string): Promise<void> => {
    const response = await api.get(`/analyses/${analysis_id}/export/latex`, { responseType: 'blob' })
    const url = URL.createObjectURL(new Blob([response.data], { type: 'application/x-latex' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `cover_letter_${analysis_id}.tex`
    a.click()
    URL.revokeObjectURL(url)
  },

  extractJobFromUrl: (url: string, output_language = 'en') =>
    api.post<ExtractedJob>('/analyses/extract-job', { url, output_language }).then((r) => r.data),

  generateColdEmail: (document_id: string, job_description: string, output_language = 'en') =>
    api.post<ColdEmailResult>('/analyses/cold-email', { document_id, job_description, output_language }).then((r) => r.data),

  skillGaps: () =>
    api.get<SkillGapsResult>('/analyses/skill-gaps').then((r) => r.data),

  cvScoreHistory: (limit = 30) =>
    api.get<CVScoreHistory>('/analyses/cv-score-history', { params: { limit } }).then((r) => r.data),

  atsScan: (document_id: string, job_description: string, output_language = 'en') =>
    api.post<Analysis>('/analyses/ats-scan', { document_id, job_description, output_language }).then((r) => r.data),

  followupEmail: (payload: {
    company_name: string
    job_title: string
    days_since_applied: number
    notes?: string
    output_language?: string
  }) => api.post<{ subject: string; email_body: string; tone_note: string }>('/analyses/followup-email', payload).then((r) => r.data),

  compareOffers: (payload: {
    offers: Array<{
      name: string
      salary?: string
      location?: string
      remote?: string
      company_size?: string
      role_level?: string
      equity?: string
      benefits?: string
      notes?: string
    }>
    priorities: string[]
    output_language?: string
  }) => api.post<import('../types').OfferCompareResult>('/analyses/compare-offers', payload).then((r) => r.data),

  linkedinOptimize: (linkedin_text: string, target_role?: string, output_language = 'en') =>
    api.post<Analysis>('/analyses/linkedin-optimize', { linkedin_text, target_role, output_language }).then((r) => r.data),
}
