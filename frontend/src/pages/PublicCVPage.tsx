import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { cvBuilderApi } from '../api/cvBuilder'
import { ExperienceBackground } from '../components/ExperienceBackground'
import type { CVBuilderData } from '../types'
import { Mail, Phone, MapPin, Globe, Github, Linkedin } from 'lucide-react'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-6">
      <h2 className="text-xs font-bold uppercase tracking-widest text-violet-400 mb-3 pb-1 border-b border-white/[0.08]">{title}</h2>
      {children}
    </section>
  )
}

export function PublicCVPage() {
  const { token } = useParams<{ token: string }>()

  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-cv', token],
    queryFn: () => cvBuilderApi.getPublicCV(token!),
    enabled: !!token,
  })

  if (isLoading) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-surface-0">
        <ExperienceBackground />
        <p className="relative z-10 text-white/40 text-sm">Loading CV...</p>
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-surface-0 p-4">
        <ExperienceBackground />
        <div className="surface-panel relative z-10 rounded-2xl p-8 text-center">
          <p className="text-white/60 text-lg font-semibold mb-2">CV not found</p>
          <p className="text-white/30 text-sm">This link may have expired or the owner disabled sharing.</p>
        </div>
      </div>
    )
  }

  const cv: CVBuilderData = data.data

  return (
    <div className="relative min-h-screen overflow-hidden bg-surface-0 py-10 px-4">
      <ExperienceBackground />
      <div className="relative z-10 max-w-3xl mx-auto">
        {/* Header */}
        <div className="surface-panel rounded-2xl p-8 mb-6">
          <h1 className="text-3xl font-bold text-white">{cv.full_name}</h1>
          <div className="flex flex-wrap gap-4 mt-3 text-sm text-white/50">
            {cv.email && (
              <a href={`mailto:${cv.email}`} className="flex items-center gap-1.5 hover:text-white/80 transition-colors">
                <Mail className="h-3.5 w-3.5" />{cv.email}
              </a>
            )}
            {cv.phone && <span className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" />{cv.phone}</span>}
            {cv.location && <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{cv.location}</span>}
            {cv.linkedin && (
              <a href={cv.linkedin} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-white/80 transition-colors">
                <Linkedin className="h-3.5 w-3.5" />LinkedIn
              </a>
            )}
            {cv.github && (
              <a href={cv.github} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-white/80 transition-colors">
                <Github className="h-3.5 w-3.5" />GitHub
              </a>
            )}
            {cv.website && (
              <a href={cv.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-white/80 transition-colors">
                <Globe className="h-3.5 w-3.5" />Website
              </a>
            )}
          </div>
          {cv.summary && <p className="mt-4 text-sm text-white/60 leading-relaxed">{cv.summary}</p>}
        </div>

        <div className="surface-panel rounded-2xl p-8 space-y-0">
          {cv.experience.length > 0 && (
            <Section title="Experience">
              <div className="space-y-5">
                {cv.experience.map((exp, i) => (
                  <div key={i}>
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-semibold text-white">{exp.position}</p>
                        <p className="text-sm text-violet-400">{exp.company}{exp.location ? ` · ${exp.location}` : ''}</p>
                      </div>
                      <span className="text-xs text-white/30 whitespace-nowrap ml-4">
                        {exp.start_date} - {exp.end_date ?? 'Present'}
                      </span>
                    </div>
                    {exp.bullets.length > 0 ? (
                      <ul className="mt-2 space-y-1">
                        {exp.bullets.map((b, j) => (
                          <li key={j} className="flex gap-2 text-sm text-white/60">
                            <span className="text-violet-400 flex-shrink-0 mt-0.5">•</span>{b}
                          </li>
                        ))}
                      </ul>
                    ) : exp.description ? (
                      <p className="mt-1 text-sm text-white/60">{exp.description}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </Section>
          )}

          {cv.education.length > 0 && (
            <Section title="Education">
              <div className="space-y-4">
                {cv.education.map((edu, i) => (
                  <div key={i} className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-white">{edu.degree}{edu.field ? ` in ${edu.field}` : ''}</p>
                      <p className="text-sm text-violet-400">{edu.institution}</p>
                    </div>
                    <span className="text-xs text-white/30 whitespace-nowrap ml-4">
                      {edu.start_date} - {edu.end_date ?? 'Present'}
                    </span>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {cv.skills.length > 0 && (
            <Section title="Skills">
              <div className="flex flex-wrap gap-2">
                {cv.skills.map((s) => (
                  <span key={s} className="px-2.5 py-1 rounded-lg border border-white/[0.08] bg-white/[0.04] text-xs text-white/70">{s}</span>
                ))}
              </div>
            </Section>
          )}

          {cv.projects.length > 0 && (
            <Section title="Projects">
              <div className="space-y-3">
                {cv.projects.map((p, i) => (
                  <div key={i}>
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-white text-sm">{p.name}</p>
                      {p.url && (
                        <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-xs text-violet-400 hover:underline">↗</a>
                      )}
                    </div>
                    <p className="text-xs text-white/50 mt-0.5">{p.description}</p>
                    {p.technologies.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {p.technologies.map((t) => (
                          <span key={t} className="px-1.5 py-0.5 rounded bg-white/[0.04] text-[10px] text-white/40">{t}</span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Section>
          )}
        </div>

        <p className="text-center text-xs text-white/20 mt-8">
          Shared via <span className="text-violet-400">JobBoost AI</span>
        </p>
      </div>
    </div>
  )
}
