// Tiny Web Audio sound design: a low ambient bed + a soft interaction click.
// No audio assets, no autoplay: everything starts from a user gesture.

let ctx: AudioContext | null = null
let master: GainNode | null = null
let ambient: { gain: GainNode; oscs: OscillatorNode[] } | null = null
let on = false

function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!ctx) {
    ctx = new Ctor()
    master = ctx.createGain()
    master.gain.value = 0.7
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export function ambientOn() {
  return on
}

export function startAmbient() {
  const c = ac()
  if (!c) return
  if (ambient) {
    on = true
    return
  }

  const gain = c.createGain()
  gain.gain.setValueAtTime(0.0001, c.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.021, c.currentTime + 2.2)

  const filter = c.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 340
  filter.Q.value = 0.7

  const o1 = c.createOscillator()
  o1.type = 'sine'
  o1.frequency.value = 55
  const o2 = c.createOscillator()
  o2.type = 'triangle'
  o2.frequency.value = 82.41
  const o3 = c.createOscillator()
  o3.type = 'sine'
  o3.frequency.value = 110
  const g3 = c.createGain()
  g3.gain.value = 0.22

  o1.connect(filter)
  o2.connect(filter)
  o3.connect(g3)
  g3.connect(filter)
  filter.connect(gain)
  gain.connect(master ?? c.destination)

  o1.start()
  o2.start()
  o3.start()

  // very slow amplitude drift, so the bed never feels like a static hum
  const lfo = c.createOscillator()
  lfo.type = 'sine'
  lfo.frequency.value = 0.07
  const lfoGain = c.createGain()
  lfoGain.gain.value = 0.006
  lfo.connect(lfoGain)
  lfoGain.connect(gain.gain)
  lfo.start()

  ambient = { gain, oscs: [o1, o2, o3, lfo] }
  on = true
}

export function stopAmbient() {
  on = false
  const c = ctx
  if (!ambient || !c) return
  const a = ambient
  ambient = null
  a.gain.gain.cancelScheduledValues(c.currentTime)
  a.gain.gain.setTargetAtTime(0.0001, c.currentTime, 0.18)
  a.oscs.forEach((o) => {
    try {
      o.stop(c.currentTime + 0.9)
    } catch {
      // already stopped
    }
  })
}

export function playClick() {
  const c = ac()
  if (!c) return
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = 'sine'
  const t = c.currentTime
  o.frequency.setValueAtTime(620, t)
  o.frequency.exponentialRampToValueAtTime(240, t + 0.12)
  g.gain.setValueAtTime(0.05, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16)
  o.connect(g)
  g.connect(master ?? c.destination)
  o.start(t)
  o.stop(t + 0.18)
}
