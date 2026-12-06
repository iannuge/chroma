'use client'

import { useEffect, useRef } from 'react'

// a trading card with a holofoil sheen: it tilts toward the pointer, the foil colours slide with it,
// and when nobody is touching it the card drifts on its own so the foil is always alive.
export default function HoloCard({ src, alt, width, height }) {
  const wrap = useRef(null)

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let live = false // pointer is on the card
    let mx = 50
    let my = 50
    let tx = 50
    let ty = 50
    let t0 = performance.now()

    const paint = () => {
      const rx = (50 - my) / 50 // -1..1
      const ry = (mx - 50) / 50
      el.style.setProperty('--mx', mx.toFixed(1) + '%')
      el.style.setProperty('--my', my.toFixed(1) + '%')
      el.style.setProperty('--rx', (rx * 14).toFixed(2) + 'deg')
      el.style.setProperty('--ry', (ry * 14).toFixed(2) + 'deg')
      el.style.setProperty('--fx', mx.toFixed(1) + '%')
      el.style.setProperty('--fy', my.toFixed(1) + '%')
    }

    const tick = (now) => {
      if (!live) {
        const s = (now - t0) / 1000
        tx = 50 + Math.sin(s * 0.7) * 26
        ty = 50 + Math.cos(s * 0.5) * 22
      }
      mx += (tx - mx) * 0.12
      my += (ty - my) * 0.12
      paint()
      raf = requestAnimationFrame(tick)
    }

    const move = (e) => {
      const r = el.getBoundingClientRect()
      tx = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100))
      ty = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100))
    }
    const enter = (e) => {
      live = true
      el.dataset.live = '1'
      move(e)
    }
    const leave = () => {
      live = false
      t0 = performance.now() - 1000
      delete el.dataset.live
    }
    // phones that report tilt without asking (android); ios just uses the finger
    const tilt = (e) => {
      if (live || e.gamma == null) return
      tx = 50 + Math.max(-30, Math.min(30, e.gamma)) * 1.6
      ty = 50 + Math.max(-30, Math.min(30, (e.beta || 0) - 40)) * 1.6
    }

    el.addEventListener('pointerenter', enter)
    el.addEventListener('pointermove', (e) => {
      live = true
      move(e)
    })
    el.addEventListener('pointerleave', leave)
    el.addEventListener('pointercancel', leave)
    window.addEventListener('deviceorientation', tilt)
    paint()
    if (!reduce) raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('pointerenter', enter)
      el.removeEventListener('pointerleave', leave)
      el.removeEventListener('pointercancel', leave)
      window.removeEventListener('deviceorientation', tilt)
    }
  }, [])

  return (
    <div className="holo" ref={wrap}>
      <div className="holo-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} width={width} height={height} draggable="false" />
        <span className="holo-foil" aria-hidden="true" />
        <span className="holo-spark" aria-hidden="true" />
        <span className="holo-glare" aria-hidden="true" />
      </div>
    </div>
  )
}
