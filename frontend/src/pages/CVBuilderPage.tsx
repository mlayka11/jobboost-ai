import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cvBuilderApi } from '../api/cvBuilder'
import { Button } from '../components/ui/Button'
import { OutputLanguageSelect } from '../components/ui/OutputLanguageSelect'
import type { CVBuilderData, CVExperience, CVEducation, CVProject, CVCertification, CVLanguageItem, SavedCV } from '../types'
import { Plus, Trash2, Sparkles, Download, ChevronLeft, ChevronRight, User, Briefcase, GraduationCap, FolderGit2, Check, Save, FolderOpen, X } from 'lucide-react'
import { clsx } from 'clsx'

// ── Step helpers ───────────────────────────────────────────────────────────────

const STEPS = [
  { id: 'personal',     labelKey: 'cvBuilder.stepPersonal',  icon: User },
  { id: 'experience',   labelKey: 'cvBuilder.stepExperience', icon: Briefcase },
  { id: 'education',    labelKey: 'cvBuilder.stepEducation',  icon: GraduationCap },
  { id: 'extras',       labelKey: 'cvBuilder.stepExtras',     icon: FolderGit2 },
  { id: 'export',       labelKey: 'cvBuilder.stepExport',     icon: Sparkles },
]

// ── Shared field components ────────────────────────────────────────────────────

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-white/50 mb-1.5">{label}</label>
      {children}
    </div>
  )
}

function TextInput({ value, onChange, placeholder, type = 'text' }: {
  value: string; onChange: (v: string) => void; placeholder?: string; type?: string
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-xl bg-surface-2 border border-edge px-4 py-2.5 text-sm text-white
                 placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all"
    />
  )
}

function TextArea({ value, onChange, placeholder, rows = 3 }: {
  value: string; onChange: (v: string) => void; placeholder?: string; rows?: number
}) {
  return (
    <textarea
      rows={rows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-xl bg-surface-2 border border-edge px-4 py-3 text-sm text-white
                 placeholder-white/20 resize-none focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all"
    />
  )
}

// ── Step 1: Personal info ─────────────────────────────────────────────────────

function PersonalStep({ data, onChange }: { data: CVBuilderData; onChange: (d: CVBuilderData) => void }) {
  const { t } = useTranslation()
  const set = (key: keyof CVBuilderData) => (v: string) => onChange({ ...data, [key]: v })

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label={t('cvBuilder.fullName') + ' *'}>
          <TextInput value={data.full_name} onChange={set('full_name')} placeholder="Jane Doe" />
        </Field>
        <Field label={t('cvBuilder.email') + ' *'}>
          <TextInput value={data.email} onChange={set('email')} placeholder="jane@example.com" type="email" />
        </Field>
        <Field label={t('cvBuilder.phone')}>
          <TextInput value={data.phone ?? ''} onChange={set('phone')} placeholder="+1 555 000 0000" />
        </Field>
        <Field label={t('cvBuilder.location')}>
          <TextInput value={data.location ?? ''} onChange={set('location')} placeholder="Paris, France" />
        </Field>
        <Field label="LinkedIn">
          <TextInput value={data.linkedin ?? ''} onChange={set('linkedin')} placeholder="linkedin.com/in/jane" />
        </Field>
        <Field label="GitHub">
          <TextInput value={data.github ?? ''} onChange={set('github')} placeholder="github.com/jane" />
        </Field>
        <Field label={t('cvBuilder.website')}>
          <TextInput value={data.website ?? ''} onChange={set('website')} placeholder="janedev.com" />
        </Field>
      </div>

      <Field label={t('cvBuilder.summary')}>
        <TextArea
          value={data.summary ?? ''}
          onChange={set('summary')}
          placeholder={t('cvBuilder.summaryPlaceholder')}
          rows={4}
        />
      </Field>
    </div>
  )
}

// ── Step 2: Experience ────────────────────────────────────────────────────────

