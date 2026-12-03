// serwer. zero zależności, bo od zioła wystarczy
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { mkdirSync } from 'node:fs'
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
import { DatabaseSync } from 'node:sqlite'

const PORT = process.env.PORT || 3000
const ROOT = import.meta.dirname
const DATA = process.env.DATA_DIR || `${ROOT}/data`

const CAPACITY = 5000 // tyle wchodzi do bonga, mierzone na oko
const BURN = 60 // g na godzinę na łeb. płuca ze stali
const MAX_RATE = 45 // kto zjara więcej na sekundę ten kłamie albo nie żyje

mkdirSync(DATA, { recursive: true })
const db = new DatabaseSync(`${DATA}/bongo.db`)
db.exec(`
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, key TEXT UNIQUE, nick TEXT, salt TEXT, hash TEXT, best INTEGER DEFAULT 0, total INTEGER DEFAULT 0, seen INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user INTEGER, expires INTEGER);
CREATE TABLE IF NOT EXISTS gifts (id INTEGER PRIMARY KEY, user INTEGER, grams INTEGER, at INTEGER);
CREATE TABLE IF NOT EXISTS world (id INTEGER PRIMARY KEY, grams REAL, at INTEGER, ends INTEGER);
`)
db.prepare('INSERT OR IGNORE INTO world VALUES (1, ?, ?, 0)').run(CAPACITY * 0.6, Date.now())

const HOUR = 3600e3
const kdf = promisify(scrypt)
const sha = (s) => createHash('sha256').update(s).digest('hex')
const fail = (status, message) => Object.assign(new Error(message), { status })

// bongo się jara nawet jak nikt nie patrzy. kto jara? nie wiadomo
function world() {
  const now = Date.now()
  const w = db.prepare('SELECT * FROM world').get()
  const active = db.prepare('SELECT count(*) n FROM users WHERE seen > ?').get(now - 24 * HOUR).n
  const burn = BURN * Math.max(1, active)
  const grams = Math.max(0, w.grams - (burn * (now - w.at)) / HOUR)
  const ends = w.ends + (w.grams > 0 && grams === 0 ? 1 : 0)
  db.prepare('UPDATE world SET grams = ?, at = ?, ends = ?').run(grams, now, ends)
  return { pct: (grams / CAPACITY) * 100, hours: grams / burn, ends }
}

function state(user) {
  return {
    bong: world(),
    me: user ? { nick: user.nick, best: user.best, total: user.total } : null,
    top: db.prepare('SELECT nick, best, total FROM users WHERE total > 0 ORDER BY best DESC LIMIT 50').all(),
    gifts: db.prepare('SELECT nick, grams FROM gifts JOIN users ON users.id = gifts.user ORDER BY gifts.id DESC LIMIT 3').all(),
  }
}

const tries = new Map()
setInterval(() => tries.clear(), 10 * 60e3).unref()
function limit(key, max) {
  const n = (tries.get(key) ?? 0) + 1
  tries.set(key, n)
  if (n > max) throw fail(429, 'Za dużo prób. Zajaraj i wróć za 10 minut.')
}

const runs = new Map()
setInterval(() => { for (const [id, r] of runs) if (Date.now() - r.at > 2 * HOUR) runs.delete(id) }, 10 * 60e3).unref()

async function auth(body, ctx, register) {
  const nick = String(body.nick ?? '').normalize('NFKC').trim(), pass = String(body.pass ?? '')
  const key = nick.toLowerCase()
  if (!/^[\p{L}\p{N}_-]{2,16}$/u.test(nick)) throw fail(400, 'Nick: od 2 do 16 liter, cyfr, _ albo -.')
  if (pass.length < 6 || pass.length > 200) throw fail(400, 'Hasło musi mieć co najmniej 6 znaków.')
  limit(`ip ${ctx.ip}`, 60)
  limit(`nick ${key}`, 12)
  let user = db.prepare('SELECT * FROM users WHERE key = ?').get(key)
  if (register) {
    if (user) throw fail(409, 'Ten nick jest już zajęty.')
    const salt = randomBytes(16).toString('hex')
    const hash = (await kdf(pass, salt, 32)).toString('hex')
    const r = db.prepare('INSERT OR IGNORE INTO users (key, nick, salt, hash) VALUES (?, ?, ?, ?)').run(key, nick, salt, hash)
    if (!r.changes) throw fail(409, 'Ten nick jest już zajęty.')
    user = db.prepare('SELECT * FROM users WHERE key = ?').get(key)
  } else if (!user || !timingSafeEqual(await kdf(pass, user.salt, 32), Buffer.from(user.hash, 'hex'))) {
    throw fail(403, 'Zły nick albo hasło.')
  }
  const token = randomBytes(32).toString('hex')
  db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now())
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(sha(token), user.id, Date.now() + 90 * 24 * HOUR)
  ctx.cookie(token, 90 * 24 * 3600)
  return state(user)
}

