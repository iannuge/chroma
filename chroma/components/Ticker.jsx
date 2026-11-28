'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useMoodboard } from './MoodboardProvider'

const q = (n) => String(Math.max(0, n)).padStart(2, '0')

// A thin orange strip above everything: the live countdown, the claim count, and a way in.
export default function Ticker() {
  const { drop, progress } = useMoodboard()
  const [left, setLeft] = useState('')
  const target = drop && drop.next_iteration_at ? new Date(drop.next_iteration_at).getTime() : 0

  useEffect(() => {
    if (!target) return
    const tick = () => {
      let s = Math.max(0, Math.floor((target - Date.now()) / 1000))
      const d = Math.floor(s / 86400)
      s -= d * 86400
      const h = Math.floor(s / 3600)
      s -= h * 3600
      const m = Math.floor(s / 60)
      setLeft(q(d) + 'd ' + q(h) + ':' + q(m) + ':' + q(s - m * 60))
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [target])

  const goal = (progress && progress.goal) || 20
  const claimed = (progress && progress.claimed) || 0
  const seg = [
    'drop ' + q(drop ? drop.number : 0) + (drop && drop.theme ? ' · ' + drop.theme : ''),
    left ? 'clusters chosen in ' + left : 'moodboard open',
    q(claimed) + '/' + q(goal) + ' shirts claimed',
  ]
  const row = (k) => (
    <div className="tk-row" key={k} aria-hidden={k > 0 ? 'true' : undefined}>
      {seg.map((s, i) => (
        <span key={i}>
          {s}
          <i />
        </span>
      ))}
      <Link href="/preorder">claim a shirt →</Link>
      <i />
    </div>
  )
  return (
    <div className="tk" role="region" aria-label="drop status">
      <div className="tk-track">
        {row(0)}
        {row(1)}
        {row(2)}
      </div>
    </div>
  )
}
