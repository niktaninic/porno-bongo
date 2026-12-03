import { useState } from 'react'
import { api } from './api.js'
import { T, rank } from './texts.js'
import bong from './assets/bong.png'

export function SharedBong({ bong: b }) {
  const pct = b ? b.pct : 100
  return (
    <div className="shared">
      <img src={bong} alt="" className="empty" />
      <img src={bong} alt="" style={{ clipPath: `inset(${100 - pct}% 0 0 0)` }} />
      {b && <strong>{Math.ceil(pct)}%</strong>}
    </div>
  )
}

const left = (h) => (h >= 48 ? `${Math.floor(h / 24)} dni` : h >= 1 ? `${Math.floor(h)} godz.` : `${Math.ceil(h * 60)} min`)

export function BongStatus({ net }) {
  const { bong: b, gifts } = net
  return (
    <div className="status">
      <b>Wspólne bongo: {b.pct > 0 ? `starczy na ${left(b.hours)}` : 'puste'}</b>
      <p>{b.pct > 0 ? T.wspolneBongo.zyje : T.wspolneBongo.martwe}</p>
      <p>Końców świata: {b.ends}.{gifts.length > 0 && ` Ostatnio: ${gifts.map((x) => `${x.nick} +${x.grams} g`).join(', ')}.`}</p>
    </div>
  )
}

export function Login({ onDone }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const mode = e.nativeEvent.submitter?.value || 'login'
    setBusy(true)
    setError('')
    try { onDone(await api(mode, { nick: f.get('nick'), pass: f.get('pass') })) }
    catch (err) { setError(err.status ? err.message : 'Serwer nie odpowiada.'); setBusy(false) }
  }
  return (
    <form className="login" onSubmit={submit}>
      <label>Nick<input name="nick" autoComplete="username" maxLength={16} required /></label>
      <label>Hasło<input name="pass" type="password" autoComplete="current-password" minLength={6} required /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        <button value="login" disabled={busy}>Zaloguj się</button>
        <button value="register" disabled={busy}>Załóż konto</button>
      </div>
      <small>Hasła nie da się odzyskać. Nie używaj tego samego co do banku.</small>
    </form>
  )
}

export function Ranking({ net }) {
  const [by, setBy] = useState('best')
  if (!net.top.length) return <p>Nikt jeszcze nic nie dorzucił. Bądź pierwszym ćpunem Republiki.</p>
  return (
    <div className="scroll">
      <table>
        <thead><tr><th>Nr</th><th>Towarzysz</th>
          {[['best', 'Rekord'], ['total', 'Dorzucił']].map(([k, s]) => (
            <th key={k} aria-sort={by === k ? 'descending' : undefined}><button onClick={() => setBy(k)}>{s}</button></th>
          ))}</tr></thead>
        <tbody>{net.top.toSorted((a, b) => b[by] - a[by]).map((u, i) => (
          <tr key={u.nick} className={u.nick === net.me?.nick ? 'me' : ''}>
            <td>{i + 1}</td><td>{u.nick}<small>{rank(u.total)}</small></td><td>{u.best} g</td><td>{u.total} g</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}

export const Rules = () => (
  <ul>
    <li><b>Ruch:</b> strzałki, A/D, mysz albo palec</li>
    <li><b>Milicja:</b> trzymaj spację (na telefonie przycisk)</li>
    <li><b>Liść:</b> zioło. Seria liści mnoży gramy</li>
    <li><b>Gwiazda:</b> bongo samo się napełnia</li>
    <li><b>Wódka:</b> więcej miłości, sterowanie na odwrót</li>
    <li><b>Dolar:</b> dużo gramów, ale Shiro się brzydzi</li>
    <li><b>Sputnik:</b> ściąga liście do ciebie</li>
    <li><b>Mandat:</b> zabiera zioło i serię</li>
    <li><b>Co rok</b> nowe wydarzenie, w piątym wpada CIA</li>
  </ul>
)
