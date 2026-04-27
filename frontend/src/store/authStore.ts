import { create } from 'zustand'
import { authApi } from '../api/auth'
import { tokenStore } from '../api/client'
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
    tokenStore.set(tokens.access_token, tokens.refresh_token)
    const user = await authApi.me()
    set({ user, isAuthenticated: true })
  },

  register: async (email, password, fullName) => {
    await authApi.register(email, password, fullName)
    // auto-login after registration
    const tokens = await authApi.login(email, password)
    tokenStore.set(tokens.access_token, tokens.refresh_token)
    const user = await authApi.me()
    set({ user, isAuthenticated: true })
  },

  logout: () => {
    tokenStore.clear()
    set({ user: null, isAuthenticated: false })
  },

  loadUser: async () => {
    const token = tokenStore.getAccess()
    if (!token) {
      set({ isLoading: false })
      return
    }
    try {
      const user = await authApi.me()
      set({ user, isAuthenticated: true, isLoading: false })
    } catch {
      tokenStore.clear()
      set({ user: null, isAuthenticated: false, isLoading: false })
    }
  },
}))
