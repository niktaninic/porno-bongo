import base from '../teksty.json' with { type: 'json' }

// żarty. świeże z serwera, a jak serwer leży to czerstwe z builda
export const T = { ...base }
export async function loadLive() {
  if (location.protocol === 'file:') return
  try {
    const r = await fetch('/api/teksty', { signal: AbortSignal.timeout(2500) })
    if (r.ok) Object.assign(T, await r.json())
  } catch { /* trudno, jemy czerstwe */ }
}
export const pick = (a) => (a?.length ? a[Math.floor(Math.random() * a.length)] : '')
export const rank = (total) => T.rangi.filter(([min]) => total >= min).at(-1)?.[1] ?? ''
