'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useAuth } from './AuthProvider'
import ThemeToggle from './ThemeToggle'

// A transparent bar that rides along the top and takes almost no room, plus a back-to-top link once you've scrolled.
export default function Nav() {
  const { user, ready, signIn, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const [away, setAway] = useState(false)
  const path = usePathname()
  const router = useRouter()
  const who = user && user.user_metadata ? user.user_metadata.full_name || user.email : ''

  useEffect(() => setOpen(false), [path])

  useEffect(() => {
    const on = () => setAway(window.scrollY > 520)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  // quiet single-key shortcuts: p past drops, c claim, h home
  useEffect(() => {
    const go = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = document.activeElement
      if (el && (/^(input|textarea|select)$/i.test(el.tagName) || el.isContentEditable)) return
      const k = e.key.toLowerCase()
      if (k === 'p') router.push('/archive')
      else if (k === 'c') router.push('/preorder')
      else if (k === 'h') router.push('/')
    }
    window.addEventListener('keydown', go)
    return () => window.removeEventListener('keydown', go)
  }, [router])

  const links = (
    <>
      <Link href="/archive">past drops</Link>
      <Link href="/preorder">claim a shirt</Link>
      {user && <Link href="/profile">profile</Link>}
    </>
  )
  return (
    <>
      <header className="v5n">
        <Link href="/" className="v5b" aria-label="chroma, home">
          chroma
        </Link>
        <nav aria-label="main">
          <span className="v5l">{links}</span>
          {ready &&
            (user ? (
              <button onClick={signOut} title={who}>
                sign out
              </button>
            ) : (
              <button onClick={signIn}>sign in</button>
            ))}
          <ThemeToggle />
          <button className="v5m" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? 'close' : 'menu'}
          </button>
        </nav>
        {open && <div className="v5d">{links}</div>}
      </header>
      <button
        type="button"
        className={'btt' + (away ? ' on' : '')}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-hidden={!away}
        tabIndex={away ? 0 : -1}
      >
        [ back to top ^ ]
      </button>
    </>
  )
}
