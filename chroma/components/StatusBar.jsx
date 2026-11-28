'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useMoodboard } from './MoodboardProvider'

const q = (n) => String(n).padStart(2, '0')

// A thin readout along the bottom edge, like a status line on old hardware.
export default function StatusBar() {
  const { drop, progress } = useMoodboard()
  const path = usePathname() || '/'
  const [t, setT] = useState('')

  useEffect(() => {
    const tick = () => {
      const d = new Date()
      setT(q(d.getUTCHours()) + ':' + q(d.getUTCMinutes()) + ':' + q(d.getUTCSeconds()) + ' utc')
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  const goal = (progress && progress.goal) || (drop && drop.goal) || 20
  const claimed = (progress && progress.claimed) || 0
  return (
    <div className="sbar" aria-hidden="true">
      <span>chroma/os</span>
      <span>drop {q(drop ? drop.number : 0)}{drop && drop.theme ? ' ' + drop.theme : ''}</span>
      <span className="sb-m">
        claimed {q(claimed)}/{q(goal)}
      </span>
      <span className="sb-m">{path === '/' ? '/home' : path}</span>
      <span className="sb-r">{t}</span>
    </div>
  )
}
