export interface User {
  id: string
  email: string
  full_name: string
  job_title: string | null
  bio: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface TokenPair {
  access_token: string
  token_type: string
}

export type DocumentType = 'cv' | 'cover_letter'

export interface Document {
  id: string
  document_type: DocumentType
  filename: string
  file_size: number
  mime_type: string
  version: number
  created_at: string
}

export type AnalysisType =
  | 'cv_analysis'
  | 'cover_letter'
  | 'interview_prep'
  | 'cv_job_match'
  | 'job_extraction'
  | 'ats_scan'
  | 'cold_email'
  | 'followup_email'
  | 'offer_comparison'
  | 'linkedin_optimize'

export interface Analysis {
  id: string
  analysis_type: AnalysisType
  document_id: string | null
  result: Record<string, unknown>
  model_used: string
  created_at: string
}

// AI result shapes
export interface CVAnalysisResult {
  overall_score: number
  summary: string
  strengths: string[]
  weaknesses: string[]
  structure: { score: number; feedback: string }
  clarity: { score: number; feedback: string }
  keywords: { found: string[]; missing: string[] }
  action_items: string[]
}

export interface CoverLetterResult {
  cover_letter: string
  key_points_highlighted: string[]
  tone_used: string
}

export interface InterviewPrepResult {
  questions: {
    question: string
    category: string
    tip: string
    sample_answer_structure: string
  }[]
  general_tips: string[]
  topics_to_prepare: string[]
}

export interface CVMatchResult {
  match_score: number
  verdict: string
  matched_skills: string[]
  missing_skills: string[]
  matched_experience: string[]
  gaps: string[]
  recommendations: string[]
}

export type ApplicationStatus =
  | 'saved'
  | 'applied'
  | 'phone_screen'
  | 'interview'
  | 'offer'
  | 'rejected'
  | 'withdrawn'

export interface Application {
  id: string
  user_id: string
  company_name: string
  job_title: string
  job_url?: string
  status: ApplicationStatus
  notes?: string
  applied_at?: string
  follow_up_date?: string
  created_at: string
  updated_at: string
}

export interface SkillGap {
  skill: string
  frequency: number
  percentage: number
}

export interface SkillGapsResult {
  gaps: SkillGap[]
  total_analyses: number
}

export interface CVScorePoint {
  date: string
  score: number
  analysis_id: string
}

export interface CVScoreHistory {
  history: CVScorePoint[]
}

export interface ExtractedJob {
  job_title: string | null
  company: string | null
  location: string | null
  job_description: string
}

export interface ColdEmailResult {
  subject: string
  email_body: string
  key_hooks: string[]
  follow_up_tip: string
}

export interface InterviewReportPublic {
  id: string
  company_name: string
  job_title: string
  questions: string[]
  difficulty: string | null
  outcome: string | null
  interview_date: string | null
  submitted_by: string | null
  created_at: string
}

// ── CV Builder ────────────────────────────────────────────────────────────────

export interface CVExperience {
  company: string
  position: string
  start_date: string
  end_date?: string
  location?: string
  description: string
  bullets: string[]
}

export interface CVEducation {
  institution: string
  degree: string
  field?: string
  start_date: string
  end_date?: string
  gpa?: string
  location?: string
}

export interface CVProject {
  name: string
  description: string
  technologies: string[]
  url?: string
}

export interface CVCertification {
  name: string
  issuer: string
  date?: string
}

export interface CVLanguageItem {
  language: string
  level: string
}

export interface CVBuilderData {
  full_name: string
  email: string
  phone?: string
  location?: string
  linkedin?: string
  github?: string
  website?: string
  summary?: string
  experience: CVExperience[]
  education: CVEducation[]
  skills: string[]
  languages: CVLanguageItem[]
  projects: CVProject[]
  certifications: CVCertification[]
}

export interface SavedCV {
  id: string
  name: string
  data: CVBuilderData
  share_token?: string | null
  created_at: string
  updated_at: string
}

export interface ATSScanResult {
  ats_score: number
  verdict: 'Pass' | 'Borderline' | 'Fail'
  matched_keywords: Array<{ keyword: string; occurrences: number; importance: 'high' | 'medium' | 'low' }>
  missing_keywords: Array<{ keyword: string; importance: 'high' | 'medium' | 'low'; suggestion: string }>
  formatting_flags: string[]
  section_scores: Record<string, number>
  quick_wins: string[]
  summary: string
}

export interface OfferScore {
  compensation: number
  growth: number
  work_life_balance: number
  culture: number
  priorities_match: number
}

export interface OfferCompareOffer {
  name: string
  scores: OfferScore
  overall_score: number
  pros: string[]
  cons: string[]
  red_flags: string[]
}

export interface OfferCompareResult {
  recommendation: string
  reasoning: string
  offers: OfferCompareOffer[]
  negotiation_tips: string[]
}

export interface LinkedInOptimizeResult {
  overall_score: number
  headline_rewrite: string
  summary_rewrite: string
  section_scores: Record<string, number>
  missing_sections: string[]
  keyword_gaps: string[]
  quick_wins: string[]
  ssr_tips: string[]
}

export interface AnswerEvalResult {
  score: number
  feedback: string
  strengths: string[]
  improvements: string[]
  improved_answer_hint: string
}

export interface UserStats {
  total_documents: number
  total_analyses: number
  total_applications: number
  analyses_by_type: Record<string, number>
  applications_by_status: Record<string, number>
  avg_cv_score: number | null
}

export interface CareerRecommendation {
  id: string
  title: string
  detail: string
  priority: number
  route: string
  category: string
  accent: string
}
