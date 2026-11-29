'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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

// Size the cell so every image of the open cluster fits in the viewport at once.
function useFit(ref, n, active) {
  const [cell, setCell] = useState(0)
  const fit = useCallback(() => {
    const el = ref.current
    if (!el || !n) return
    const gap = 10
    const W = el.clientWidth
    const H = Math.max(240, window.innerHeight - 52 - 120)
    const cols = Math.max(1, Math.min(n, Math.ceil(Math.sqrt((n * W) / H))))
    const rows = Math.ceil(n / cols)
    const c = Math.floor(Math.min((W - gap * (cols - 1)) / cols, (H - gap * (rows - 1)) / rows))
    setCell(Math.max(72, c))
    el.style.setProperty('--cols', cols)
  }, [ref, n])
  useEffect(() => {
    if (!active) return
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [active, fit])
  return cell
}

function Row({ c, n, lead, open, onToggle }) {
  const { vote } = useMoodboard()
  const thumbs = c.items.slice(0, 4)
  const pan = useRef(null)
  const cell = useFit(pan, c.items.length, open)
  return (
    <li className={'row' + (lead ? ' lead' : '') + (open ? ' open' : '')} id={'c-' + c.id} data-flip={c.id}>
      <div
        className="rh"
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={(e) => {
          if (e.target.closest('a,.v')) return
          onToggle()
        }}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('a,.v')) {
            e.preventDefault()
            onToggle()
          }
        }}
      >
        <span className="rn">{q(n)}</span>
        <div className="rt">
          <h3>{c.name}</h3>
          <span className="mu">
            {lead ? 'top three · ' : ''}by <Link href={'/u/' + c.byId}>{c.by}</Link> · {c.items.length}{' '}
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
        <span className="rx" aria-hidden="true">
          {open ? '↑' : '↓'}
        </span>
      </div>
      {open && (
        <div className="rp">
          <div className="rg" ref={pan} style={cell ? { '--cell': cell + 'px' } : undefined}>
            {c.items.map((it) => (
              <Link key={it.id} href={'/cluster/' + c.id} className="rc" title={it.caption || c.name}>
                {it.img ? (
                  <i style={{ backgroundImage: 'url("' + thumbUrl(it.img, 640) + '")' }} />
                ) : (
                  <i style={{ backgroundColor: it.color }} />
                )}
              </Link>
            ))}
          </div>
          <p className="rf">
            <Link href={'/cluster/' + c.id}>open the cluster, comment and add →</Link>
          </p>
        </div>
      )}
    </li>
  )
}

export default function Home() {
  const { drop, clusters: all, progress, hasOrder, myClaim, status } = useMoodboard()
  const clusters = all.filter((c) => !c.won)
  const [openId, setOpenId] = useState(null)
  const [how, setHow] = useState(false)
  const first = useRef(true)

  const idx = !drop ? 0 : drop.status === 'shipped' ? PHASES.length : Math.max(0, ORDER.indexOf(drop.status))
  // which of the five steps the drop is on right now
  const STEP_OF = { moodboard: 1, approval: 2, design: 3, sold_out: 3, printing: 4, shipped: 4 }
  const curStep = drop && STEP_OF[drop.status] != null ? STEP_OF[drop.status] : 1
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

  // opening a cluster closes the last one and frames the page on the new one
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (!openId) return
    const t = setTimeout(() => {
      const el = document.getElementById('c-' + openId)
      if (!el) return
      const y = el.getBoundingClientRect().top + window.scrollY - 52
      window.scrollTo({ top: y, behavior: 'smooth' })
    }, 60)
    return () => clearTimeout(t)
  }, [openId])

  return (
    <main className="v5">
      <section className="hwrap">
        <div className="hwin">
          <div className="hwt">
            <span>chroma_tee.pxl</span>
            <span className="mu">
              drop {q(drop ? drop.number : 0)}
              {drop && drop.theme ? ' · ' + drop.theme : ''}
            </span>
            <span aria-hidden="true">[x]</span>
          </div>
          <div className="hwtabs">
            <span>
              <i className="on" />
              claimed <b>{q(claimed)}</b>
            </span>
            <span>
              <i />
              open <b>{q(Math.max(0, goal - claimed))}</b>
            </span>
            <span>
              <i />
              clusters <b>{q(clusters.length)}</b>
            </span>
          </div>
          <div className="hwb">
            <TeeHero />
          </div>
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
          <div className="hwf">
            <HeroClock target={drop ? drop.next_iteration_at : null} />
            <p className="mu">until clusters are chosen</p>
            <Link href="/preorder" className="hbtn">
              [ {cta} ]
            </Link>
          </div>
        </div>
        <a className="dn5" href="#board">
          choose a direction ↓
        </a>
      </section>

      <section id="board" className="idx win">
        <div className="hwt">
          <span>01_clusters.idx</span>
          <span className="mu">{q(clusters.length)} clusters</span>
          <span aria-hidden="true">[x]</span>
        </div>
        <header className="sh3">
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
            <Row
              key={c.id}
              c={c}
              n={i + 1}
              lead={i < 3}
              open={openId === c.id}
              onToggle={() => setOpenId(openId === c.id ? null : c.id)}
            />
          ))}
        </ol>
      </section>

      <section className="how win">
        <div className="hwt">
          <span>02_how_it_works.txt</span>
          <span className="mu">step {String(curStep + 1).padStart(2, '0')} of 05</span>
          <span aria-hidden="true">[x]</span>
        </div>
        <header className="sh3">
          <h2>
            how it works{' '}
            <button
              type="button"
              className="hx"
              aria-expanded={how}
              aria-label={how ? 'hide how it works' : 'show how it works'}
              onClick={() => setHow((h) => !h)}
            >
              {how ? '−' : '+'}
            </button>
          </h2>
          <p>crowdsourced art direction on a graphic tee.</p>
        </header>
        {how && (
          <>
            <ol className="steps">
              {STEPS.map(([t, d], i) => (
                <li key={t} className={i === curStep ? 'now' : ''} aria-current={i === curStep ? 'step' : undefined}>
                  <b>{i + 1}</b>
                  <h4>{t}</h4>
                  <p>{d}</p>
                </li>
              ))}
            </ol>
            <p className="gift">the person behind the winning cluster gets a free shirt.</p>
          </>
        )}
      </section>

      <section id="about" className="abt win">
        <div className="hwt">
          <span>03_about.txt</span>
          <span className="mu">ian</span>
          <span aria-hidden="true">[x]</span>
        </div>
        <header className="sh3">
          <h2>about</h2>
          <p>bridging the gap in taste between artist and audience.</p>
        </header>
        <div className="abb">
          <Link href="/" className="sq3" aria-label="back to top of home page">
            <i />
            <i />
            <i />
          </Link>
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
