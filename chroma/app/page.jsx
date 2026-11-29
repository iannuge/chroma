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

// Masonry columns for the open cluster: start from the viewport's shape, then add columns until it all fits on screen.
function useCols(ref, n, active) {
  const [cols, setCols] = useState(0)
  const start = useCallback(() => {
    const el = ref.current
    if (!el || !n) return 1
    const W = el.clientWidth
    const H = Math.max(240, window.innerHeight - 52 - 110)
    return Math.max(1, Math.min(n, 8, Math.ceil(Math.sqrt((n * W) / H))))
  }, [ref, n])
  const grow = useCallback(() => {
    const el = ref.current
    if (!el) return
    const H = Math.max(240, window.innerHeight - 52 - 110)
    setCols((c) => (el.scrollHeight > H + 4 && c < Math.min(n, 8) ? c + 1 : c))
  }, [ref, n])
  useEffect(() => {
    if (!active) return
    setCols(start())
    const on = () => setCols(start())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [active, start])
  return [cols, grow]
}

function Row({ c, n, lead, open, onToggle }) {
  const { vote } = useMoodboard()
  const thumbs = c.items.slice(0, 4)
  const pan = useRef(null)
  const [seen, setSeen] = useState(false)
  const [cols, grow] = useCols(pan, c.items.length, open)
  useEffect(() => {
    if (open) setSeen(true)
  }, [open])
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
      <div className="rp" aria-hidden={!open}>
        <div className="rpi">
          {seen && (
            <>
              <div className="rm" ref={pan} style={cols ? { '--cols': cols } : undefined}>
                {c.items.map((it) => (
                  <Link key={it.id} href={'/cluster/' + c.id} className="rc" title={it.caption || c.name} tabIndex={open ? 0 : -1}>
                    {it.img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumbUrl(it.img, 720)} alt={it.caption || c.name} onLoad={grow} decoding="async" />
                    ) : (
                      <span style={{ background: it.color }} />
                    )}
                  </Link>
                ))}
              </div>
              <p className="rf">
                <Link href={'/cluster/' + c.id} tabIndex={open ? 0 : -1}>
                  open the cluster, comment and add →
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </li>
  )
}

export default function Home() {
  const { drop, clusters: all, progress, hasOrder, myClaim, status } = useMoodboard()
  const clusters = all.filter((c) => !c.won)
  const [openIds, setOpenIds] = useState([])
  const [focus, setFocus] = useState(null) // the cluster just opened: { id, k }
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

  // clusters open independently; the page glides to frame whichever one was just opened
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (!focus) return
    let raf = 0
    let stop = false
    const t0 = performance.now()
    const cancel = () => {
      stop = true
    }
    window.addEventListener('wheel', cancel, { passive: true })
    window.addEventListener('touchstart', cancel, { passive: true })
    window.addEventListener('keydown', cancel)
    const step = (now) => {
      const el = document.getElementById('c-' + focus.id)
      if (stop || !el || now - t0 > 900) return
      const target = el.getBoundingClientRect().top + window.scrollY - 52
      const d = target - window.scrollY
      window.scrollTo(0, window.scrollY + (Math.abs(d) < 1 ? d : d * 0.16))
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('wheel', cancel)
      window.removeEventListener('touchstart', cancel)
      window.removeEventListener('keydown', cancel)
    }
  }, [focus])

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
              open={openIds.includes(c.id)}
              onToggle={() => {
                if (openIds.includes(c.id)) setOpenIds(openIds.filter((x) => x !== c.id))
                else {
                  setOpenIds([...openIds, c.id])
                  setFocus({ id: c.id, k: Date.now() })
                }
              }}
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