const api = {
  'GET state': (_, ctx) => state(ctx.user),
  'GET teksty': async () => JSON.parse(await readFile(`${ROOT}/teksty.json`, 'utf8')),
  'POST login': (b, ctx) => auth(b, ctx, false),
  'POST register': (b, ctx) => auth(b, ctx, true),
  'POST logout': (_, ctx) => {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(sha(ctx.token))
    ctx.cookie('', 0)
    return state(null)
  },
  'POST start': () => {
    if (runs.size > 20000) runs.clear()
    const run = randomBytes(12).toString('hex')
    runs.set(run, { at: Date.now(), score: 0, paid: 0, user: null })
    return { run }
  },
  // płacimy tylko za nowe zioło, dwa razy tego samego nie sprzedasz, janusz
  'POST finish': (b, { user }) => {
    const r = runs.get(b.run), now = Date.now()
    if (!r) throw fail(410, 'Serwer nie pamięta tej gry. Za dużo zjarał.')
    if (!Number.isInteger(b.score) || b.score < r.score) throw fail(400, 'Dziwny wynik.')
    if (b.score > r.score) {
      if (b.score - r.score > 60 + Math.min(110, (now - r.at) / 1000) * MAX_RATE) throw fail(400, 'Nikt tyle nie zjara. Oszustwo zgłoszono do KGB.')
      r.score = b.score
      r.at = now
    }
    if (!user) throw fail(401, 'Zaloguj się, żeby dorzucić zioło.')
    if (r.user && r.user !== user.id) throw fail(403, 'To nie twoja gra.')
    r.user = user.id
    const added = r.score - r.paid
    r.paid = r.score
    if (added) {
      world()
      db.prepare('UPDATE world SET grams = min(?, grams + ?)').run(CAPACITY, added)
      db.prepare('UPDATE users SET best = max(best, ?), total = total + ?, seen = ? WHERE id = ?').run(r.score, added, now, user.id)
      db.prepare('INSERT INTO gifts (user, grams, at) VALUES (?, ?, ?)').run(user.id, added, now)
    }
    return { added, ...state(db.prepare('SELECT * FROM users WHERE id = ?').get(user.id)) }
  },
}

async function readBody(req) {
  if (!req.headers['content-type']?.startsWith('application/json')) throw fail(415, 'Tylko JSON.')
  let s = ''
  for await (const part of req) if ((s += part).length > 2000) throw fail(413, 'Za dużo tego.')
  try { return JSON.parse(s) ?? {} } catch { throw fail(400, 'Zepsuty JSON.') }
}

createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  const send = (status, type, data) => res.writeHead(status, { 'content-type': type, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }).end(data)
  try {
    if (!path.startsWith('/api/')) {
      if (path !== '/' && path !== '/index.html') return send(404, 'text/plain; charset=utf-8', 'Nie ma tu nic. Nawet zioła.')
      return send(200, 'text/html; charset=utf-8', await readFile(`${ROOT}/dist/index.html`))
    }
    const name = `${req.method} ${path.slice(5)}`
    if (!Object.hasOwn(api, name)) throw fail(404, 'Nie ma takiego adresu.')
    const token = /(?:^|; )bongo=(\w+)/.exec(req.headers.cookie ?? '')?.[1] ?? ''
    const ctx = {
      token, ip: (process.env.TRUST_PROXY && req.headers['x-real-ip']) || req.socket.remoteAddress,
      user: token && db.prepare('SELECT users.* FROM sessions JOIN users ON users.id = sessions.user WHERE token = ? AND expires > ?').get(sha(token), Date.now()),
      cookie: (v, age) => res.setHeader('set-cookie', `bongo=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`),
    }
    const body = req.method === 'POST' ? await readBody(req) : null
    send(200, 'application/json', JSON.stringify(await api[name](body, ctx)))
  } catch (e) {
    if (!e.status) console.error(e)
    send(e.status ?? 500, 'application/json', JSON.stringify({ error: e.status ? e.message : 'Serwer się zjarał.' }))
  }
}).listen(PORT, () => console.log(`Porno Bongo: http://localhost:${PORT}`))
