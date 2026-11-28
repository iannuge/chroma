'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import HeroClock from '../components/HeroClock'
import TeeHero from '../components/TeeHero'
import VoteBox from '../components/VoteBox'
import Notice from '../components/Notice'
import { useMoodboard } from '../components/MoodboardProvider'
import { useAuth } from '../components/AuthProvider'
import { thumbUrl } from '../lib/util'

const PHASES = ['moodboard open', 'design in progress', 'sold out', 'approval vote', 'printing']
const ORDER = ['moodboard', 'design', 'sold_out', 'approval', 'printing']
const q = (n) => String(n).padStart(2, '0')

const STEPS = [
  ['submit', 'start a cluster of images around a theme, or add to one that is already there.'],
  ['vote', 'plus and minus clusters and images. the top three rise to the top, every cluster can still be voted on.'],
  ['top three advance', 'when the countdown ends, the three leading clusters each get a mockup. you vote on which becomes the tee.'],
  ['revise', 'i post a draft, you give feedback, and the design is revised before it goes to print.'],
  ['production', 'claim a shirt for free. once the design is final you have 48 hours to buy yours, then shirts are printed and sent.'],
]

function NewCluster() {
  const { addCluster, setPrompt } = useMoodboard()
  const { user } = useAuth()
  const [openF, setOpenF] = useState(false)
  const [name, setName] = useState('')
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [hint, setHint] = useState('')
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : ''), [file])

  const toggle = () => {
    if (!user) return setPrompt(true)
    setOpenF((o) => !o)
  }

  const submit = async (e) => {
    e.preventDefault()
    const form = e.currentTarget
    if (!name.trim() || !file) {
      setHint(!name.trim() && !file ? 'add a title and a first image.' : !name.trim() ? 'add a title.' : 'add a first image.')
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
      setOpenF(false)
    }
  }

  return (
    <div className={'newc' + (openF ? ' on' : '')}>
      <button type="button" className="newb" onClick={toggle} aria-expanded={openF}>
        <span>+</span> start a cluster
      </button>
      {openF && (
        <form className="newf" onSubmit={submit}>
          <label className="nfp" style={preview ? { backgroundImage: 'url("' + preview + '")' } : undefined}>
            {!preview && <span className="mu">first image</span>}
            <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] || null)} />
          </label>
          <input
            type="text"
            placeholder="cluster title"
            aria-label="cluster title"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
          />
          <button className="go" disabled={busy}>
            {busy ? 'adding…' : 'start cluster →'}
          </button>
          {hint && (
            <p className="mu" role="status">
              {hint}
            </p>
          )}
        </form>
      )}
    </div>
  )
}

function Row({ c, n, top }) {
  const router = useRouter()
  const { vote } = useMoodboard()
  const thumbs = c.items.slice(0, 4)
  return (
    <li
      className={'row' + (top ? ' lead' : '')}
      data-flip={c.id}
      onClick={(e) => {
        if (e.target.closest('button,a')) return
        router.push('/cluster/' + c.id)
      }}
    >
      <span className="rn">{q(n)}</span>
      <div className="rt">
        <h3>
          <Link href={'/cluster/' + c.id}>{c.name}</Link>
        </h3>
        <span className="mu">
          {top ? 'top three · ' : ''}by <Link href={'/u/' + c.byId}>{c.by}</Link> · {c.items.length}{' '}
          {c.items.length === 1 ? 'item' : 'items'}
        </span>
      </div>
      <div className="rth" aria-hidden="true">
        {thumbs.map((it) => (
          <i
            key={it.id}
            style={it.img ? { backgroundImage: 'url("' + thumbUrl(it.img) + '")' } : { backgroundColor: it.color }}
          />
        ))}
      </div>
      <VoteBox score={c.score} mine={c.mine} onVote={(d) => vote('cluster', c.id, d)} />
    </li>
  )
}

