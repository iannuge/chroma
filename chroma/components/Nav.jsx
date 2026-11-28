'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useAuth } from './AuthProvider'
import ThemeToggle from './ThemeToggle'

// The quietest possible bar: a name on the left, a few words on the right.
export default function Nav() {
  const { user, ready, signIn, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const path = usePathname()
  const who = user && user.user_metadata ? user.user_metadata.full_name || user.email : ''

  useEffect(() => setOpen(false), [path])

  const links = (
    <>
      <Link href="/#board">board</Link>
      <Link href="/archive">past drops</Link>
      <Link href="/preorder">claim a shirt</Link>
      {user && <Link href="/profile">profile</Link>}
    </>
  )
  return (
    <header className="q4top">
      <Link href="/" className="q4brand">
        chroma
      </Link>
      <nav className="q4links" aria-label="main">
        <span className="q4dl">{links}</span>
        {ready &&
          (user ? (
            <button onClick={signOut} title={who}>
              sign out
            </button>
          ) : (
            <button onClick={signIn}>sign in</button>
          ))}
        <ThemeToggle />
        <button className="q4mb" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? 'close' : 'menu'}
        </button>
      </nav>
      {open && <div className="q4mm">{links}</div>}
    </header>
  )
}
