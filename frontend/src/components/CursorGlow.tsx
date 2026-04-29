import { useEffect } from 'react'

export function CursorGlow() {
  useEffect(() => {
    let raf: number
    const fn = (e: MouseEvent) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        document.documentElement.style.setProperty('--cx', `${e.clientX}px`)
        document.documentElement.style.setProperty('--cy', `${e.clientY}px`)
      })
    }
    window.addEventListener('mousemove', fn, { passive: true })
    return () => { window.removeEventListener('mousemove', fn); cancelAnimationFrame(raf) }
  }, [])

  return (
    <div
      aria-hidden
      className="fixed inset-0 pointer-events-none select-none"
      style={{
        zIndex: 2,
        background: 'radial-gradient(700px circle at var(--cx, -400px) var(--cy, -400px), rgba(124,58,237,0.055), transparent 55%)',
      }}
    />
  )
}
