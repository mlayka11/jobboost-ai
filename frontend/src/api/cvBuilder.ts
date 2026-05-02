import { api } from './client'
import type { CVBuilderData, SavedCV } from '../types'

export const cvBuilderApi = {
  optimize: (data: CVBuilderData, target_job?: string, output_language = 'en') =>
    api.post<CVBuilderData>('/cv-builder/optimize', { data, target_job, output_language }).then((r) => r.data),

  exportCV: async (data: CVBuilderData, template = 'modern', output_format = 'pdf'): Promise<void> => {
    const response = await api.post(
      '/cv-builder/export',
      { data, template, output_format },
      { responseType: 'blob' },
    )
    const ext = output_format === 'pdf' ? 'pdf' : 'docx'
    const mimeType = output_format === 'pdf'
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    const url = URL.createObjectURL(new Blob([response.data], { type: mimeType }))
    const a = document.createElement('a')
    a.href = url
    a.download = `cv_${template}.${ext}`
    a.click()
    URL.revokeObjectURL(url)
  },

  listSaved: () =>
    api.get<SavedCV[]>('/cv-builder/saved').then((r) => r.data),

  saveCV: (name: string, data: CVBuilderData) =>
    api.post<SavedCV>('/cv-builder/saved', { name, data }).then((r) => r.data),

  updateSaved: (id: string, name?: string, data?: CVBuilderData) =>
    api.put<SavedCV>(`/cv-builder/saved/${id}`, { name, data }).then((r) => r.data),

  deleteSaved: (id: string) =>
    api.delete(`/cv-builder/saved/${id}`),

  shareCV: (id: string) =>
    api.post<{ share_token: string; share_url: string }>(`/cv-builder/saved/${id}/share`).then((r) => r.data),

  unshareCV: (id: string) =>
    api.delete(`/cv-builder/saved/${id}/share`),

  getPublicCV: (token: string) =>
    api.get<{ name: string; data: CVBuilderData }>(`/cv-builder/public/${token}`).then((r) => r.data),

  diffCVs: (idA: string, idB: string) =>
    api.get<{
      cv_a: { id: string; name: string; data: CVBuilderData; updated_at: string }
      cv_b: { id: string; name: string; data: CVBuilderData; updated_at: string }
    }>(`/cv-builder/saved/${idA}/diff/${idB}`).then((r) => r.data),
}
