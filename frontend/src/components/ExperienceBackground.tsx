interface ExperienceBackgroundProps {
  variant?: 'app' | 'public' | 'auth'
}

export function ExperienceBackground({ variant = 'app' }: ExperienceBackgroundProps) {
  return (
    <div aria-hidden className={`experience-bg experience-bg--${variant}`}>
      <div className="experience-bg__grid" />
      <div className="experience-bg__beams" />
      <div className="experience-bg__scan" />
      <div className="experience-bg__noise" />
    </div>
  )
}
