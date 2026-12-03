import shiroUrl from './assets/shiro.png'
import coldUrl from './assets/shiro-cold.png'
import bongUrl from './assets/bong.png'
import hanmaUrl from './assets/hanma.svg'
import { YEARS, YEAR, RAID, mult } from './game.js'
import { T } from './texts.js'

const load = (src) => Object.assign(new Image(), { src })
const img = { shiro: load(shiroUrl), cold: load(coldUrl), bong: load(bongUrl), hanma: load(hanmaUrl) }
const INK = '#171113', RED = '#c8201f', CREAM = '#f3e3c3', PINK = '#f277ab', GREEN = '#3f9a3c'
const FONT = (n) => `${n}px "Russo One", sans-serif`
const calm = matchMedia('(prefers-reduced-motion: reduce)')

function text(c, s, x, y, size, fill, stroke, max) {
  c.font = FONT(size)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = size / 4; c.strokeText(s, x, y, max) }
  c.fillStyle = fill
  c.fillText(s, x, y, max)
}

function star(c, r) {
  c.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.4 : r
    c.lineTo(Math.cos(a) * q, Math.sin(a) * q)
  }
  c.closePath()
}

function heart(c, x, y, s) {
  c.beginPath()
  c.moveTo(x, y + s)
  c.bezierCurveTo(x - s * 1.8, y - s * 0.2, x - s * 0.8, y - s * 1.4, x, y - s * 0.4)
  c.bezierCurveTo(x + s * 0.8, y - s * 1.4, x + s * 1.8, y - s * 0.2, x, y + s)
}

function leaf(c, s) {
  c.fillStyle = GREEN
  c.strokeStyle = INK
  c.lineWidth = 3
  for (const [a, l] of [[-1.9, 0.5], [1.9, 0.5], [-1.2, 0.8], [1.2, 0.8], [-0.6, 0.95], [0.6, 0.95], [0, 1.1]]) {
    c.save()
    c.rotate(a)
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(-s * 0.3, -s * l * 0.5, 0, -s * l)
    c.quadraticCurveTo(s * 0.3, -s * l * 0.5, 0, 0)
    c.stroke()
    c.fill()
    c.restore()
  }
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, s * 0.6); c.stroke()
}

function item(c, i) {
  c.save()
  c.translate(i.x, i.y)
  c.rotate(Math.sin(i.a) * 0.35)
  c.lineWidth = 3
  c.strokeStyle = INK
  if (i.kind === 'weed') leaf(c, 36)
  if (i.kind === 'star') { star(c, 34); c.fillStyle = '#f5c330'; c.fill(); c.stroke() }
  if (i.kind === 'fine') {
    c.fillStyle = '#bfdcf2'
    c.fillRect(-34, -22, 68, 44)
    c.strokeRect(-34, -22, 68, 44)
    text(c, T.spada.mandat, 0, 1, 14, '#153a5c', null, 60)
  }
  if (i.kind === 'vodka') {
    c.fillStyle = '#e8f6ff'
    c.beginPath(); c.roundRect(-14, -14, 28, 50, 5); c.fill(); c.stroke()
    c.fillRect(-6, -34, 12, 20); c.strokeRect(-6, -34, 12, 20)
    c.fillStyle = RED; c.fillRect(-8, -42, 16, 10); c.fillRect(-13, 2, 26, 17)
    text(c, '40%', 0, 11, 11, '#fff')
  }
  if (i.kind === 'dollar') {
    c.fillStyle = '#8fce7e'
    c.fillRect(-36, -20, 72, 40); c.strokeRect(-36, -20, 72, 40)
    text(c, '$', 0, 1, 30, '#14451a')
  }
  if (i.kind === 'sputnik') {
    for (const a of [-0.9, -0.3, 0.3, 0.9]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(a) * 46, -Math.cos(a) * 46); c.stroke() }
    c.beginPath(); c.arc(0, 8, 20, 0, 7); c.fillStyle = '#d5d9de'; c.fill(); c.stroke()
    c.save(); c.translate(0, 8); star(c, 11); c.fillStyle = RED; c.fill(); c.restore()
  }
  c.restore()
}

