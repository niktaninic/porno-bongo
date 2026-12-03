// czysta logika. jedyna czysta rzecz w tym projekcie
import { T, pick } from './texts.js'

export const YEAR = 20 // rok ma 20 sekund, partia tak ustaliła
export const YEARS = 5
export const RAID = 2.6
const WARN = 2.4
const EVENTS = ['zima', 'inflacja', 'pochod', 'blackout', 'skarbowka']

export function createGame(plan = 1, score = 0, weed = 60) {
  return {
    plan, score, weed, love: 70, t: 0, w: 1280, h: 720, x: 640, vx: 0, dir: 1,
    items: [], pops: [], spawn: 0.4, hidden: false,
    star: 0, vodka: 0, sputnik: 0, combo: 0, comboT: 0,
    schedule: [null, ...EVENTS.toSorted(() => Math.random() - 0.5).slice(0, 3), 'cia'],
    year: 1, event: null, news: 0, heli: null,
    raid: { phase: 'none', t: 13, busted: false },
    mood: '', line: '', lineT: 0, over: null, endT: 0, events: [],
  }
}

export const lane = (g) => Math.min(g.w / 2 - 70, 430)
export const mult = (g) => Math.min(4, 1 + Math.floor(g.combo / 6))

const pop = (g, text, color) => g.pops.push({ x: g.x, y: g.h - 60, text, color, t: 0 })

function drop(g, kind, x, y, level) {
  g.items.push({ kind, x, y, v: (g.h / 720) * (230 + level * 16 + Math.random() * 70), a: Math.random() * 6 })
}

function randomKind(g) {
  const odds = { fine: 0.24, star: 0.04, vodka: 0.04, dollar: 0.04, sputnik: 0.03 }
  if (g.event === 'pochod') odds.star = 0.12
  if (g.event === 'skarbowka') odds.fine = 0.36
  let n = Math.random()
  for (const k in odds) if ((n -= odds[k]) < 0) return k
  return 'weed'
}

function grab(g, kind) {
  const inf = g.event === 'inflacja' ? 2 : 1
  g.events.push(kind)
  if (kind === 'weed') {
    g.combo++
    g.comboT = 3.5
    const n = 5 * mult(g) * inf
    g.weed = Math.min(100, g.weed + 13)
    g.score += n
    pop(g, `+${n} g`, '#2f7d32')
  }
  if (kind === 'fine') { g.weed = Math.max(0, g.weed - 15); g.combo = 0; pop(g, T.napisy.mandat, '#24507a') }
  if (kind === 'star') { g.star = 5; g.score += 20 * inf; pop(g, T.napisy.gwiazda, '#c8201f') }
  if (kind === 'vodka') { g.vodka = 4; g.love = Math.min(100, g.love + 25); pop(g, T.napisy.wodka, '#24507a') }
  if (kind === 'dollar') { g.score += 50 * inf; g.love -= 20; pop(g, `+${50 * inf} g. ${T.napisy.dolar}`, '#2f7d32') }
  if (kind === 'sputnik') { g.sputnik = 6; pop(g, T.napisy.sputnik, '#c8201f') }
}

export function step(g, dt, input) {
  for (const p of g.pops) p.t += dt
  g.pops = g.pops.filter((p) => p.t < 1.2)
  if (g.over) { g.endT += dt; return }

  g.t += dt
  const y = Math.min(YEARS, Math.floor(g.t / YEAR) + 1)
  const level = y - 1 + (g.plan - 1) * 3
  const mid = g.w / 2
  g.news = Math.max(0, g.news - dt)
  if (y !== g.year) {
    g.year = y
    g.event = g.schedule[y - 1]
    g.news = 3.5
    g.events.push('news')
    if (g.event === 'cia') g.heli = { x: -120, t: 2.5 }
  }
  for (const k of ['star', 'vodka', 'sputnik', 'comboT']) g[k] = Math.max(0, g[k] - dt)
  if (!g.comboT) g.combo = 0

  // chodzenie. po wódce w drugą stronę, zimą na ryj
  const drunk = g.vodka > 0
  let v = ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * (drunk ? -720 : 720)
  if (!v && input.target != null) {
    const to = (drunk ? g.w - input.target : input.target) - g.x
    v = Math.max(-720, Math.min(720, g.event === 'zima' ? to * 5 : to / dt))
  }
  g.vx = g.event === 'zima' ? g.vx + (v - g.vx) * Math.min(1, 4 * dt) : v
  if (Math.abs(g.vx) > 40) g.dir = Math.sign(g.vx)
  g.x = Math.max(mid - lane(g), Math.min(mid + lane(g), g.x + g.vx * dt))
  g.hidden = !!input.hide

  // psy
  const r = g.raid
  if (r.phase !== 'none' || !g.news) r.t -= dt
  if (r.phase === 'active' && !g.hidden && !r.busted && r.t < RAID - 0.25) {
    r.busted = true
    g.weed = 0
    g.combo = 0
    g.events.push('bust')
  }
  if (r.t <= 0) {
    if (r.phase === 'none') { r.phase = 'warn'; r.t = WARN; g.events.push('siren') }
    else if (r.phase === 'warn') { r.phase = 'active'; r.t = RAID; r.busted = false }
    else { r.phase = 'none'; r.t = Math.max(7, 14 - level) + Math.random() * 4 }
  }

  // cia. wolność, demokracja, mandat w łeb
  if (g.heli) {
    g.heli.x += Math.max(-230 * dt, Math.min(230 * dt, g.x - g.heli.x))
    g.heli.t -= dt
    if (g.heli.t <= 0) { g.heli.t = 1.7; drop(g, 'fine', g.heli.x, 90, level) }
  }

  // z nieba leci towar, nie pytaj skąd
  g.spawn -= dt
  if (g.spawn <= 0) {
    g.spawn = Math.max(0.36, 0.66 - level * 0.035)
    drop(g, randomKind(g), mid + (Math.random() * 2 - 1) * lane(g), -40, level)
  }
  for (const i of g.items) {
    i.y += i.v * dt
    i.a += dt * 1.6
    if (g.sputnik && i.kind === 'weed' && i.y > g.h * 0.2) i.x += (g.x - i.x) * Math.min(1, 3 * dt)
    if (g.hidden || i.y < g.h - 245 || i.y > g.h - 70 || Math.abs(i.x - g.x) > 70) continue
    i.hit = true
    grab(g, i.kind)
  }
  g.items = g.items.filter((i) => !i.hit && i.y < g.h + 50)

  // CAŁA FABUŁA. jest zioło = miłość, nie ma = wypierdalaj
  if (g.star) g.weed = Math.min(100, g.weed + 8 * dt)
  else g.weed = Math.max(0, g.weed - (10 + level * 0.8) * (g.event === 'inflacja' ? 1.25 : 1) * dt)
  const mood = g.hidden ? 'hide' : g.weed > 0 ? 'warm' : 'cold'
  g.love += { warm: 6, hide: -7, cold: -(13 + level) }[mood] * dt
  g.love = Math.max(0, Math.min(100, g.love))
  g.lineT -= dt
  if (mood !== g.mood || g.lineT <= 0) {
    g.mood = mood
    g.line = pick({ warm: T.shiroKocha, hide: T.shiroNieWidzi, cold: T.shiroNieKocha }[mood])
    g.lineT = 4.5
  }

  if (g.love <= 0) { g.over = 'lost'; g.events.push('boom') }
  else if (g.t >= YEAR * YEARS) { g.over = 'won'; g.events.push('won') }
}
