'use client'

import Link from 'next/link'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import HeroClock from '../components/HeroClock'
import TeeHero from '../components/TeeHero'
import VoteBox from '../components/VoteBox'
import Notice from '../components/Notice'
import Lightbox from '../components/Lightbox'
import Comments from '../components/Comments'
import { useMoodboard } from '../components/MoodboardProvider'
import { useAuth } from '../components/AuthProvider'
import { thumbUrl } from '../lib/util'

const q = (n) => String(n).padStart(2, '0')

// the timeline: short labels only. the how-it-works text explains the same four stages.
const PHASES = ['submit + vote', 'top three get mockups', 'one is chosen', 'final version + order']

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
    <li id="newc" className={'newli newc' + (openF ? ' on' : '')}>
      <button type="button" className="newb" onClick={toggle} aria-expanded={openF}>
        <span>{openF ? '−' : '+'}</span> start a cluster
      </button>
      <div className="newx" aria-hidden={!openF}>
        <div className="newi">
          <form className="newf" onSubmit={submit}>
            <label className="nfp" style={preview ? { backgroundImage: 'url("' + preview + '")' } : undefined}>
              {!preview && <span className="mu">first image</span>}
              <input type="file" accept="image/*" tabIndex={openF ? 0 : -1} onChange={(e) => setFile(e.target.files[0] || null)} />
            </label>
            <input
              type="text"
              placeholder="cluster title"
              aria-label="cluster title"
              tabIndex={openF ? 0 : -1}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
            />
            <button className="go" disabled={busy} tabIndex={openF ? 0 : -1}>
              {busy ? 'adding…' : 'start cluster →'}
            </button>
            {hint && (
              <p className="mu" role="status">
                {hint}
              </p>
            )}
          </form>
        </div>
      </div>
    </li>
  )
}

// Masonry columns for the open cluster: start from the viewport's shape, then add columns until it all fits on screen.
// where each element rests inside a cluster cell: [centerX, centerY, size] in % of the cell
// clusters open and close instantly (no slide); flip to false to bring the animation back
const INSTANT_OPEN = true

const SLOTS = [
  [50, 50, 42],
  [24, 25, 30],
  [77, 24, 29],
  [24, 77, 29],
  [77, 76, 30],
  [50, 14, 22],
  [50, 87, 22],
  [12, 51, 20],
  [88, 50, 20],
]