function scenery(c, g, warm, t) {
  const { w, h } = g, sy = 205
  c.fillStyle = warm ? CREAM : '#b9b2a6'
  c.fillRect(0, 0, w, h)
  c.fillStyle = g.love < 30 ? '#8d1514' : RED
  const R = w + h, spin = calm.matches ? 0 : t * 0.04
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + spin
    c.beginPath()
    c.moveTo(w / 2, sy)
    c.lineTo(w / 2 + Math.cos(a) * R, sy + Math.sin(a) * R)
    c.lineTo(w / 2 + Math.cos(a + 0.22) * R, sy + Math.sin(a + 0.22) * R)
    c.fill()
  }
  // bloki, 40 metrów na 9 osób
  const base = h - 40
  for (let i = -1, x = -30; x < w; i++) {
    const bw = 110 + ((i * 53 + 106) % 70), bh = 90 + ((i * 97 + 194) % 110)
    c.fillStyle = INK
    c.fillRect(x, base - bh, bw, bh)
    for (let a = x + 14; a < x + bw - 16; a += 24)
      for (let b = base - bh + 14; b < base - 16; b += 26) {
        c.fillStyle = (Math.round(a * 7 + b * 13) % 5) < 2 ? '#e9a93a' : '#3a2c2f'
        c.fillRect(a, b, 11, 13)
      }
    x += bw + 8
  }
  c.fillStyle = '#4a1012'
  c.fillRect(0, base, w, 40)
}

function shiro(c, g, warm) {
  const x = g.w / 2, y = 205, r = 150
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = warm ? '#f9c5da' : '#8f8a88'; c.fill()
  c.lineWidth = 20; c.strokeStyle = INK; c.stroke()
  c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + (g.love / 100) * Math.PI * 2)
  c.lineWidth = 12; c.strokeStyle = g.love < 30 ? '#ffcf3a' : PINK; c.stroke()
  const H = 262, W = H * (500 / 686), L = x - W / 2, T = y - 118
  c.drawImage(warm ? img.shiro : img.cold, L, T, W, H)
  if (warm) {
    c.fillStyle = 'rgba(242,80,130,.4)'
    for (const u of [0.33, 0.67]) { c.beginPath(); c.ellipse(L + W * u, T + H * 0.62, 15, 8, 0, 0, 7); c.fill() }
    if (g.love > 75) for (const [u, v] of [[0.375, 0.52], [0.657, 0.515]]) {
      heart(c, L + W * u, T + H * v, 8)
      c.fillStyle = '#ff3d86'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke()
    }
  }
}

function player(c, g, t) {
  const { x, h } = g, base = h - 22
  c.save()
  c.translate(x, base)
  c.scale(g.dir, 1)
  c.drawImage(img.hanma, -100, -205, 154, 205)
  if (g.hidden) {
    c.fillStyle = '#b98a52'; c.strokeStyle = INK; c.lineWidth = 4
    c.fillRect(0, -112, 100, 112); c.strokeRect(0, -112, 100, 112)
    c.scale(g.dir, 1)
    text(c, T.spada.kapusta, 50 * g.dir, -56, 17, INK, null, 90)
  } else {
    c.drawImage(img.bong, 18, -196, 59, 195)
    if (g.weed > 0) {
      c.save(); c.translate(25, -104); leaf(c, 17); c.restore()
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.5 + i / 4) % 1
        c.fillStyle = `rgba(255,255,255,${0.75 * (1 - p)})`
        c.beginPath(); c.arc(53 + Math.sin(p * 6 + i) * 9, -200 - p * 60, 7 + p * 14, 0, 7); c.fill()
      }
    }
  }
  c.restore()
  // pasek zioła, najważniejszy organ hanmy
  const y = base - 246
  c.fillStyle = INK; c.fillRect(x - 74, y, 148, 24)
  c.fillStyle = g.weed < 25 ? '#ffcf3a' : '#63c35b'; c.fillRect(x - 70, y + 4, 1.4 * g.weed, 16)
  text(c, g.weed > 0 ? 'ZIOŁO' : 'BRAK ZIOŁA!', x, y + 13, 14, '#fff', INK)
}