export default function Home() {
  const { drop, clusters: all, progress, hasOrder, myClaim, status } = useMoodboard()
  const clusters = all.filter((c) => !c.won)

  const idx = !drop ? 0 : drop.status === 'shipped' ? PHASES.length : Math.max(0, ORDER.indexOf(drop.status))
  const goal = progress.goal || 20
  const claimed = progress.claimed || 0
  const price = drop ? '$' + Math.round(drop.price_cents / 100) : '$--'
  const cta = hasOrder
    ? 'pre-ordered'
    : myClaim && myClaim.status === 'claimed'
      ? 'shirt claimed'
      : myClaim && myClaim.status === 'waitlist'
        ? 'on the waitlist'
        : 'claim a shirt'

  return (
    <main className="v3">
      <section className="hero">
        <div className="hr1">
          <span>
            [ drop {q(drop ? drop.number : 0)}: {drop ? drop.theme : 'genesis'} ]
          </span>
          <span>until clusters are chosen</span>
        </div>
        <HeroClock target={drop ? drop.next_iteration_at : null} />
        <div className="hs">
          <TeeHero />
        </div>
        <Link href="/preorder" className="hcta">
          {cta} <span>→</span>
        </Link>
      </section>

      <dl className="spec">
        <div>
          <dt>no.</dt>
          <dd>chr-{q(drop ? drop.number : 0)}</dd>
        </div>
        <div>
          <dt>units</dt>
          <dd>
            {q(claimed)}/{q(goal)}
          </dd>
        </div>
        <div>
          <dt>sizes</dt>
          <dd>s – xl</dd>
        </div>
        <div>
          <dt>price</dt>
          <dd>{price}</dd>
        </div>
        <div>
          <dt>phase</dt>
          <dd>{PHASES[Math.min(idx, PHASES.length - 1)]}</dd>
        </div>
      </dl>

      <section id="board" className="idx">
        <header className="sh3">
          <span>01</span>
          <h2>choose a direction</h2>
          <p>one of these will guide the tee. vote for your favorites, add to a cluster, or start your own.</p>
        </header>
        <Notice />
        <NewCluster />
        {status === 'loading' && <p className="mu pad">loading the moodboard…</p>}
        {status === 'ready' && clusters.length === 0 && (
          <p className="mu pad">no clusters yet. sign in and start the first one.</p>
        )}
        <ol className="rows">
          {clusters.map((c, i) => (
            <Row key={c.id} c={c} n={i + 1} top={i < 3} />
          ))}
        </ol>
      </section>

      <section className="how">
        <header className="sh3">
          <span>02</span>
          <h2>how it works</h2>
          <p>crowdsourced art direction on a graphic tee.</p>
        </header>
        <ol className="steps">
          {STEPS.map(([t, d], i) => (
            <li key={t}>
              <b>{i + 1}</b>
              <h4>{t}</h4>
              <p>{d}</p>
            </li>
          ))}
        </ol>
        <p className="gift">the person behind the winning cluster gets a free shirt.</p>
      </section>

      <section className="clm3">
        <header className="sh3">
          <span>03</span>
          <h2>shirts claimed</h2>
          <p>
            {claimed} of {goal} claimed ·{' '}
            {hasOrder
              ? 'pre-order bonus on your votes'
              : myClaim && myClaim.status === 'claimed'
                ? 'your shirt is claimed'
                : myClaim && myClaim.status === 'waitlist'
                  ? "you're on the waitlist"
                  : "claim a spot, it's free"}
          </p>
        </header>
        <div
          className="cells"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={goal}
          aria-valuenow={claimed}
          aria-label="shirts claimed"
        >
          {Array.from({ length: goal }).map((_, i) => (
            <i key={i} className={i < claimed ? 'on' : ''} />
          ))}
        </div>
        <ol className="phs">
          {PHASES.map((p, i) => (
            <li key={p} className={i < idx ? 'done' : i === idx ? 'now' : ''}>
              <span>{q(i + 1)}</span> {p}
            </li>
          ))}
        </ol>
      </section>

      <section id="about" className="abt">
        <header className="sh3">
          <span>04</span>
          <h2>about</h2>
          <p>bridging the gap in taste between artist and audience.</p>
        </header>
        <div className="abb">
          <p>
            i am ian, a freelance artist and multidisciplinary creative 🤓. this brand is my passion project. peep
            more of my work at{' '}
            <a href="https://threeletters.net" target="_blank" rel="noopener noreferrer">
              threeletters.net
            </a>
          </p>
          <p className="ai">
            i used ai to make the site but <b>never</b> the t-shirt. i do not support generative artwork!
          </p>
        </div>
      </section>
    </main>
  )
}