function ExperienceStep({ data, onChange }: { data: CVBuilderData; onChange: (d: CVBuilderData) => void }) {
  const { t } = useTranslation()

  const addExp = () => {
    const blank: CVExperience = { company: '', position: '', start_date: '', end_date: '', location: '', description: '', bullets: [] }
    onChange({ ...data, experience: [...data.experience, blank] })
  }

  const removeExp = (i: number) => {
    onChange({ ...data, experience: data.experience.filter((_, idx) => idx !== i) })
  }

  const updateExp = (i: number, field: keyof CVExperience, val: string) => {
    const updated = data.experience.map((e, idx) => idx === i ? { ...e, [field]: val } : e)
    onChange({ ...data, experience: updated })
  }

  return (
    <div className="space-y-4">
      {data.experience.length === 0 && (
        <p className="text-sm text-white/30 text-center py-6">{t('cvBuilder.noExperience')}</p>
      )}

      {data.experience.map((exp, i) => (
        <div key={i} className="rounded-2xl bg-surface-2 border border-edge p-5 space-y-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-brand-400 uppercase tracking-wider">
              {t('cvBuilder.experience')} #{i + 1}
            </span>
            <button onClick={() => removeExp(i)} className="p-1.5 rounded-lg text-white/20 hover:text-red-400 hover:bg-red-500/10 transition-colors">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={t('cvBuilder.position') + ' *'}>
              <TextInput value={exp.position} onChange={(v) => updateExp(i, 'position', v)} placeholder="Software Engineer" />
            </Field>
            <Field label={t('cvBuilder.company') + ' *'}>
              <TextInput value={exp.company} onChange={(v) => updateExp(i, 'company', v)} placeholder="Acme Corp" />
            </Field>
            <Field label={t('cvBuilder.startDate')}>
              <TextInput value={exp.start_date} onChange={(v) => updateExp(i, 'start_date', v)} placeholder="Jan 2022" />
            </Field>
            <Field label={t('cvBuilder.endDate')}>
              <TextInput value={exp.end_date ?? ''} onChange={(v) => updateExp(i, 'end_date', v)} placeholder={t('cvBuilder.present')} />
            </Field>
            <Field label={t('cvBuilder.location')}>
              <TextInput value={exp.location ?? ''} onChange={(v) => updateExp(i, 'location', v)} placeholder="Paris, France" />
            </Field>
          </div>
          <Field label={t('cvBuilder.description')}>
            <TextArea
              value={exp.description}
              onChange={(v) => updateExp(i, 'description', v)}
              placeholder={t('cvBuilder.descriptionPlaceholder')}
              rows={3}
            />
          </Field>
        </div>
      ))}

      <button
        onClick={addExp}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-dashed border-edge text-sm text-white/40 hover:text-brand-400 hover:border-brand-500/30 transition-all"
      >
        <Plus className="h-4 w-4" />
        {t('cvBuilder.addExperience')}
      </button>
    </div>
  )
}

// ── Step 3: Education ─────────────────────────────────────────────────────────

