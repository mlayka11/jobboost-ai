import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { cvBuilderApi } from '../api/cvBuilder'
import type { CVBuilderData } from '../types'

export function useSavedCVs() {
  return useQuery({
    queryKey: ['saved-cvs'],
    queryFn: cvBuilderApi.listSaved,
  })
}

export function useSaveCV() {
  const qc = useQueryClient()
  const { t } = useTranslation()
  return useMutation({
    mutationFn: ({ name, data }: { name: string; data: CVBuilderData }) =>
      cvBuilderApi.saveCV(name, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['saved-cvs'] })
      toast.success(t('cvBuilder.saveSuccess'))
    },
    onError: () => toast.error(t('cvBuilder.saveError')),
  })
}

export function useUpdateSavedCV() {
  const qc = useQueryClient()
  const { t } = useTranslation()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: CVBuilderData }) =>
      cvBuilderApi.updateSaved(id, undefined, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['saved-cvs'] })
      toast.success(t('cvBuilder.updateSuccess'))
    },
    onError: () => toast.error(t('cvBuilder.saveError')),
  })
}

export function useDeleteSavedCV() {
  const qc = useQueryClient()
  const { t } = useTranslation()
  return useMutation({
    mutationFn: (id: string) => cvBuilderApi.deleteSaved(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['saved-cvs'] })
      toast.success(t('cvBuilder.deleteSuccess'))
    },
    onError: () => toast.error(t('cvBuilder.deleteError')),
  })
}
