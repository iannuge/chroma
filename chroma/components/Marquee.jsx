'use client'

import { useMoodboard } from './MoodboardProvider'

// A slow band of the current clusters' names, like a spine row.
export default function Marquee() {
  const { clusters } = useMoodboard()
  const list = clusters.filter((c) => !c.won)
  if (list.length === 0) return null
  const row = (k) => (
    <div className="mq-row" key={k} aria-hidden={k > 0 ? 'true' : undefined}>
      {list.map((c) => (
        <span key={c.id + k}>
          {c.name}
          <sup>({c.items.length})</sup>
        </span>
      ))}
    </div>
  )
  return (
    <div className="mq" aria-label="current clusters">
      <div className="mq-track">
        {row(0)}
        {row(1)}
      </div>
    </div>
  )
}
