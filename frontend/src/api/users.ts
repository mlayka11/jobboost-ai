import { api } from './client'
import type { CareerRecommendation, User, UserStats } from '../types'

export const usersApi = {
  me: () => api.get<User>('/users/me').then((r) => r.data),

  stats: () => api.get<UserStats>('/users/me/stats').then((r) => r.data),

  recommendations: () =>
    api.get<CareerRecommendation[]>('/users/me/recommendations').then((r) => r.data),

  updateProfile: (data: { full_name?: string; job_title?: string; bio?: string }) =>
    api.patch<User>('/users/me', data).then((r) => r.data),

  changePassword: (data: { current_password: string; new_password: string }) =>
    api.post('/users/me/change-password', data),

  deleteAccount: () => api.delete('/users/me'),
}
