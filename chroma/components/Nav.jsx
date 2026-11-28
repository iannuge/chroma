'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useAuth } from './AuthProvider'
import { useMoodboard } from './MoodboardProvider'
import ThemeToggle from './ThemeToggle'

const q = (n) => String(n).padStart(2, '0')

// Index bar across the top: wordmark, which drop we're on, key-bound links, sign in, theme.
export default function Nav() {
  const { user, ready, signIn, signOut } = useAuth()
  const { drop } = useMoodboard()
  const [open, setOpen] = useState(false)
  const path = usePathname()
  const router = useRouter()
  const who = user && user.user_metadata ? user.user_metadata.full_name || user.email : ''

  useEffect(() => {
    setOpen(false)
  }, [path])

  // single-key shortcuts, like a terminal: b board, p past drops, c claim, h home
  useEffect(() => {
    const go = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = document.activeElement
      if (el && /^(input|textarea|select)$/i.test(el.tagName)) return
      if (el && el.isContentEditable) return
      const k = e.key.toLowerCase()
      if (k === 'b') router.push('/#board')
      else if (k === 'p') router.push('/archive')
      else if (k === 'c') router.push('/preorder')
      else if (k === 'h') router.push('/')
    }
    window.addEventListener('keydown', go)
    return () => window.removeEventListener('keydown', go)
  }, [router])

  const close = () => setOpen(false)
  const links = (
    <>
      <Link href="/#board" onClick={close}>
        <u>b</u> board
      </Link>
      <Link href="/archive" onClick={close}>
        <u>p</u> past drops
      </Link>
      <Link href="/preorder" onClick={close}>
        <u>c</u> claim a shirt
      </Link>
      {user && (
        <Link href="/profile" onClick={close}>
          profile
        </Link>
      )}
    </>
  )

  return (
    <header className="top">
      <Link href="/" className="brand" aria-label="chroma, home">
        chroma
      </Link>
      <span className="drp">
        drop {q(drop ? drop.number : 0)}
        {drop && drop.theme ? ' / ' + drop.theme : ''}
      </span>
      <nav className="tl" aria-label="main">
        <span className="dl">{links}</span>
        {ready &&
          (user ? (
            <button className="so" onClick={signOut} title={who}>
              sign out
            </button>
          ) : (
            <button className="so" onClick={signIn}>
              sign in
            </button>
          ))}
        <ThemeToggle />
        <button className="nbx" aria-label="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? 'close' : 'menu'}
        </button>
      </nav>
      <div className={'mm' + (open ? ' open' : '')} aria-hidden={!open}>
        {links}
      </div>
    </header>
  )
}
