import { useRef, type HTMLAttributes } from 'react'

interface Props extends HTMLAttributes<HTMLDivElement> {
  color?: string
  radius?: number
}

export function SpotlightCard({
  children,
  className = '',
  color = 'rgba(139,92,246,0.11)',
  radius = 320,
  onMouseMove,
  onMouseLeave,
  ...rest
}: Props) {
  const overlayRef = useRef<HTMLDivElement>(null)

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = overlayRef.current
    if (el) {
      const r = e.currentTarget.getBoundingClientRect()
      el.style.opacity = '1'
      el.style.backgroundImage = `radial-gradient(${radius}px circle at ${e.clientX - r.left}px ${e.clientY - r.top}px, ${color}, transparent 70%)`
    }
    onMouseMove?.(e)
  }

  const handleLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    if (overlayRef.current) overlayRef.current.style.opacity = '0'
    onMouseLeave?.(e)
  }

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`relative overflow-hidden ${className}`}
      {...rest}
    >
      <div
        ref={overlayRef}
        aria-hidden
        className="absolute inset-0 rounded-[inherit] pointer-events-none transition-opacity duration-500"
        style={{ opacity: 0 }}
      />
      {children}
    </div>
  )
}
