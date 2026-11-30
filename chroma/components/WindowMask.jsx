'use client'

import { useEffect } from 'react'

// Windows (.hwin, .win, .wmask) are fully transparent: this cuts the backdrop grid and registration marks out
// behind each visible one by publishing their rects as a CSS mask (read by .bd-grid / .bd-marks).
const SEL = '.hwin, .win, .wmask'

export default function WindowMask() {
  useEffect(() => {
    const root = document.documentElement
    let els = []
    let raf = 0
    const collect = () => {
      els = [...document.querySelectorAll(SEL)]
      ro.disconnect()
      els.forEach((el) => ro.observe(el))
    }
    const put = () => {
      raf = 0
      const vh = window.innerHeight
      const rs = els.map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.bottom > 0 && r.top < vh)
      const lay = ['linear-gradient(#000 0 0)', ...rs.map(() => 'linear-gradient(#000 0 0)')].join(',')
      const size = ['100% 100%', ...rs.map((r) => r.width + 'px ' + r.height + 'px')].join(',')
      const pos = ['0 0', ...rs.map((r) => r.left + 'px ' + r.top + 'px')].join(',')
      root.style.setProperty('--mk-img', lay)
      root.style.setProperty('--mk-size', size)
      root.style.setProperty('--mk-pos', pos)
    }
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(put)
    }
    const ro = new ResizeObserver(queue)
    let pending = 0
    const mo = new MutationObserver(() => {
      if (pending) return
      pending = requestAnimationFrame(() => {
        pending = 0
        collect()
        queue()
      })
    })
    collect()
    put()
    mo.observe(document.body, { childList: true, subtree: true })
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    return () => {
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
      mo.disconnect()
      ro.disconnect()
      if (raf) cancelAnimationFrame(raf)
      if (pending) cancelAnimationFrame(pending)
      ;['--mk-img', '--mk-size', '--mk-pos'].forEach((k) => root.style.removeProperty(k))
    }
  }, [])
  return null
}
