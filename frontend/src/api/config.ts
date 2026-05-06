const DEFAULT_API_BASE_URL = '/api/v1'
const AZURE_API_BASE_URL =
  'https://jobboost-backend.livelyplant-d357cb5a.francecentral.azurecontainerapps.io/api/v1'

function trimTrailingSlash(value: string): string {
  const trimmed = value.trim().replace(/\/+$/, '')
  return trimmed || DEFAULT_API_BASE_URL
}

export function resolveApiBaseUrl(): string {
  const configuredUrl = ((import.meta as any).env?.VITE_API_URL as string | undefined)?.trim()
  if (configuredUrl) return trimTrailingSlash(configuredUrl)

  // Vite env vars are baked into the static bundle; this keeps the Azure SWA
  // deployment working even if the API URL was only added after the build.
  if (
    typeof window !== 'undefined' &&
    window.location.hostname.endsWith('.azurestaticapps.net')
  ) {
    return AZURE_API_BASE_URL
  }

  return DEFAULT_API_BASE_URL
}

export const API_BASE_URL = resolveApiBaseUrl()
