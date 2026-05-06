import axios from 'axios'
import type { TFunction } from 'i18next'

type AuthFlow = 'login' | 'register' | 'forgotPassword' | 'resetPassword'

interface ValidationDetail {
  msg?: string
  type?: string
  loc?: Array<string | number>
}

function normalizeDetail(detail: unknown): string | undefined {
  if (typeof detail === 'string') return detail

  if (Array.isArray(detail)) {
    const first = detail.find((item): item is ValidationDetail => {
      return !!item && typeof item === 'object' && 'msg' in item
    })

    return first?.msg?.replace(/^Value error,\s*/i, '')
  }

  return undefined
}

function registerMessageFromDetail(detail: string | undefined, t: TFunction) {
  if (!detail) return undefined

  if (/already exists|already in use/i.test(detail)) return t('register.emailAlreadyUsed')
  if (/valid email|email/i.test(detail)) return t('register.emailInvalid')
  if (/full name.*empty|field required/i.test(detail)) return t('register.fullNameRequired')
  if (/full name.*too long/i.test(detail)) return t('register.fullNameTooLong')
  if (/at least 8/i.test(detail)) return t('register.passwordNeedsLength')
  if (/uppercase/i.test(detail)) return t('register.passwordNeedsUpper')
  if (/digit|number/i.test(detail)) return t('register.passwordNeedsDigit')

  return detail
}

function resetMessageFromDetail(detail: string | undefined, t: TFunction) {
  if (!detail) return undefined

  if (/expired|invalid/i.test(detail)) return t('login.invalidResetLink')
  if (/at least 8/i.test(detail)) return t('register.passwordNeedsLength')

  return detail
}

export function getAuthErrorMessage(error: unknown, t: TFunction, flow: AuthFlow) {
  if (!axios.isAxiosError(error)) return t('common.error')

  if (error.code === 'ECONNABORTED') return t('common.timeoutError')
  if (!error.response) return t('common.networkError')

  const status = error.response.status
  const detail = normalizeDetail(error.response.data?.detail)

  if (status === 429) return t('common.tooManyAttempts')

  if (flow === 'login') {
    if (status === 401 || status === 422) return t('login.invalidCredentials')
    return detail ?? t('common.error')
  }

  if (flow === 'register') {
    return registerMessageFromDetail(detail, t) ?? t('register.registrationFailed')
  }

  if (flow === 'resetPassword') {
    return resetMessageFromDetail(detail, t) ?? t('common.error')
  }

  return detail ?? t('common.error')
}
