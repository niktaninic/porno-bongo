let ac
// skąd hz, dokąd hz, ile trwa, kiedy, jak bardzo boli
const FX = {
  weed: [[180, 420, 0.09, 0, 'sine'], [240, 560, 0.09, 0.08, 'sine']],
  fine: [[200, 90, 0.2, 0, 'square']],
  star: [[392, 392, 0.12, 0, 'triangle'], [523, 523, 0.12, 0.12, 'triangle'], [659, 659, 0.25, 0.24, 'triangle']],
  vodka: [[500, 200, 0.3, 0, 'sine'], [350, 120, 0.4, 0.2, 'sine']],
  dollar: [[988, 988, 0.08, 0, 'square'], [1319, 1319, 0.25, 0.08, 'square']],
  sputnik: [0, 1, 2].map((i) => [1400, 1400, 0.1, i * 0.2, 'sine']),
  news: [[262, 262, 0.15, 0, 'sawtooth'], [349, 349, 0.3, 0.15, 'sawtooth']],
  siren: [0, 1, 2].flatMap((i) => [[600, 900, 0.35, i * 0.7, 'triangle'], [900, 600, 0.35, i * 0.7 + 0.35, 'triangle']]),
  bust: [[300, 60, 0.5, 0, 'sawtooth']],
  boom: [[120, 25, 2, 0, 'sawtooth'], [70, 20, 2.4, 0, 'square']],
  won: [392, 523, 659, 784].map((f, i) => [f, f, 0.22, i * 0.16, 'triangle']),
}
export function unlock() {
  ac ??= new AudioContext()
  ac.resume()
}
export function play(name) {
  if (!ac) return
  for (const [a, b, d, at, type] of FX[name] ?? []) {
    const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at
    o.type = type
    o.frequency.setValueAtTime(a, t)
    o.frequency.exponentialRampToValueAtTime(b, t + d)
    v.gain.setValueAtTime(0.09, t)
    v.gain.exponentialRampToValueAtTime(0.001, t + d)
    o.connect(v).connect(ac.destination)
    o.start(t)
    o.stop(t + d)
  }
}