function EducationStep({ data, onChange }: { data: CVBuilderData; onChange: (d: CVBuilderData) => void }) {
  const { t } = useTranslation()

  const addEdu = () => {
    const blank: CVEducation = { institution: '', degree: '', field: '', start_date: '', end_date: '', gpa: '', location: '' }
    onChange({ ...data, education: [...data.education, blank] })
  }

  const removeEdu = (i: number) => onChange({ ...data, education: data.education.filter((_, idx) => idx !== i) })
  const updateEdu = (i: number, field: keyof CVEducation, val: string) => {
    onChange({ ...data, education: data.education.map((e, idx) => idx === i ? { ...e, [field]: val } : e) })
  }

  // Skills
  const [skillInput, setSkillInput] = useState('')
  const addSkill = () => {
    const s = skillInput.trim()
    if (s && !data.skills.includes(s)) {
      onChange({ ...data, skills: [...data.skills, s] })
    }
    setSkillInput('')
  }
  const removeSkill = (s: string) => onChange({ ...data, skills: data.skills.filter((x) => x !== s) })

  // Languages
  const addLang = () => onChange({ ...data, languages: [...data.languages, { language: '', level: '' }] })
  const removeLang = (i: number) => onChange({ ...data, languages: data.languages.filter((_, idx) => idx !== i) })
  const updateLang = (i: number, field: keyof CVLanguageItem, val: string) => {
    onChange({ ...data, languages: data.languages.map((l, idx) => idx === i ? { ...l, [field]: val } : l) })
  }

  return (
    <div className="space-y-6">
      {/* Education */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-white/70">{t('cvBuilder.education')}</h3>
        {data.education.length === 0 && (
          <p className="text-sm text-white/30 text-center py-4">{t('cvBuilder.noEducation')}</p>
        )}
        {data.education.map((edu, i) => (
          <div key={i} className="rounded-2xl bg-surface-2 border border-edge p-5 space-y-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-sky-400 uppercase tracking-wider">{t('cvBuilder.education')} #{i + 1}</span>
              <button onClick={() => removeEdu(i)} className="p-1.5 rounded-lg text-white/20 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label={t('cvBuilder.degree') + ' *'}>
                <TextInput value={edu.degree} onChange={(v) => updateEdu(i, 'degree', v)} placeholder="Bachelor of Science" />
              </Field>
              <Field label={t('cvBuilder.field')}>
                <TextInput value={edu.field ?? ''} onChange={(v) => updateEdu(i, 'field', v)} placeholder="Computer Science" />
              </Field>
              <Field label={t('cvBuilder.institution') + ' *'}>
                <TextInput value={edu.institution} onChange={(v) => updateEdu(i, 'institution', v)} placeholder="MIT" />
              </Field>
              <Field label={t('cvBuilder.location')}>
                <TextInput value={edu.location ?? ''} onChange={(v) => updateEdu(i, 'location', v)} placeholder="Cambridge, MA" />
              </Field>
              <Field label={t('cvBuilder.startDate')}>
                <TextInput value={edu.start_date} onChange={(v) => updateEdu(i, 'start_date', v)} placeholder="Sep 2018" />
              </Field>
              <Field label={t('cvBuilder.endDate')}>
                <TextInput value={edu.end_date ?? ''} onChange={(v) => updateEdu(i, 'end_date', v)} placeholder="Jun 2022" />
              </Field>
              <Field label="GPA">
                <TextInput value={edu.gpa ?? ''} onChange={(v) => updateEdu(i, 'gpa', v)} placeholder="3.8 / 4.0" />
              </Field>
            </div>
          </div>
        ))}
        <button onClick={addEdu} className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-dashed border-edge text-sm text-white/40 hover:text-sky-400 hover:border-sky-500/30 transition-all">
          <Plus className="h-4 w-4" />
          {t('cvBuilder.addEducation')}
        </button>
      </div>

      {/* Skills */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-white/70">{t('cvBuilder.skills')}</h3>
        <div className="flex gap-2">
          <input
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill() } }}
            placeholder={t('cvBuilder.skillsPlaceholder')}
            className="flex-1 rounded-xl bg-surface-2 border border-edge px-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all"
          />
          <Button variant="outline" size="sm" onClick={addSkill}><Plus className="h-4 w-4" /></Button>
        </div>
        {data.skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {data.skills.map((s) => (
              <span key={s} className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-brand-500/10 border border-brand-500/20 text-xs text-brand-300">
                {s}
                <button onClick={() => removeSkill(s)} className="text-brand-400/50 hover:text-red-400 transition-colors"><Trash2 className="h-3 w-3" /></button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Languages */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-white/70">{t('cvBuilder.languages')}</h3>
        {data.languages.map((lang, i) => (
          <div key={i} className="flex gap-3 items-center">
            <TextInput value={lang.language} onChange={(v) => updateLang(i, 'language', v)} placeholder="English" />
            <TextInput value={lang.level} onChange={(v) => updateLang(i, 'level', v)} placeholder="Native" />
            <button onClick={() => removeLang(i)} className="p-2 text-white/20 hover:text-red-400 transition-colors flex-shrink-0">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button onClick={addLang} className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-dashed border-edge text-sm text-white/40 hover:text-emerald-400 hover:border-emerald-500/30 transition-all">
          <Plus className="h-4 w-4" />
          {t('cvBuilder.addLanguage')}
        </button>
      </div>
    </div>
  )
}

// ── Step 4: Projects & Certifications ─────────────────────────────────────────

function ExtrasStep({ data, onChange }: { data: CVBuilderData; onChange: (d: CVBuilderData) => void }) {
  const { t } = useTranslation()

  const addProj = () => {
    const blank: CVProject = { name: '', description: '', technologies: [], url: '' }
    onChange({ ...data, projects: [...data.projects, blank] })
  }
  const removeProj = (i: number) => onChange({ ...data, projects: data.projects.filter((_, idx) => idx !== i) })
  const updateProj = (i: number, field: keyof CVProject, val: string) => {
    onChange({ ...data, projects: data.projects.map((p, idx) => idx === i ? { ...p, [field]: val } : p) })
  }
  const updateProjTech = (i: number, val: string) => {
    const techs = val.split(',').map((s) => s.trim()).filter(Boolean)
    onChange({ ...data, projects: data.projects.map((p, idx) => idx === i ? { ...p, technologies: techs } : p) })
  }

  const addCert = () => {
    const blank: CVCertification = { name: '', issuer: '', date: '' }
    onChange({ ...data, certifications: [...data.certifications, blank] })
  }
  const removeCert = (i: number) => onChange({ ...data, certifications: data.certifications.filter((_, idx) => idx !== i) })
  const updateCert = (i: number, field: keyof CVCertification, val: string) => {
    onChange({ ...data, certifications: data.certifications.map((c, idx) => idx === i ? { ...c, [field]: val } : c) })
  }

  return (
    <div className="space-y-6">
      {/* Projects */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-white/70">{t('cvBuilder.projects')}</h3>
        {data.projects.map((proj, i) => (
          <div key={i} className="rounded-2xl bg-surface-2 border border-edge p-5 space-y-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">{t('cvBuilder.project')} #{i + 1}</span>
              <button onClick={() => removeProj(i)} className="p-1.5 rounded-lg text-white/20 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label={t('cvBuilder.projectName') + ' *'}>
                <TextInput value={proj.name} onChange={(v) => updateProj(i, 'name', v)} placeholder="My Awesome Project" />
              </Field>
              <Field label={t('cvBuilder.projectUrl')}>
                <TextInput value={proj.url ?? ''} onChange={(v) => updateProj(i, 'url', v)} placeholder="github.com/jane/project" />
              </Field>
            </div>
            <Field label={t('cvBuilder.technologies')}>
              <TextInput
                value={proj.technologies.join(', ')}
                onChange={(v) => updateProjTech(i, v)}
                placeholder="React, TypeScript, PostgreSQL"
              />
            </Field>
            <Field label={t('cvBuilder.description')}>
              <TextArea value={proj.description} onChange={(v) => updateProj(i, 'description', v)} placeholder={t('cvBuilder.projectDescPlaceholder')} rows={2} />
            </Field>
          </div>
        ))}
        <button onClick={addProj} className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-dashed border-edge text-sm text-white/40 hover:text-amber-400 hover:border-amber-500/30 transition-all">
          <Plus className="h-4 w-4" />
          {t('cvBuilder.addProject')}
        </button>
      </div>

      {/* Certifications */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-white/70">{t('cvBuilder.certifications')}</h3>
        {data.certifications.map((cert, i) => (
          <div key={i} className="flex gap-3 items-start">
            <div className="flex-1 grid grid-cols-3 gap-2">
              <TextInput value={cert.name} onChange={(v) => updateCert(i, 'name', v)} placeholder={t('cvBuilder.certName')} />
              <TextInput value={cert.issuer} onChange={(v) => updateCert(i, 'issuer', v)} placeholder={t('cvBuilder.certIssuer')} />
              <TextInput value={cert.date ?? ''} onChange={(v) => updateCert(i, 'date', v)} placeholder="2023" />
            </div>
            <button onClick={() => removeCert(i)} className="p-2 text-white/20 hover:text-red-400 transition-colors flex-shrink-0 mt-1">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button onClick={addCert} className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-dashed border-edge text-sm text-white/40 hover:text-purple-400 hover:border-purple-500/30 transition-all">
          <Plus className="h-4 w-4" />
          {t('cvBuilder.addCertification')}
        </button>
      </div>
    </div>
  )
}

// ── Step 5: Export ─────────────────────────────────────────────────────────────

function ExportStep({ data, onOptimized }: { data: CVBuilderData; onOptimized: (d: CVBuilderData) => void }) {
  const { t } = useTranslation()
  const [targetJob, setTargetJob] = useState('')
  const [outputLanguage, setOutputLanguage] = useState('en')
  const [template, setTemplate] = useState<'modern' | 'classic' | 'minimal'>('modern')
  const [format, setFormat] = useState<'pdf' | 'docx'>('pdf')
  const [optimized, setOptimized] = useState<CVBuilderData | null>(null)

  const optimizeMut = useMutation({
    mutationFn: () => cvBuilderApi.optimize(data, targetJob || undefined, outputLanguage),
    onSuccess: (result) => {
      setOptimized(result)
      onOptimized(result)
      toast.success(t('cvBuilder.optimizeSuccess'))
    },
    onError: () => toast.error(t('cvBuilder.optimizeFailed')),
  })

  const exportMut = useMutation({
    mutationFn: () => cvBuilderApi.exportCV(optimized ?? data, template, format),
    onSuccess: () => toast.success(t('cvBuilder.downloadSuccess')),
    onError: () => toast.error(t('cvBuilder.downloadFailed')),
  })

  const TEMPLATES = [
    { id: 'modern',  label: t('cvBuilder.templateModern'),  color: 'text-brand-400',  accent: '#7c3aed' },
    { id: 'classic', label: t('cvBuilder.templateClassic'), color: 'text-white/70',   accent: '#555' },
    { id: 'minimal', label: t('cvBuilder.templateMinimal'), color: 'text-slate-400',  accent: '#888' },
  ] as const

  return (
    <div className="space-y-6">
      {/* AI Optimize */}
      <div className="rounded-2xl bg-surface-2 border border-edge p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-brand-500/15 flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-brand-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">{t('cvBuilder.aiOptimizeTitle')}</p>
            <p className="text-xs text-white/40">{t('cvBuilder.aiOptimizeDesc')}</p>
          </div>
          {optimized && <Check className="h-5 w-5 text-emerald-400 ml-auto flex-shrink-0" />}
        </div>

        <div>
          <label className="block text-xs font-medium text-white/50 mb-1.5">{t('cvBuilder.targetJob')}</label>
          <input
            value={targetJob}
            onChange={(e) => setTargetJob(e.target.value)}
            placeholder={t('cvBuilder.targetJobPlaceholder')}
            className="w-full rounded-xl bg-surface-2 border border-edge px-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all"
          />
        </div>

        <OutputLanguageSelect value={outputLanguage} onChange={setOutputLanguage} label={t('cvBuilder.optimizeLanguage')} />

        <Button
          onClick={() => optimizeMut.mutate()}
          loading={optimizeMut.isPending}
          className="w-full"
          variant={optimized ? 'outline' : 'primary'}
        >
          {!optimizeMut.isPending && <Sparkles className="h-4 w-4" />}
          {optimizeMut.isPending ? t('cvBuilder.optimizing') : optimized ? t('cvBuilder.reOptimize') : t('cvBuilder.optimizeWithAI')}
        </Button>
      </div>

      {/* Template */}
      <div className="space-y-3">
        <p className="text-sm font-semibold text-white/70">{t('cvBuilder.chooseTemplate')}</p>
        <div className="grid grid-cols-3 gap-3">
          {TEMPLATES.map(({ id, label, color, accent }) => (
            <button
              key={id}
              onClick={() => setTemplate(id)}
              className={clsx(
                'p-4 rounded-2xl border text-left transition-all',
                template === id
                  ? 'border-brand-500/40 bg-brand-500/5 ring-1 ring-brand-500/20'
                  : 'border-edge bg-surface-2 hover:border-brand-500/20',
              )}
            >
              <div className="h-10 mb-3 rounded-lg flex items-end pb-1 px-1 gap-0.5" style={{ background: `${accent}18`, border: `1px solid ${accent}30` }}>
                {[40, 70, 55, 85].map((h, i) => (
                  <div key={i} className="flex-1 rounded-sm" style={{ height: `${h}%`, background: accent, opacity: 0.6 + i * 0.1 }} />
                ))}
              </div>
              <p className={`text-xs font-semibold ${template === id ? 'text-white' : color}`}>{label}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Format */}
      <div className="space-y-3">
        <p className="text-sm font-semibold text-white/70">{t('cvBuilder.chooseFormat')}</p>
        <div className="grid grid-cols-2 gap-3">
          {(['pdf', 'docx'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFormat(f)}
              className={clsx(
                'py-3 rounded-2xl border text-sm font-medium transition-all uppercase',
                format === f
                  ? 'border-brand-500/40 bg-brand-500/5 text-brand-300 ring-1 ring-brand-500/20'
                  : 'border-edge text-white/40 hover:text-white/70',
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <Button
        onClick={() => exportMut.mutate()}
        loading={exportMut.isPending}
        size="lg"
        className="w-full"
        variant="primary"
      >
        {!exportMut.isPending && <Download className="h-4 w-4" />}
        {exportMut.isPending ? t('cvBuilder.downloading') : t('cvBuilder.downloadCV')}
      </Button>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

const EMPTY_DATA: CVBuilderData = {
  full_name: '',
  email: '',
  phone: '',
  location: '',
  linkedin: '',
  github: '',
  website: '',
  summary: '',
  experience: [],
  education: [],
  skills: [],
  languages: [],
  projects: [],
  certifications: [],
}

export function CVBuilderPage() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [step, setStep] = useState(0)
  const [data, setData] = useState<CVBuilderData>(EMPTY_DATA)

  // Save/load state
  const [savedId, setSavedId] = useState<string | null>(null)
  const [savedName, setSavedName] = useState('')
  const [showSaveForm, setShowSaveForm] = useState(false)
  const [showPanel, setShowPanel] = useState(false)

  const canGoNext = step < STEPS.length - 1
  const canGoPrev = step > 0

  // Fetch saved CVs
  const savedQuery = useQuery({
    queryKey: ['saved-cvs'],
    queryFn: cvBuilderApi.listSaved,
  })

  // Save new CV
  const saveMut = useMutation({
    mutationFn: () => cvBuilderApi.saveCV(savedName.trim() || `${data.full_name || 'Untitled'} CV`, data),
    onSuccess: (saved) => {
      setSavedId(saved.id)
      setSavedName(saved.name)
      setShowSaveForm(false)
      toast.success(t('cvBuilder.saveSuccess'))
      qc.invalidateQueries({ queryKey: ['saved-cvs'] })
    },
    onError: () => toast.error(t('cvBuilder.saveError')),
  })

  // Update existing CV
  const updateMut = useMutation({
    mutationFn: () => cvBuilderApi.updateSaved(savedId!, undefined, data),
    onSuccess: () => {
      toast.success(t('cvBuilder.updateSuccess'))
      qc.invalidateQueries({ queryKey: ['saved-cvs'] })
    },
    onError: () => toast.error(t('cvBuilder.saveError')),
  })

  // Delete saved CV
  const deleteMut = useMutation({
    mutationFn: (id: string) => cvBuilderApi.deleteSaved(id),
    onSuccess: (_, id) => {
      if (id === savedId) { setSavedId(null); setSavedName('') }
      toast.success(t('cvBuilder.deleteSuccess'))
      qc.invalidateQueries({ queryKey: ['saved-cvs'] })
    },
    onError: () => toast.error(t('cvBuilder.deleteError')),
  })

  const handleSave = () => {
    if (savedId) {
      updateMut.mutate()
    } else {
      setSavedName(data.full_name ? `${data.full_name} CV` : '')
      setShowSaveForm(true)
      setShowPanel(false)
    }
  }

  const loadCV = (saved: SavedCV) => {
    setData(saved.data as CVBuilderData)
    setSavedId(saved.id)
    setSavedName(saved.name)
    setShowPanel(false)
    setStep(0)
    toast.success(t('cvBuilder.loadSuccess'))
  }

  const startNewCV = () => {
    setData(EMPTY_DATA)
    setSavedId(null)
    setSavedName('')
    setStep(0)
    setShowPanel(false)
  }

  const stepContent = [
    <PersonalStep data={data} onChange={setData} />,
    <ExperienceStep data={data} onChange={setData} />,
    <EducationStep data={data} onChange={setData} />,
    <ExtrasStep data={data} onChange={setData} />,
    <ExportStep data={data} onOptimized={setData} />,
  ]

  return (
    <div className="animate-fade-in max-w-2xl space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{t('cvBuilder.title')}</h1>
          <p className="text-white/40 text-sm mt-1">
            {savedId
              ? <span className="text-brand-400/70">{savedName}</span>
              : t('cvBuilder.subtitle')
            }
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 pt-1">
          <button
            onClick={() => { setShowPanel(!showPanel); setShowSaveForm(false) }}
            className={clsx(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all',
              showPanel
                ? 'bg-surface-2 border-brand-500/30 text-brand-300'
                : 'border-edge text-white/40 hover:text-white/70 hover:border-edge',
            )}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t('cvBuilder.mySavedCVs')}</span>
          </button>
          <button
            onClick={handleSave}
            disabled={saveMut.isPending || updateMut.isPending}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-brand-500/30 bg-brand-500/10 text-brand-300 hover:bg-brand-500/20 transition-all disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {saveMut.isPending || updateMut.isPending ? '…' : savedId ? t('cvBuilder.update') : t('cvBuilder.save')}
            </span>
          </button>
        </div>
      </div>

      {/* Inline save-name form */}
      <AnimatePresence>
        {showSaveForm && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="flex items-center gap-3 rounded-2xl bg-surface-1 border border-brand-500/30 p-4"
          >
            <input
              autoFocus
              value={savedName}
              onChange={(e) => setSavedName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveMut.mutate()
                if (e.key === 'Escape') setShowSaveForm(false)
              }}
              placeholder={t('cvBuilder.saveNamePlaceholder')}
              className="flex-1 rounded-xl bg-surface-2 border border-edge px-4 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all"
            />
            <Button size="sm" onClick={() => saveMut.mutate()} loading={saveMut.isPending}>
              {t('cvBuilder.save')}
            </Button>
            <button
              onClick={() => setShowSaveForm(false)}
              className="p-2 rounded-lg text-white/30 hover:text-white/60 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Saved CVs panel */}
      <AnimatePresence>
        {showPanel && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="rounded-2xl bg-surface-1 border border-edge p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-white">{t('cvBuilder.mySavedCVs')}</p>
              <button
                onClick={startNewCV}
                className="text-xs text-brand-400 hover:text-brand-300 transition-colors"
              >
                + {t('cvBuilder.newCV')}
              </button>
            </div>

            {savedQuery.isLoading ? (
              <p className="text-sm text-white/30 text-center py-4">Loading…</p>
            ) : savedQuery.data?.length === 0 ? (
              <p className="text-sm text-white/30 text-center py-4">{t('cvBuilder.noSavedCVs')}</p>
            ) : (
              <div className="space-y-2">
                {savedQuery.data?.map((saved) => (
                  <div
                    key={saved.id}
                    className={clsx(
                      'flex items-center justify-between px-4 py-3 rounded-xl border transition-all',
                      savedId === saved.id
                        ? 'border-brand-500/30 bg-brand-500/5'
                        : 'border-edge hover:border-brand-500/20',
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-white truncate">{saved.name}</p>
                      <p className="text-xs text-white/30">
                        {t('cvBuilder.lastUpdated')} {new Date(saved.updated_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex gap-1.5 flex-shrink-0 ml-3">
                      <button
                        onClick={() => loadCV(saved)}
                        className="px-3 py-1.5 rounded-lg text-xs text-brand-400 border border-brand-500/20 hover:bg-brand-500/10 transition-all"
                      >
                        {t('cvBuilder.loadCV')}
                      </button>
                      <button
                        onClick={() => deleteMut.mutate(saved.id)}
                        disabled={deleteMut.isPending}
                        className="p-1.5 rounded-lg text-white/20 hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stepper */}
      <div className="flex items-center gap-1">
        {STEPS.map(({ id, labelKey, icon: Icon }, i) => {
          const isActive = i === step
          const isDone = i < step
          return (
            <button
              key={id}
              onClick={() => setStep(i)}
              className={clsx(
                'flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all flex-1 justify-center',
                isActive ? 'bg-brand-500/10 text-brand-300 border border-brand-500/30'
                  : isDone ? 'text-white/50 hover:text-white/70'
                  : 'text-white/20 hover:text-white/40',
              )}
            >
              {isDone
                ? <Check className="h-3.5 w-3.5 text-emerald-400 flex-shrink-0" />
                : <Icon className="h-3.5 w-3.5 flex-shrink-0" />
              }
              <span className="hidden sm:inline truncate">{t(labelKey)}</span>
            </button>
          )
        })}
      </div>

      {/* Step content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
          className="rounded-2xl bg-surface-1 border border-edge p-6"
        >
          <h2 className="text-base font-semibold text-white mb-5">
            {t(STEPS[step].labelKey)}
          </h2>
          {stepContent[step]}
        </motion.div>
      </AnimatePresence>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button variant="outline" disabled={!canGoPrev} onClick={() => setStep((s) => s - 1)}>
          <ChevronLeft className="h-4 w-4" />
          {t('cvBuilder.back')}
        </Button>
        {canGoNext && (
          <Button onClick={() => setStep((s) => s + 1)}>
            {t('cvBuilder.next')}
            <ChevronRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
