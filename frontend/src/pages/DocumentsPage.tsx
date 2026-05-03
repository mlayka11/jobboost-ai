import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { documentsApi } from '../api/documents'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { SkeletonRow } from '../components/ui/Skeleton'
import { PageGrid, PageHero } from '../components/PageChrome'
import type { DocumentType } from '../types'
import { FileText, Loader2, Trash2, Upload, FolderOpen, Zap, X } from 'lucide-react'
import toast from 'react-hot-toast'

const ACCEPTED = '.pdf,.docx,.tex'
const MAX_MB = 5

function formatSize(bytes: number) {
  return bytes < 1_048_576
    ? `${(bytes / 1024).toFixed(0)} KB`
    : `${(bytes / 1_048_576).toFixed(1)} MB`
}

export function DocumentsPage() {
  const qc = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [docType, setDocType] = useState<DocumentType>('cv')
  const [dragOver, setDragOver] = useState(false)
  const [uploadingFile, setUploadingFile] = useState<{ name: string; size: number } | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const { t, i18n } = useTranslation()

  const { data: documents, isLoading } = useQuery({
    queryKey: ['documents'],
    queryFn: documentsApi.list,
  })

  const uploadMut = useMutation({
    mutationFn: ({ file, type }: { file: File; type: DocumentType }) =>
      documentsApi.upload(file, type),
    onSuccess: () => {
      toast.success(t('documents.uploaded'))
      qc.invalidateQueries({ queryKey: ['documents'] })
      qc.invalidateQueries({ queryKey: ['userStats'] })
      setUploadingFile(null)
    },
    onError: (err: { response?: { data?: { detail?: string } } }) => {
      toast.error(err.response?.data?.detail ?? t('documents.uploadFailed'))
      setUploadingFile(null)
    },
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => documentsApi.delete(id),
    onSuccess: () => {
      toast.success(t('documents.deleted'))
      qc.invalidateQueries({ queryKey: ['documents'] })
      qc.invalidateQueries({ queryKey: ['userStats'] })
      setDeletingId(null)
    },
    onError: () => {
      toast.error(t('documents.deleteFailed'))
      setDeletingId(null)
    },
  })

  const handleFile = (file: File) => {
    if (file.size > MAX_MB * 1_048_576) {
      toast.error(t('documents.fileTooLarge', { max: MAX_MB }))
      return
    }
    setUploadingFile({ name: file.name, size: file.size })
    uploadMut.mutate({ file, type: docType })
  }

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
    e.target.value = ''
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  const handleDelete = (id: string) => {
    setDeletingId(id)
    setConfirmDeleteId(null)
    deleteMut.mutate(id)
  }

  const dateFmt = (iso: string) =>
    new Date(iso).toLocaleDateString(i18n.language === 'fr' ? 'fr-FR' : 'en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
    })

  const cvCount = documents?.filter((d) => d.document_type === 'cv').length ?? 0
  const clCount = documents?.filter((d) => d.document_type === 'cover_letter').length ?? 0

  return (
    <PageGrid>
      <PageHero
        eyebrow="Document intelligence"
        title={t('documents.title')}
        subtitle={t('documents.subtitle')}
        icon={FolderOpen}
        accent="#60a5fa"
        metrics={[
          { label: 'Total files', value: documents?.length ?? 0 },
          { label: 'CV source', value: cvCount },
          { label: 'Letters', value: clCount },
          { label: 'Max size', value: `${MAX_MB}MB` },
        ]}
        actions={(documents?.length ?? 0) > 0 && (
          <Link to="/analyse">
            <Button size="sm" variant="outline">
              <Zap className="h-3.5 w-3.5" /> {t('documents.analyzeNow')}
            </Button>
          </Link>
        )}
      />

      {/* Counts */}
      {!isLoading && (documents?.length ?? 0) > 0 && (
        <div className="flex gap-3">
          <div className="surface-panel flex items-center gap-2 rounded-xl px-4 py-2 text-xs text-white/50">
            <FileText className="h-3.5 w-3.5 text-brand-400" />
            {cvCount} {t('documents.cvResume')}
          </div>
          <div className="surface-panel flex items-center gap-2 rounded-xl px-4 py-2 text-xs text-white/50">
            <FileText className="h-3.5 w-3.5 text-sky-400" />
            {clCount} {t('common.coverLetter')}
          </div>
        </div>
      )}

      {/* Upload card */}
      <div className="surface-panel rounded-2xl p-6 space-y-5">
        {/* Type toggle */}
        <div className="flex gap-2">
          {(['cv', 'cover_letter'] as DocumentType[]).map((tp) => (
            <button
              key={tp}
              onClick={() => setDocType(tp)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-150 ${
                docType === tp
                  ? 'bg-gradient-brand text-white shadow-lg shadow-brand-900/30'
                  : 'bg-surface-2 text-white/50 border border-edge hover:text-white hover:border-brand-500/30'
              }`}
            >
              {tp === 'cv' ? t('documents.cvResume') : t('common.coverLetter')}
            </button>
          ))}
        </div>

        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => !uploadMut.isPending && fileRef.current?.click()}
          className={`
            relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer
            transition-all duration-200
            ${dragOver
              ? 'border-brand-500 bg-brand-500/5 scale-[1.01]'
              : 'border-white/[0.1] hover:border-brand-500/40 hover:bg-white/[0.04]'
            }
          `}
        >
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPTED}
            className="hidden"
            onChange={onFileChange}
          />
          {uploadMut.isPending ? (
            <motion.div
              key="uploading"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.15 }}
            >
              <Loader2 className="h-10 w-10 text-brand-500 animate-spin mx-auto mb-3" />
              <p className="text-white/80 font-medium text-sm truncate max-w-xs mx-auto">
                {uploadingFile?.name ?? t('documents.uploading')}
              </p>
              {uploadingFile && (
                <p className="text-xs text-white/30 mt-1">
                  {formatSize(uploadingFile.size)} · {t('documents.uploading')}
                </p>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="idle"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.15 }}
            >
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-colors ${dragOver ? 'bg-brand-500/20' : 'bg-brand-500/10'}`}>
                <Upload className={`h-6 w-6 transition-colors ${dragOver ? 'text-brand-300' : 'text-brand-400'}`} />
              </div>
              <p className="text-white font-medium mb-1">
                {t('documents.dropHere')} <span className="text-brand-400">{t('documents.browse')}</span>
              </p>
              <p className="text-xs text-white/30 mt-1">{t('documents.fileLimits')}</p>
            </motion.div>
          )}
        </div>
      </div>

      {/* Document list */}
      <div>
        <h2 className="text-xs font-semibold text-white/50 uppercase tracking-widest mb-4">{t('documents.yourDocuments')}</h2>

        <div className="surface-panel rounded-2xl overflow-hidden">
          {isLoading ? (
            <div className="divide-y divide-edge">
              {Array.from({ length: 3 }).map((_, i) => <SkeletonRow key={i} />)}
            </div>
          ) : !documents?.length ? (
            <EmptyState
              icon={FolderOpen}
              title={t('documents.noDocumentsYet')}
              description={t('documents.noDocumentsSub')}
              action={{ label: t('documents.browse'), onClick: () => fileRef.current?.click() }}
            />
          ) : (
            <div className="divide-y divide-edge">
              <AnimatePresence initial={false}>
                {documents.map((doc) => (
                  <motion.div
                    key={doc.id}
                    layout
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="flex items-center gap-4 px-5 py-4 hover:bg-surface-2 transition-colors group"
                  >
                    <div className={`flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center ${
                      doc.document_type === 'cv' ? 'bg-brand-500/10' : 'bg-sky-500/10'
                    }`}>
                      <FileText className={`h-4 w-4 ${doc.document_type === 'cv' ? 'text-brand-400' : 'text-sky-400'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{doc.filename}</p>
                      <p className="text-xs text-white/30 mt-0.5">
                        {formatSize(doc.file_size)} · {dateFmt(doc.created_at)}
                      </p>
                    </div>
                    <Badge variant={doc.document_type === 'cv' ? 'purple' : 'blue'}>
                      {doc.document_type === 'cv' ? t('common.cv') : t('common.coverLetter')}
                    </Badge>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {confirmDeleteId === doc.id ? (
                        <>
                          <button
                            onClick={() => handleDelete(doc.id)}
                            disabled={deletingId === doc.id}
                            className="px-2.5 py-1 rounded-lg text-xs font-medium text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition-all disabled:opacity-50"
                          >
                            {deletingId === doc.id ? <Loader2 className="h-3 w-3 animate-spin" /> : t('common.delete')}
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="p-1.5 rounded-lg text-white/30 hover:text-white hover:bg-surface-3 transition-all"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <Link to="/analyse">
                            <button className="p-1.5 rounded-lg text-white/30 hover:text-brand-400 hover:bg-brand-500/5 transition-all" title={t('documents.analyzeNow')}>
                              <Zap className="h-3.5 w-3.5" />
                            </button>
                          </Link>
                          <button
                            onClick={() => setConfirmDeleteId(doc.id)}
                            className="p-1.5 rounded-lg text-white/30 hover:text-red-400 hover:bg-red-500/5 transition-all"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </PageGrid>
  )
}
