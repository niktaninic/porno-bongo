import { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/russo-one/latin-400.css'
import '@fontsource/russo-one/latin-ext-400.css'
import './style.css'
import { createGame, step } from './game.js'
import { draw } from './draw.js'
import { play, unlock } from './sound.js'
import { api } from './api.js'
import { T, loadLive, pick, rank } from './texts.js'
import { SharedBong, BongStatus, Login, Ranking, Rules } from './panels.jsx'
import hanma from './assets/hanma.svg'
import shiro from './assets/shiro.png'
import sketchCold from './assets/sketch-cold.png'
import sketchHappy from './assets/sketch-happy.png'

const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'hide', ArrowDown: 'hide', KeyS: 'hide' }
const readBest = () => { try { return +localStorage.getItem('bongo-best') || 0 } catch { return 0 } }
const saveBest = (n) => { try { localStorage.setItem('bongo-best', n) } catch { /* szpieg w trybie incognito */ } }

function App() {
  const canvas = useRef(null)
  const game = useRef(createGame())
  if (import.meta.env.DEV) window.__game = game
  const input = useRef({})
  const muted = useRef(false)
  const [mute, setMute] = useState(false)
  const [screen, setScreen] = useState('menu')
  const [best, setBest] = useState(readBest)

  const [net, setNet] = useState(null) // null = serwer w gułagu
  const [tab, setTab] = useState('home')
  const [gift, setGift] = useState(null)
  const [epitaph, setEpitaph] = useState('')
  const run = useRef(null)

  const refresh = useCallback(() => {
    if (location.protocol !== 'file:') api('state').then(setNet, () => setNet(null))
  }, [])
  useEffect(() => {
    if (screen === 'play') return
    refresh()
    const id = setInterval(refresh, 15000)
    return () => clearInterval(id)
  }, [screen, refresh])

  // oddaj zioło państwu
  const donate = useCallback(async () => {
    if (!run.current) return
    try {
      const { run: id } = await run.current
      const res = await api('finish', { run: id, score: game.current.score })
      setNet(res)
      setGift({ text: `Do wspólnego bonga wpadło ${res.added} g.` })
    } catch (e) {
      setGift(e.status === 401 ? { login: true } : { text: e.status ? e.message : 'Serwer nie odpowiada, zioło przepadło.' })
    }
  }, [])

  const start = useCallback((next) => {
    unlock()
    const g = game.current
    const weed = net ? 45 + net.bong.pct * 0.25 : 60 // komunizm działa (sprawdzone na 1 bongu)
    game.current = next ? createGame(g.plan + 1, g.score, weed) : createGame(1, 0, weed)
    if (!next) {
      run.current = net && api('start', {})
      run.current?.catch(() => {}) // cicho tam, pokrzyczysz na końcu
    }
    setGift(null)
    game.current.x = g.w / 2
    input.current = {}
    setScreen('play')
  }, [net])

  useEffect(() => {
    const el = canvas.current, c = el.getContext('2d')
    let raf, last = performance.now(), scale = 1
    const resize = () => {
      const dpr = Math.min(2, devicePixelRatio || 1), ratio = el.clientWidth / el.clientHeight
      const w = Math.max(440, 720 * ratio)
      el.width = el.clientWidth * dpr
      el.height = el.clientHeight * dpr
      scale = el.width / w
      Object.assign(game.current, { w, h: w / ratio })
    }
    const frame = (now) => {
      const dt = Math.min(0.04, (now - last) / 1000), g = game.current
      last = now
      g.w = el.width / scale
      g.h = el.height / scale
      if (screen === 'play') {
        step(g, dt, input.current)
        for (const e of g.events.splice(0)) if (!muted.current) play(e)
        if (g.over && !g.done && g.endT > (g.over === 'lost' ? 2.4 : 0.8)) {
          if (g.score > readBest()) { saveBest(g.score); setBest(g.score) }
          g.done = true
          setEpitaph(pick(g.over === 'lost' ? T.przegrana : T.wygrana))
          setScreen(g.over)
          donate()
        }
      }
      c.setTransform(scale, 0, 0, scale, 0, 0)
      draw(c, g, now / 1000, screen !== 'menu')
      raf = requestAnimationFrame(frame)
    }
    resize()
    addEventListener('resize', resize)
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize) }
  }, [screen, donate])

  useEffect(() => {
    if (screen !== 'play') return
    const key = (e) => {
      const k = KEYS[e.code]
      if (!k) return
      e.preventDefault()
      input.current[k] = e.type === 'keydown'
      if (k !== 'hide') input.current.target = null
    }
    const clear = () => { input.current = {} }
    addEventListener('keydown', key)
    addEventListener('keyup', key)
    addEventListener('blur', clear)
    return () => { removeEventListener('keydown', key); removeEventListener('keyup', key); removeEventListener('blur', clear) }
  }, [screen])

  const aim = (e) => {
    if (e.type === 'pointermove' && e.pointerType !== 'mouse' && !e.buttons) return
    input.current.target = (e.clientX / innerWidth) * game.current.w
  }
  const hide = (on) => (e) => { e.preventDefault(); input.current.hide = on }
  const g = game.current

  return (
    <>
      <canvas ref={canvas} onPointerDown={aim} onPointerMove={aim} aria-label="Plansza gry Porno Bongo" />
      <button className="mute" onClick={(e) => { muted.current = !mute; setMute(!mute); e.currentTarget.blur() }}>
        {mute ? 'Włącz dźwięk' : 'Wycisz'}
      </button>
      {screen === 'play' && (
        <button className="hide" onPointerDown={hide(true)} onPointerUp={hide(false)} onPointerCancel={hide(false)}
          onPointerLeave={hide(false)} onContextMenu={(e) => e.preventDefault()}>Schowaj bongo</button>
      )}
      {screen === 'menu' && (
        <main className="menu">
          <h1>{T.tytul.map((w) => <span key={w}>{w}</span>)}</h1>
          <div className="cast"><img src={hanma} alt="" /><SharedBong bong={net?.bong} /><img src={shiro} alt="" /></div>
          <div className="brief">
            <nav className="row">
              {[['home', 'Gra'], ['rules', 'Zasady'], ...(net ? [['rank', 'Ranking'], ['me', net.me?.nick ?? 'Konto']] : [])].map(([k, label]) => (
                <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{label}</button>
              ))}
            </nav>
            {(tab === 'home' || !net && tab !== 'rules') && <p>{T.opis}</p>}
            {tab === 'home' && net && <BongStatus net={net} />}
            {tab === 'rules' && <Rules />}
            {tab === 'rank' && net && <Ranking net={net} />}
            {tab === 'me' && net && (net.me ? (
              <>
                <p>{rank(net.me.total)}. Rekord {net.me.best} g, dorzucone {net.me.total} g.</p>
                <div className="row"><button onClick={() => api('logout', {}).then(setNet, refresh)}>Wyloguj się</button></div>
              </>
            ) : <Login onDone={(s) => { setNet(s); setTab('home') }} />)}
            {tab !== 'me' && <button className="go" onClick={() => start(false)}>{T.start}</button>}
            {!net && best > 0 && <p className="best">Rekord: {best} g</p>}
          </div>
        </main>
      )}
      {(screen === 'lost' || screen === 'won') && (
        <main className="end">
          <img src={screen === 'lost' ? sketchCold : sketchHappy} alt="" />
          <div>
            <h2>{screen === 'lost' ? 'Koniec świata' : 'Plan wykonany'}</h2>
            <p>{epitaph}</p>
            <p className="score">{g.score} g <small>rekord: {best} g</small></p>
            {gift?.text && <p className="gift">{gift.text}</p>}
            {gift?.login && (
              <div className="gift"><p>Zaloguj się, a {g.score} g trafi do wspólnego bonga i rankingu.</p><Login onDone={(s) => { setNet(s); donate() }} /></div>
            )}
            <button className="go" onClick={() => start(screen === 'won')}>{screen === 'won' ? 'Następna pięciolatka' : 'Nabij jeszcze raz'}</button>
            <div className="row"><button onClick={() => { game.current = createGame(); setTab(net ? 'rank' : 'home'); setScreen('menu') }}>{net ? 'Ranking' : 'Menu'}</button></div>
          </div>
        </main>
      )}
    </>
  )
}

await loadLive()
document.title = T.tytul.join(' ')
createRoot(document.getElementById('root')).render(<App />)
