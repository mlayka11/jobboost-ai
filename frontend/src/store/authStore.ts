import { create } from 'zustand'
import { authApi } from '../api/auth'
import { api, tokenStore } from '../api/client'
import type { User } from '../types'

interface AuthState {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, fullName: string) => Promise<void>
  logout: () => void
  loadUser: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,

  login: async (email, password) => {
    const tokens = await authApi.login(email, password)
    tokenStore.setAccess(tokens.access_token)
    const user = await authApi.me()
    set({ user, isAuthenticated: true })
  },

  register: async (email, password, fullName) => {
    await authApi.register(email, password, fullName)
    const tokens = await authApi.login(email, password)
    tokenStore.setAccess(tokens.access_token)
    const user = await authApi.me()
    set({ user, isAuthenticated: true })
  },

  logout: () => {
    tokenStore.clear()
    set({ user: null, isAuthenticated: false })
    // Fire-and-forget: clears httpOnly cookie + invalidates server-side token hash
    void api.post('/auth/logout').catch(() => {})
  },

  loadUser: async () => {
    try {
      // No access token in memory (page refresh) — attempt silent session recovery
      // via the httpOnly refresh cookie the browser sends automatically
      if (!tokenStore.getAccess()) {
        const { data } = await api.post<{ access_token: string }>('/auth/refresh')
        tokenStore.setAccess(data.access_token)
      }
      const user = await authApi.me()
      set({ user, isAuthenticated: true, isLoading: false })
    } catch {
      tokenStore.clear()
      set({ user: null, isAuthenticated: false, isLoading: false })
    }
  },
}))
