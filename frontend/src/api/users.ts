import { api } from './client'
import type { User } from '../types'

export const usersApi = {
  me: () => api.get<User>('/users/me').then((r) => r.data),

  updateProfile: (data: { full_name?: string; job_title?: string; bio?: string }) =>
    api.patch<User>('/users/me', data).then((r) => r.data),
}