function useCols(ref, n, active) {
  const [, tick] = useState(0)
  useEffect(() => {
    if (!active) return
    const on = () => tick((t) => t + 1)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [active])
  // worked out during render, so the masonry is laid out the moment the cell opens
  const grid = active && typeof document !== 'undefined' ? document.querySelector('.cgrid') : null
  const W = grid ? grid.clientWidth - 80 : 0
  return [W ? Math.max(2, Math.min(n, 6, Math.round(W / 250))) : 0, () => {}]
}

// comments are switched off for now; flip to true to bring them back
const COMMENTS = false

function Cell({ c, n, lead, open, onToggle, onItem }) {
  const { vote, addItem, setPrompt } = useMoodboard()
  const { user } = useAuth()
  const [adding, setAdding] = useState(false)
  const [talk, setTalk] = useState(false)
  const [shift, setShift] = useState(0)
  const li = useRef(null)
  const live = useRef({ over: false, seen: false })
  // every few seconds the elements in a closed cluster move to each other's places
  useEffect(() => {
    if (open || c.items.length < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const el = li.current
    const io = new IntersectionObserver(([e]) => (live.current.seen = e.isIntersecting), { rootMargin: '80px' })
    if (el) io.observe(el)
    let t
    const tick = () => {
      if (!document.hidden && live.current.seen && !live.current.over) setShift((n) => n + 1)
      t = setTimeout(tick, 4200 + Math.random() * 3800)
    }
    t = setTimeout(tick, 2500 + Math.random() * 4000)
    return () => {
      clearTimeout(t)
      io.disconnect()
    }
  }, [open, c.items.length])
  const addFile = async (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    setAdding(true)
    await addItem(c.id, f)
    setAdding(false)
  }
  const pan = useRef(null)
  const [cols, grow] = useCols(pan, c.items.length, open)
  return (
    <li
      className={'gc' + (lead ? ' lead' : '') + (open ? ' open' : '')}
      id={'c-' + c.id}
      ref={li}
      onMouseEnter={() => (live.current.over = true)}
      onMouseLeave={() => (live.current.over = false)}
      onClick={(e) => {
        if (open || e.target.closest('a,.v,button')) return
        onToggle()
      }}
    >
      <div
        className="gh"
        onClick={(e) => {
          if (open && !e.target.closest('a,.v,button')) onToggle()
        }}
      >
        <span className="rn">{q(n)}</span>
        <h3 className="gt">
          <button type="button" aria-expanded={open} onClick={onToggle}>
            {c.name}
          </button>
          {open && (
            <span className="gby">
              by <Link href={'/u/' + c.byId}>{c.by}</Link>
            </span>
          )}
        </h3>
        <VoteBox score={c.score} mine={c.mine} onVote={(d) => vote('cluster', c.id, d)} />
      </div>
      {!open && (
        <div className="gs">
          {c.items.slice(0, SLOTS.length).map((it, k, arr) => {
            const [x0, y0, sz0] = SLOTS[(k + shift) % arr.length]
            // the top three have big cells, so spread their previews out to fill the frame
            const sx = lead ? 1.22 : 1
            const x = 50 + (x0 - 50) * sx
            const y = lead ? 41 + (y0 * 0.8 - 40) * 1.14 : y0 * 0.8
            const sz = sz0 * (lead ? 1.12 : 0.92)
            return (
              <span
                key={it.id}
                className="gi"
                style={{
                  left: 'calc(' + x + 'cqw - ' + sz / 2 + 'cqw)',
                  top: 'calc(' + y + 'cqw - ' + sz / 2 + 'cqw)',
                  width: sz + 'cqw',
                  height: sz + 'cqw',
                }}
              >
                <i style={it.img ? { backgroundImage: 'url("' + thumbUrl(it.img) + '")' } : { backgroundColor: it.color }} />
              </span>
            )
          })}
        </div>
      )}
      {open && (
        <div className="gx">
          <div className="rm" ref={pan} style={cols ? { '--cols': cols } : undefined}>
            {[...c.items].sort((a, b) => b.score - a.score).map((it, k) => {
              // bigger when it has more votes, within a gentle range; every piece drifts a little on its own clock
              const sc = c.items.map((x) => x.score)
              const lo = Math.min(...sc)
              const hi = Math.max(...sc)
              const t = hi > lo ? (it.score - lo) / (hi - lo) : 0.5
              const fs = {
                '--k': (0.62 + t * 1.2).toFixed(3),
                '--fd': 11 + ((k * 7) % 9) + 's',
                '--fl': '-' + ((k * 3.7) % 12).toFixed(1) + 's',
                '--fx': 3 + (k % 4) + 'px',
                '--fy': 4 + ((k + 1) % 4) + 'px',
                '--fr': (0.4 + (k % 3) * 0.25).toFixed(2) + 'deg',
              }
              return (
              <figure key={it.id} className="rc" style={fs} title={it.caption || c.name}>
                <button type="button" className="rcb" onClick={() => onItem(it)} aria-label={'open ' + (it.caption || 'image')}>
                  {it.img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumbUrl(it.img, 750)} alt={it.caption || c.name} onLoad={grow} decoding="async" />
                  ) : (
                    <span style={{ background: it.color }} />
                  )}
                </button>
                {!c.won && (
                  <figcaption className="rcv">
                    <span>{it.by}</span>
                    <VoteBox score={it.score} mine={it.mine} onVote={(d) => vote('item', it.id, d)} />
                  </figcaption>
                )}
              </figure>
              )
            })}
          </div>
          {!c.won && (
            <label
              className="gadd"
              onClick={(e) => {
                if (!user) {
                  e.preventDefault()
                  setPrompt(true)
                }
              }}
            >
              {adding ? 'adding…' : '+ add an image'}
              <input type="file" accept="image/*" onChange={addFile} disabled={adding} />
            </label>
          )}
        </div>
      )}
      {COMMENTS && open && talk && (
        <div className="gcm">
          <Comments kind="cluster" id={c.id} />
        </div>
      )}
      <p className="gf">
        {open && (
          <span>
            {c.items.length} {c.items.length === 1 ? 'item' : 'items'}
          </span>
        )}
        {open ? (
          <span>
            {COMMENTS && (
              <button type="button" onClick={() => setTalk((t) => !t)}>
                {talk ? 'hide comments' : 'comments'}
              </button>
            )}
            <button type="button" onClick={onToggle}>
              close ↑
            </button>
          </span>
        ) : (
          <span>expand ↓</span>
        )}
      </p>
    </li>
  )
}