function militia(c, g) {
  const r = g.raid
  if (r.phase === 'active') {
    const p = 1 - r.t / RAID, x = g.w + 120 - p * (g.w + 340), y = g.h - 130
    c.fillStyle = 'rgba(255,245,170,.45)'
    c.beginPath(); c.moveTo(x, y + 50); c.lineTo(x - 330, y - 30); c.lineTo(x - 330, y + 110); c.fill()
    c.fillStyle = '#3c78a8'; c.strokeStyle = INK; c.lineWidth = 5
    c.beginPath(); c.roundRect(x, y, 190, 90, [34, 10, 6, 6]); c.fill(); c.stroke()
    c.fillStyle = '#fff'; c.fillRect(x + 3, y + 46, 184, 22)
    text(c, T.spada.milicja, x + 100, y + 58, 19, INK, null, 170)
    c.fillStyle = '#cfe8f5'; c.fillRect(x + 18, y + 14, 42, 26)
    c.fillStyle = Math.floor(g.t * 6) % 2 ? '#2a6cff' : '#9cc4ff'; c.fillRect(x + 70, y - 16, 34, 15)
    c.fillStyle = INK
    for (const d of [42, 148]) { c.beginPath(); c.arc(x + d, y + 92, 18, 0, 7); c.fill() }
  }
  if (r.phase !== 'none') {
    const y = 395
    c.fillStyle = '#173e66'; c.fillRect(0, y - 38, g.w, 76)
    const s = r.phase === 'warn' ? T.napisy.ostrzezenie.replace('{s}', Math.ceil(r.t)) : r.busted ? T.napisy.konfiskata : g.hidden ? T.napisy.schowane : T.napisy.chowaj
    text(c, s, g.w / 2, y, 32, '#fff', null, g.w - 30)
  }
}

function hud(c, g) {
  const n = YEARS, bw = Math.min(46, (g.w - 150) / n), x0 = 18
  for (let i = 0; i < n; i++) {
    const f = Math.max(0, Math.min(1, g.t / YEAR - i))
    c.fillStyle = INK; c.fillRect(x0 + i * bw, 18, bw - 4, 16)
    c.fillStyle = '#ffcf3a'; c.fillRect(x0 + i * bw + 3, 21, (bw - 10) * f, 10)
  }
  c.textAlign = 'left'; c.textBaseline = 'top'; c.font = FONT(19); c.lineWidth = 6; c.strokeStyle = INK; c.lineJoin = 'round'
  for (const [s, y] of [[`Rok ${g.year} z ${n}`, 42], [`${g.score} g${mult(g) > 1 ? `  x${mult(g)}` : ''}`, 68]]) {
    c.strokeText(s, x0, y); c.fillStyle = '#fff'; c.fillText(s, x0, y)
  }
}

function heli(c, g, t) {
  c.save()
  c.translate(g.heli.x, 70)
  c.fillStyle = '#39443a'; c.strokeStyle = INK; c.lineWidth = 4
  c.fillRect(40, -8, 80, 12); c.strokeRect(40, -8, 80, 12)
  c.beginPath(); c.ellipse(0, 0, 58, 30, 0, 0, 7); c.fill(); c.stroke()
  const r = 80 * Math.abs(Math.cos(t * 18)) + 12
  c.beginPath(); c.moveTo(0, -30); c.lineTo(0, -42); c.moveTo(-r, -42); c.lineTo(r, -42); c.stroke()
  text(c, T.spada.smiglowiec, 0, 2, 24, '#fff', null, 100)
  c.restore()
}

