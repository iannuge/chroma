'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import HeroClock from '../components/HeroClock'
import TeeHero from '../components/TeeHero'
import VoteBox from '../components/VoteBox'
import Notice from '../components/Notice'
import { useMoodboard } from '../components/MoodboardProvider'
import { useAuth } from '../components/AuthProvider'
import { thumbUrl } from '../lib/util'

const q = (n) => String(n).padStart(2, '0')

const STEPS = [
  'submit: start a cluster of images around a theme, or add to one.',
  'vote: plus and minus clusters and images.',
  'top three advance: each gets a mockup, and you vote on which becomes the tee.',
  'revise: i post a draft, you give feedback, it is revised before print.',
  'production: claim a shirt for free. once the design is final you have 48 hours to buy yours, then shirts are printed and sent.',
]

function NewCluster() {
  const { addCluster, setPrompt } = useMoodboard()
  const { user } = useAuth()
  const [on, setOn] = useState(false)
  const [name, setName] = useState('')
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [hint, setHint] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    const form = e.currentTarget
    if (!name.trim() || !file) {
      setHint(!name.trim() && !file ? 'add a title and an image.' : !name.trim() ? 'add a title.' : 'add an image.')
      return
    }
    setHint('')
    setBusy(true)
    const ok = await addCluster(name.trim(), file)
    setBusy(false)
    if (ok) {
      setName('')
      setFile(null)
      form.reset()
      setOn(false)
    }
  }

  return (
    <div className="q4new">
      <button
        type="button"
        className="q4lk"
        onClick={() => (user ? setOn((o) => !o) : setPrompt(true))}
        aria-expanded={on}
      >
        {on ? '− cancel' : '+ start a cluster'}
      </button>
      {on && (
        <form onSubmit={submit}>
          <input type="text" placeholder="title" aria-label="cluster title" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          <input type="file" accept="image/*" aria-label="first image" onChange={(e) => setFile(e.target.files[0] || null)} />
          <button className="q4go" disabled={busy}>
            {busy ? 'adding…' : 'start'}
          </button>
          {hint && <p role="status">{hint}</p>}
        </form>
      )}
    </div>
  )
}

export default function Home() {
  const { drop, clusters: all, progress, hasOrder, myClaim, status, vote } = useMoodboard()
  const clusters = all.filter((c) => !c.won)
  const [pick, setPick] = useState(null)
  const [hov, setHov] = useState(null)
  const lit = hov || pick

  const goal = progress.goal || 20
  const claimed = progress.claimed || 0
  const cta = hasOrder
    ? 'pre-ordered'
    : myClaim && myClaim.status === 'claimed'
      ? 'your shirt is claimed'
      : myClaim && myClaim.status === 'waitlist'
        ? "you're on the waitlist"
        : 'claim a shirt'

  const wall = useMemo(
    () => clusters.flatMap((c, i) => c.items.map((it) => ({ it, c, rank: i + 1 }))),
    [all] // eslint-disable-line react-hooks/exhaustive-deps
  )

  return (
    <main className="q4">
      <section className="q4intro">
        <TeeHero />
        <div className="q4clk">
          <HeroClock target={drop ? drop.next_iteration_at : null} />
          <p>until clusters are chosen</p>
        </div>
      </section>

      <section id="board" className="q4w">
        <aside className="q4a">
          <p className="q4m">
            drop {q(drop ? drop.number : 0)}
            {drop && drop.theme ? ' / ' + drop.theme : ''}
          </p>
          <p>
            <Link href="/preorder" className="q4cta">
              {cta} →
            </Link>
            <span className="q4m">
              {q(claimed)} of {q(goal)} claimed
            </span>
          </p>

          <Notice />
          <ol className="q4cl" onMouseLeave={() => setHov(null)}>
            <li className={!pick ? 'on' : ''}>
              <button onClick={() => setPick(null)}>all</button>
            </li>
            {clusters.map((c, i) => (
              <li key={c.id} className={pick === c.id ? 'on' : ''} onMouseEnter={() => setHov(c.id)}>
                <button onClick={() => setPick(pick === c.id ? null : c.id)}>
                  <i>{q(i + 1)}</i>
                  {c.name}
                  <em>{c.items.length}</em>
                </button>
                <VoteBox score={c.score} mine={c.mine} onVote={(d) => vote('cluster', c.id, d)} />
              </li>
            ))}
          </ol>
          {status === 'loading' && <p className="q4m">loading…</p>}
          {status === 'ready' && clusters.length === 0 && <p className="q4m">no clusters yet.</p>}
          <NewCluster />

          <details className="q4how">
            <summary>how it works</summary>
            <ol>
              {STEPS.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <p>the person behind the winning cluster gets a free shirt.</p>
          </details>
          <p className="q4m q4by">
            by ian. more at{' '}
            <a href="https://threeletters.net" target="_blank" rel="noopener noreferrer">
              threeletters.net
            </a>
            . i used ai for the site, never for the shirt.
          </p>
        </aside>

        <div className="q4m2" data-f={lit ? '1' : undefined}>
          {wall.map(({ it, c, rank }) => (
            <Link
              key={it.id}
              href={'/cluster/' + c.id}
              className={'q4it' + (lit === c.id ? ' on' : '')}
              onMouseEnter={() => setHov(c.id)}
              onMouseLeave={() => setHov(null)}
            >
              {it.img ? (
                <img src={thumbUrl(it.img, 640)} alt={it.caption || c.name} loading="lazy" decoding="async" />
              ) : (
                <span style={{ background: it.color }} />
              )}
              <b>
                {q(rank)} {c.name}
              </b>
            </Link>
          ))}
        </div>
      </section>
    </main>
  )
}