export default function Home() {
  const { drop, clusters: all, progress, hasOrder, myClaim, status } = useMoodboard()
  const clusters = all.filter((c) => !c.won)
  const [openId, setOpenId] = useState(null) // one cluster open at a time
  const [lb, setLb] = useState(null)
  const gridRef = useRef(null)
  const prev = useRef(null)
  const gen = useRef(0)
  const home = useRef(null) // scroll position from before the first cluster was opened
  const [focus, setFocus] = useState(null)
  const first = useRef(true)

  // which of the five steps the drop is on right now
  const STEP_OF = { moodboard: 1, design: 2, sold_out: 2, approval: 3, printing: 4, shipped: 4 }
  const curStep = drop && STEP_OF[drop.status] != null ? STEP_OF[drop.status] : 1
  const goal = progress.goal || 20
  const claimed = progress.claimed || 0
  const pct = Math.min(100, (claimed / goal) * 100)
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
    let frames = 0
    const step = (now) => {
      const el = focus.id ? document.getElementById('c-' + focus.id) : null
      if (stop || (focus.id && !el) || now - t0 > 1100) return
      const raw = focus.id ? el.getBoundingClientRect().top + window.scrollY - 52 : focus.y
      const target = Math.max(0, Math.min(raw, document.documentElement.scrollHeight - window.innerHeight))
      // instant: jump straight to the cluster (a second pass after layout settles)
      window.scrollTo(0, target)
      if (++frames < 3) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('wheel', cancel)
      window.removeEventListener('touchstart', cancel)
      window.removeEventListener('keydown', cancel)
    }
  }, [focus])

  // FLIP: after the grid reflows, slide and resize every cell from where it was to where it is now
  useLayoutEffect(() => {
    const m = prev.current
    prev.current = null
    const g = gridRef.current
    if (!m || !g) return
    // a click mid-animation: drop any half-finished slide before measuring where things really are
    const my = ++gen.current
    g.querySelectorAll('.cgrid > li').forEach((li) => {
      li.style.transition = li.style.transform = li.style.overflow = li.style.zIndex = li.style.width = li.style.height = li.style.background = ''
    })
    if (INSTANT_OPEN || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const D = '.55s cubic-bezier(.2,.75,.2,1)'
    const moved = []
    g.querySelectorAll('.cgrid > li').forEach((li) => {
      const a = m.get(li.id)
      if (!a) return
      const b = li.getBoundingClientRect()
      const dx = a.left - b.left
      const dy = a.top - b.top
      const rs = Math.abs(a.width - b.width) > 1 || Math.abs(a.height - b.height) > 1
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && !rs) return
      li.style.transition = 'none'
      li.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'
      li.style.overflow = 'hidden'
      li.style.zIndex = rs ? 362 : 361
      if (rs) li.style.background = 'linear-gradient(var(--gl),var(--gl)), var(--bg)'
      if (rs) {
        li.style.width = a.width + 'px'
        li.style.height = a.height + 'px'
      }
      moved.push([li, rs, b])
    })
    if (!moved.length) return
    void g.offsetHeight
    moved.forEach(([li, rs, b]) => {
      li.style.transition = 'transform ' + D + (rs ? ', width ' + D + ', height ' + D : '')
      li.style.transform = ''
      if (rs) {
        li.style.width = b.width + 'px'
        li.style.height = b.height + 'px'
      }
      const done = () => {
        if (gen.current !== my) return
        li.style.transition = li.style.transform = li.style.overflow = li.style.zIndex = li.style.width = li.style.height = li.style.background = ''
      }
      setTimeout(done, 620)
    })
  }, [openId])

  const top = clusters.slice(0, 3)
  const rest = clusters.slice(3)
  const rows = (c, i) => {
    const toggle = () => {
      // remember where every cell is now, so the reflow can glide from there
      const m = new Map()
      gridRef.current.querySelectorAll('.cgrid > li').forEach((li) => m.set(li.id, li.getBoundingClientRect()))
      prev.current = m
      if (openId === c.id) {
        setOpenId(null)
        if (home.current != null) setFocus({ y: home.current, k: Date.now() })
        home.current = null
      } else {
        if (openId == null) home.current = window.scrollY
        setOpenId(c.id)
        setFocus({ id: c.id, k: Date.now() })
      }
    }
    return [
      openId === c.id && (
        <li key={'ph-' + c.id} className="gc gph">
          <button type="button" onClick={toggle}>
            collapse
          </button>
        </li>
      ),
      <Cell
        key={c.id}
        c={c}
        n={i + 1}
        lead={i < 3}
        open={openId === c.id}
        onItem={(it) => setLb(it.id)}
        onToggle={toggle}
      />,
    ]
  }

  return (
    <main className="v5">
      <section className="hwrap">
        <div className="hwin">
          <div className="hwb">
            <TeeHero />
          </div>
          <dl className="spec">
            <div>
              <dt>drop</dt>
              <dd>{q(drop ? drop.number : 0)}</dd>
            </div>
            <div>
              <dt>claimed</dt>
              <dd>
                {claimed}/{goal}
              </dd>
            </div>
            <div>
              <dt>price</dt>
              <dd>{price}</dd>
            </div>
            <div>
              <dt>phase {curStep}</dt>
              <dd>{PHASES[0 + curStep - 1]}</dd>
            </div>
          </dl>
          <div className="hwf">
            <Link href="/preorder" className="hbtn">
              {cta} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
        <a className="dn5" href="#board">
          choose a direction <span aria-hidden="true">↓</span>
        </a>
      </section>

      <div ref={gridRef}>
        <section id="top3" className="idx win t3">
          <header className="sh3">
            <h2>the top three</h2>
            <p>
              these clusters got the most votes when the countdown ended, so they&apos;re the three i&apos;m making
              mockups for.
              <br />
              votes were counted from every signed-in account, and ties went to the cluster started first.
            </p>
          </header>
          <ol className="cgrid">{top.flatMap((c, i) => rows(c, i))}</ol>
        </section>

        <section id="board" className="idx win">
          <header className="sh3">
            <h2>the rest of the moodboard</h2>
            <p>
              the top three are locked, but there&apos;s still time to vote and add.
              <br />
              start your own cluster or add to one of these.
            </p>
          </header>

          <Notice />
          {status === 'loading' && <p className="mu pad">loading the moodboard…</p>}
          {status === 'ready' && clusters.length === 0 && (
            <p className="mu pad">no clusters yet. sign in and start the first one.</p>
          )}
          <ol className="cgrid">
            <NewCluster />
            {rest.flatMap((c, i) => rows(c, i + 3))}
          </ol>
        </section>
      </div>

      <section className="how win">
        <div className="hsplit">
      <div className="hwl">
        <header className="sh3">
          <h2>
            how it works
          </h2>
        </header>
        {(
          <>
            <div className="expl">
              <p>
                chroma is a tee <b>designed by the people who wear it</b>. anyone can <b>start a cluster</b>, a pile of
                images around an idea, or add to someone else&apos;s. <b>vote</b> on the clusters and images you like and
                the best ones rise to the top.
              </p>
              <p>
                when the countdown ends, the <b>top three clusters each get a mockup</b> from me. keep adding and voting
                while i work. then <b>one cluster is chosen</b> and i revise its mockup. from there you can keep adding
                to it.
              </p>
              <p>
                once a final version is shown, the order page goes live and the shirts go into production.{' '}
                <b>claim one of the {goal} spots for free</b> beforehand and you get <b>48 hours to buy yours</b> when it
                opens. the person behind the chosen cluster gets a free shirt. the timeline shows where we are.
              </p>
            </div>
          </>
        )}
      </div>


      <div className="trk5">
        <div className="hwf tck">
            <HeroClock target={drop ? drop.next_iteration_at : null} />
            <p className="mu">until the top three are locked</p>
        </div>
        <div className="phs">
          {PHASES.map((p, i) => (
            <div key={p} className={i + 1 < curStep ? 'done' : i + 1 === curStep ? 'now' : ''}>
              <span>{q(i + 1)}</span>
              {p}
            </div>
          ))}
        </div>
        <div className="trr">
          <b>shirts claimed</b>
          <span>
            {claimed} of {goal}
          </span>
        </div>
        <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="shirts claimed">
          <i style={{ width: pct + '%' }} />
        </div>
        <div className="trr mu">
          <span>step {q(curStep)} of {q(PHASES.length)}</span>
          <span>
            {hasOrder
              ? 'pre-order bonus on your votes'
              : myClaim && myClaim.status === 'claimed'
                ? 'your shirt is claimed'
                : myClaim && myClaim.status === 'waitlist'
                  ? "you're on the waitlist"
                  : "claim a spot, it's free"}
          </span>
        </div>
      </div>
        </div>
      </section>

      <section id="about" className="abt">
        <header className="sh3">
          <h2>about</h2>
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
          <p>
            follow the drops and the process on{' '}
            <a href="https://www.instagram.com/chroma.graphic/" target="_blank" rel="noopener noreferrer">
              instagram
            </a>
            .
          </p>
          <p className="ai">
            i use ai to develop the site but <b>never</b> the t-shirt. i do not support generative artwork!
          </p>
        </div>
      </section>

      <Lightbox item={clusters.flatMap((c) => c.items).find((i) => i.id === lb) || null} onClose={() => setLb(null)} />

      <div className="foot fwhome">
        <p className="bridge">bridging the gap in taste between artist and audience.</p>
        <div className="fw">chroma</div>
      </div>
    </main>
  )
}
