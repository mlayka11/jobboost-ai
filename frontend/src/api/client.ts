import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios'

const BASE_URL = (import.meta as any).env.VITE_API_URL ?? '/api/v1'

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: false,
})

// ── Token helpers (stored in memory + localStorage for persistence) ────────────
const TOKEN_KEY = 'jb_access'
const REFRESH_KEY = 'jb_refresh'

export const tokenStore = {
  getAccess: () => localStorage.getItem(TOKEN_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  set: (access: string, refresh: string) => {
    localStorage.setItem(TOKEN_KEY, access)
    localStorage.setItem(REFRESH_KEY, refresh)
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

// ── Request interceptor: attach access token ─────────────────────────────────
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStore.getAccess()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ── Response interceptor: silent token refresh on 401 ────────────────────────
let isRefreshing = false
let queue: Array<(token: string) => void> = []

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    // Only retry once; skip refresh endpoint itself to avoid loops
    if (
      error.response?.status === 401 &&
      !original._retry &&
      original.url !== '/auth/refresh'
    ) {
      original._retry = true

      if (isRefreshing) {
        // Queue requests while refresh is in progress
        return new Promise((resolve) => {
          queue.push((token) => {
            original.headers.Authorization = `Bearer ${token}`
            resolve(api(original))
          })
        })
      }

      isRefreshing = true
      const refreshToken = tokenStore.getRefresh()

      if (!refreshToken) {
        tokenStore.clear()
        window.location.href = '/login'
        return Promise.reject(error)
      }

      try {
        const { data } = await api.post('/auth/refresh', { refresh_token: refreshToken })
        tokenStore.set(data.access_token, data.refresh_token)
        queue.forEach((cb) => cb(data.access_token))
        queue = []
        original.headers.Authorization = `Bearer ${data.access_token}`
        return api(original)
      } catch {
        tokenStore.clear()
        queue = []
        sessionStorage.setItem('session_expired', '1')
        window.location.href = '/login'
        return Promise.reject(error)
      } finally {
        isRefreshing = false
      }
    }

    // Normalize SlowAPI 429 format: {"error": "N per X"} → {"detail": "..."}
    if (error.response?.status === 429) {
      const data = error.response.data as Record<string, unknown>
      if (!data.detail && data.error) {
        data.detail = 'Too many requests — please slow down and try again.'
      }
    }

    return Promise.reject(error)
  }
)
