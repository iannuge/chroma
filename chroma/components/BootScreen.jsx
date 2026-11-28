'use client'

import { useEffect, useState } from 'react'

const LINES = [
  'chroma/os 0.1  (c) 2026',
  'checking memory ................ ok',
  'mounting moodboard ............. ok',
  'reading drop 00 ................ ok',
  'ready.',
]

// A short old-computer start-up, once per browser session. Click or press a key to skip.
export default function BootScreen() {
  const [n, setN] = useState(-1)
  const [gone, setGone] = useState(true)

  useEffect(() => {
    let seen = false
    try {
      seen = sessionStorage.getItem('chroma-booted') === '1'
    } catch (e) {}
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (seen || still) return
    try {
      sessionStorage.setItem('chroma-booted', '1')
    } catch (e) {}
    setGone(false)
    setN(0)
    const ids = LINES.map((_, i) => setTimeout(() => setN(i + 1), 260 * (i + 1)))
    ids.push(setTimeout(() => setGone(true), 260 * LINES.length + 500))
    return () => ids.forEach(clearTimeout)
  }, [])

  if (gone) return null
  const skip = () => setGone(true)
  return (
    <div className="boot" onClick={skip} onKeyDown={skip} role="presentation">
      <pre>
        {LINES.slice(0, Math.max(0, n)).join('\n')}
        <span className="cur">█</span>
      </pre>
    </div>
  )
}
