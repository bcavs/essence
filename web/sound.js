// Keep every cue on the audio clock so drawing never blocks on sound.
let ctx, bus, paper, enabled = true, step = 0, root = 0
const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
const pitchOf = note => 293.665 * 2 ** (scale[note] / 12)

function unlock() {
  if (!enabled || ctx?.state === 'running') return
  const Context = window.AudioContext || window.webkitAudioContext
  if (!Context) return
  try {
    if (!ctx || ctx.state === 'closed') {
      ctx = new Context()
      bus = ctx.createGain()
      bus.gain.value = 0.55
      bus.connect(ctx.destination)
      paper = null
      // Two faint, short reflections behind each note.
      for (const seconds of [0.069, 0.135]) {
        const delay = ctx.createDelay(), gain = ctx.createGain()
        delay.delayTime.value = seconds
        gain.gain.value = 0.009 / seconds
        bus.connect(delay).connect(gain).connect(ctx.destination)
      }
    }
    // Prime iOS Safari synchronously inside the initiating touch.
    ctx.resume()?.catch(() => {})
    const silent = ctx.createBufferSource()
    silent.buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
    silent.connect(ctx.destination)
    silent.start()
  } catch { /* The workbench also works in silent mode. */ }
}

function play(source, start, level, duration, attack = 0.009) {
  const envelope = ctx.createGain()
  envelope.gain.setValueAtTime(0, start)
  envelope.gain.linearRampToValueAtTime(level, start + attack)
  envelope.gain.exponentialRampToValueAtTime(0.00001, start + duration)
  source.connect(envelope).connect(bus)
  source.start(start)
  source.stop(start + duration)
}

function chime(note, level, duration, offset = 0) {
  if (!enabled || !bus || ctx.state === 'closed') return
  const frequency = pitchOf(note)
  const start = ctx.currentTime + offset
  // A soft fundamental with two short, slightly detuned glass partials.
  for (const [ratio, gain, decay] of [[1, 1, 1], [2.008, 0.28, 0.63], [4.13, 0.07, 0.31]]) {
    const sine = ctx.createOscillator()
    sine.frequency.value = frequency * ratio
    play(sine, start, level * gain, duration * decay)
  }
}

// Slow the page noise down for wood sliding or tapping against wood.
function rustle(start, level, duration, attack, rate = 1) {
  if (!paper) {
    paper = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.23), ctx.sampleRate)
    const data = paper.getChannelData(0)
    for (let i = 1; i < data.length; i++) {
      data[i] = 0.87 * data[i - 1] + 0.13 * (Math.random() * 2 - 1)
    }
  }
  const noise = ctx.createBufferSource()
  noise.buffer = paper
  noise.playbackRate.value = rate
  play(noise, start, level, duration, attack)
}

function bend(start, from, to, level, duration) {
  const tone = ctx.createOscillator()
  tone.frequency.setValueAtTime(from, start)
  tone.frequency.exponentialRampToValueAtTime(to, start + duration * 0.44)
  play(tone, start, level, duration, 0.003)
}

function knock(start, pitch, level) {
  rustle(start, level, 0.055, 0.002, 0.78)
  bend(start, pitch * 1.32, pitch, level, 0.17)
  bend(start, pitch * 2.46, pitch * 2.24, level * 0.48, 0.11)
}

export const audio = {
  unlock,
  setEnabled(value) {
    enabled = value
    if (enabled) unlock()
    if (bus) bus.gain.setTargetAtTime(enabled ? 0.55 : 0, ctx.currentTime, 0.012)
  },
  pick(index = 0) {
    chime(index % 5, 0.15, 0.63)
  },
  grab(index = 0) {
    root = index % 3
    step = 0
    chime(root, 0.12, 0.7)
    chime(root + 3, 0.065, 0.65, 0.052)
  },
  charge(fraction) {
    const next = Math.floor(Math.min(fraction, 1) * 6)
    if (next <= step) return
    step = next
    chime(root + step + 1, 0.06 + step * 0.008, step === 6 ? 1.25 : 0.72)
  },
  release(powerPercent, discovery = false) {
    const strength = powerPercent / 100
    const notes = discovery ? [0, 3, 5, 7, 8, 10] : strength >= 0.8 ? [0, 3, 5, 7] : [0, 3]
    notes.forEach((note, i) => chime(note, (0.085 + strength * 0.08) * 0.86 ** i,
      0.75 + strength * 0.85, i * 0.072))
  },
  cancel() {
    step = 0
    chime(1, 0.04, 0.26)
    chime(0, 0.055, 0.45, 0.05)
  },
  flip() {
    if (!enabled || !bus || ctx.state === 'closed') return
    rustle(ctx.currentTime, 0.22, 0.23, 0.052)
  },
  drawer(open) {
    if (!enabled || !bus || ctx.state === 'closed') return
    const t = ctx.currentTime
    knock(t, open ? 366 : 226, 0.085)
    rustle(t + 0.014, 0.16, 0.31, 0.09, open ? 0.43 : 0.52)
    rustle(t + 0.093, 0.1, 0.21, 0.055, open ? 0.63 : 0.39)
    knock(t + 0.22, open ? 250 : 169, open ? 0.085 : 0.14)
    if (!open) knock(t + 0.245, 441, 0.06)
  },
  bottle(fill, fraction = 0) {
    if (!enabled || !bus || ctx.state === 'closed') return
    const f = Math.max(0, Math.min(1, fraction))
    const pitch = 380 + f * 150
    for (let i = 0; i < 3; i++) {
      const hz = pitch * 1.22 ** (fill ? i : 2 - i)
      bend(ctx.currentTime + i * 0.054, hz * 0.76, hz * 1.48, 0.061, 0.14)
    }
    chime(7 - Math.round(f * 3), 0.085, 0.68, fill ? 0.155 : 0)
  },
  step() {
    if (!enabled || !bus || ctx.state === 'closed') return
    const now = ctx.currentTime
    rustle(now, .037, .15, .015, .36 + Math.random() * .08)
    bend(now, 109, 47, .055, .15)
  },
  place() {
    if (!enabled || !bus || ctx.state === 'closed') return
    knock(ctx.currentTime, 198, 0.16)
    knock(ctx.currentTime + 0.043, 258, 0.037)
  },
  sale() {
    if (!enabled || !bus || ctx.state === 'closed') return
    const t = ctx.currentTime
    // Press the seal into soft wax, then let the coins tumble apart.
    knock(t, 151, 0.17)
    bend(t + 0.035, 325, 182, 0.072, 0.14)
    for (const [offset, note] of [[0.142, 8], [0.224, 7], [0.279, 10]]) {
      const ring = pitchOf(note) * 2.63
      bend(t + offset, ring, ring * 0.989, 0.022, 0.18)
      chime(note, 0.075, note === 10 ? 0.82 : 0.41, offset)
    }
  },
  upgrade() {
    if (!enabled || !bus || ctx.state === 'closed') return
    const t = ctx.currentTime
    knock(t, 282, 0.10)
    knock(t + 0.104, 212, 0.135)
    chime(0, 0.13, 1.15, 0.128)
    chime(2, 0.10, 1.02, 0.193)
    chime(3, 0.093, 1.03, 0.258)
    chime(5, 0.104, 1.23, 0.384)
  },
  shop() {
    chime(7, 0.09, 1.05)
    chime(5, 0.082, 1.32, 0.175)
  }
}
