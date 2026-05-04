import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios'

const BASE_URL = (import.meta as any).env.VITE_API_URL || '/api/v1'

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,   // send httpOnly refresh cookie automatically
})

// ── Access token — memory only (never touches localStorage / sessionStorage) ──
let _accessToken: string | null = null

export const tokenStore = {
  getAccess: () => _accessToken,
  setAccess: (token: string) => { _accessToken = token },
  clear: () => { _accessToken = null },
}

// ── Request interceptor: attach access token ──────────────────────────────────
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  config.headers['X-Request-ID'] =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`
  if (_accessToken) {
    config.headers.Authorization = `Bearer ${_accessToken}`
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

    // Only retry once; skip auth endpoints to avoid masking invalid credentials
    if (
      error.response?.status === 401 &&
      !original._retry &&
      original.url !== '/auth/login' &&
      original.url !== '/auth/register' &&
      original.url !== '/auth/refresh' &&
      original.url !== '/auth/logout'
    ) {
      original._retry = true

      if (isRefreshing) {
        return new Promise((resolve) => {
          queue.push((token) => {
            original.headers.Authorization = `Bearer ${token}`
            resolve(api(original))
          })
        })
      }

      isRefreshing = true

      try {
        // No body needed — the browser sends the httpOnly refresh cookie automatically
        const { data } = await api.post<{ access_token: string }>('/auth/refresh')
        tokenStore.setAccess(data.access_token)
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
