import { api } from './client'
import type { Document, DocumentType } from '../types'

export const documentsApi = {
  list: () => api.get<Document[]>('/documents/').then((r) => r.data),

  get: (id: string) => api.get<Document>(`/documents/${id}`).then((r) => r.data),

  upload: (file: File, documentType: DocumentType) => {
    const form = new FormData()
    form.append('file', file)
    form.append('document_type', documentType)
    return api
      .post<Document>('/documents/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data)
  },

  delete: (id: string) => api.delete(`/documents/${id}`),
}
