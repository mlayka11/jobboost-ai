import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { documentsApi } from '../api/documents'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import type { DocumentType } from '../types'
import { FileText, Loader2, Trash2, Upload, FolderOpen } from 'lucide-react'
import toast from 'react-hot-toast'

const ACCEPTED = '.pdf,.docx'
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

  const { data: documents, isLoading } = useQuery({
    queryKey: ['documents'],
    queryFn: documentsApi.list,
  })

  const uploadMut = useMutation({
    mutationFn: ({ file, type }: { file: File; type: DocumentType }) =>
      documentsApi.upload(file, type),
    onSuccess: () => {
      toast.success('Document uploaded')
      qc.invalidateQueries({ queryKey: ['documents'] })
    },
    onError: (err: { response?: { data?: { detail?: string } } }) => {
      toast.error(err.response?.data?.detail ?? 'Upload failed')
    },
  })

  const deleteMut = useMutation({
    mutationFn: documentsApi.delete,
    onSuccess: () => {
      toast.success('Document deleted')
      qc.invalidateQueries({ queryKey: ['documents'] })
    },
  })

  const handleFile = (file: File) => {
    if (file.size > MAX_MB * 1_048_576) {
      toast.error(`File too large (max ${MAX_MB} MB)`)
      return
    }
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

  return (
    <div className="animate-fade-in space-y-8 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Documents</h1>
        <p className="text-white/40 text-sm mt-1">Upload your CV and cover letters (PDF or DOCX, max 5 MB).</p>
      </div>

      {/* Upload card */}
      <div className="rounded-2xl bg-surface-1 border border-edge p-6 space-y-5">
        {/* Type toggle */}
        <div className="flex gap-2">
          {(['cv', 'cover_letter'] as DocumentType[]).map((t) => (
            <button
              key={t}
              onClick={() => setDocType(t)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-150 ${
                docType === t
                  ? 'bg-gradient-brand text-white shadow-lg shadow-brand-900/30'
                  : 'bg-surface-2 text-white/50 border border-edge hover:text-white hover:border-brand-500/30'
              }`}
            >
              {t === 'cv' ? 'CV / Resume' : 'Cover Letter'}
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
              ? 'border-brand-500 bg-brand-500/5'
              : 'border-edge hover:border-brand-500/40 hover:bg-surface-2'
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
            <>
              <Loader2 className="h-10 w-10 text-brand-500 animate-spin mx-auto mb-3" />
              <p className="text-white/60 font-medium">Uploading…</p>
            </>
          ) : (
            <>
              <div className="w-14 h-14 rounded-2xl bg-brand-500/10 flex items-center justify-center mx-auto mb-4">
                <Upload className="h-6 w-6 text-brand-400" />
              </div>
              <p className="text-white font-medium mb-1">
                Drop your file here, or <span className="text-brand-400">browse</span>
              </p>
              <p className="text-xs text-white/30">PDF or DOCX · max 5 MB</p>
            </>
          )}
        </div>
      </div>

      {/* Document list */}
      <div>
        <h2 className="text-sm font-semibold text-white/50 uppercase tracking-widest mb-4">Your Documents</h2>

        <div className="rounded-2xl bg-surface-1 border border-edge overflow-hidden">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
            </div>
          ) : !documents?.length ? (
            <div className="py-16 text-center">
              <FolderOpen className="h-10 w-10 text-white/10 mx-auto mb-3" />
              <p className="text-white/40 text-sm">No documents yet.</p>
              <p className="text-white/25 text-xs mt-1">Upload your first document above.</p>
            </div>
          ) : (
            <div className="divide-y divide-edge">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-4 px-5 py-4 hover:bg-surface-2 transition-colors"
                >
                  <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-surface-3 flex items-center justify-center">
                    <FileText className="h-4 w-4 text-white/40" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{doc.filename}</p>
                    <p className="text-xs text-white/30 mt-0.5">
                      {formatSize(doc.file_size)} · {new Date(doc.created_at).toLocaleDateString('en-GB', {
                        day: '2-digit', month: 'short', year: 'numeric',
                      })}
                    </p>
                  </div>
                  <Badge variant={doc.document_type === 'cv' ? 'purple' : 'blue'}>
                    {doc.document_type === 'cv' ? 'CV' : 'Cover Letter'}
                  </Badge>
                  <button
                    onClick={() => {
                      if (confirm('Delete this document?')) deleteMut.mutate(doc.id)
                    }}
                    disabled={deleteMut.isPending}
                    className="flex-shrink-0 p-2 rounded-lg text-white/30 hover:text-red-400 hover:bg-red-500/5 transition-all disabled:opacity-40"
                  >
                    {deleteMut.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