function weather(c, g, t) {
  if (g.event === 'zima') {
    c.fillStyle = '#fff'
    for (let i = 0; i < 70; i++) {
      c.beginPath()
      c.arc((i * 137 + Math.sin(t + i) * 30) % g.w, (i * 89 + t * (60 + (i % 5) * 20)) % g.h, 2 + (i % 4), 0, 7)
      c.fill()
    }
  }
  if (g.event === 'blackout') {
    const d = c.createRadialGradient(g.x, g.h - 190, 130, g.x, g.h - 190, 430)
    d.addColorStop(0, 'rgba(12,6,12,0)'); d.addColorStop(1, 'rgba(12,6,12,.93)')
    c.fillStyle = d; c.fillRect(0, 0, g.w, g.h)
  }
}

function news(c, g) {
  const [head, sub] = T.wydarzenia[g.event] ?? ['', '']
  const w = Math.min(g.w - 16, 700)
  c.fillStyle = '#fffaf0'; c.strokeStyle = INK; c.lineWidth = 5
  c.fillRect(g.w / 2 - w / 2, 362, w, 84); c.strokeRect(g.w / 2 - w / 2, 362, w, 84)
  text(c, head, g.w / 2, 390, 29, RED, null, w - 24)
  text(c, sub, g.w / 2, 424, 17, INK, null, w - 24)
}

function nuke(c, g) {
  const t = g.endT, x = g.w / 2, b = g.h - 40, k = Math.min(1, t / 1.8)
  c.fillStyle = `rgba(255,120,20,${k * 0.75})`; c.fillRect(0, 0, g.w, g.h)
  const s = 40 + k * 190, top = b - k * (g.h * 0.6)
  for (const [m, col] of [[1, '#4a1012'], [0.8, RED], [0.55, '#ffcf3a']]) {
    c.fillStyle = col
    c.beginPath(); c.moveTo(x - s * 0.7 * m, b); c.quadraticCurveTo(x - s * 0.1, b - 80, x - s * 0.25 * m, top)
    c.lineTo(x + s * 0.25 * m, top); c.quadraticCurveTo(x + s * 0.1, b - 80, x + s * 0.7 * m, b); c.fill()
    for (const [u, v, q] of [[-0.75, 0.1, 0.5], [0.75, 0.1, 0.5], [-0.35, -0.3, 0.6], [0.35, -0.3, 0.6], [0, 0, 0.65]]) {
      c.beginPath(); c.arc(x + u * s * m, top + v * s * m, q * s * m, 0, 7); c.fill()
    }
  }
  if (!calm.matches && t < 0.5) { c.fillStyle = `rgba(255,255,255,${1 - t * 2})`; c.fillRect(0, 0, g.w, g.h) }
}

function popText(c, g, p) {
  c.font = FONT(25)
  const half = Math.min(g.w - 20, c.measureText(p.text).width) / 2 + 8
  text(c, p.text, Math.max(half, Math.min(g.w - half, p.x)), p.y - 20 - p.t * 60, 25, p.color, CREAM, g.w - 20)
}

export function draw(c, g, t, playing) {
  const warm = g.weed > 0 && !g.hidden
  scenery(c, g, warm, t)
  if (!playing) return
  shiro(c, g, warm)
  if (g.raid.phase === 'none' && !g.over && !g.news) {
    c.font = FONT(21)
    const tw = Math.min(g.w - 24, c.measureText(g.line).width + 36)
    c.fillStyle = warm ? PINK : INK; c.fillRect(g.w / 2 - tw / 2, 373, tw, 44)
    text(c, g.line, g.w / 2, 396, 21, warm ? INK : '#fff', null, tw - 20)
  }
  if (g.over !== 'lost') player(c, g, t)
  if (g.over !== 'lost') militia(c, g)
  g.items.forEach((i) => item(c, i))
  if (g.heli) heli(c, g, t)
  if (!g.over) weather(c, g, t)
  if (g.news && !g.over) news(c, g)
  for (const p of g.pops) { c.globalAlpha = Math.max(0, 1 - (p.t / 1.2) ** 3); popText(c, g, p); c.globalAlpha = 1 }
  if (g.over === 'lost') nuke(c, g)
  hud(c, g)
}
