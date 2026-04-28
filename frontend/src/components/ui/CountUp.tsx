import { useEffect, useRef, useState } from 'react'

interface Props {
  to: number
  duration?: number
  suffix?: string
  prefix?: string
  className?: string
}

export function CountUp({ to, duration = 1000, suffix, prefix, className }: Props) {
  const [display, setDisplay] = useState(0)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(Math.round(eased * to))
      if (t < 1) rafRef.current = requestAnimationFrame(tick)
      else setDisplay(to)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => { if (rafRef.current != null) cancelAnimationFrame(rafRef.current) }
  }, [to, duration])

  return (
    <span className={className}>
      {prefix}{display}{suffix}
    </span>
  )
}
