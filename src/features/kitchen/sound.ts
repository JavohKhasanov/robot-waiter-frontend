// The new-order chime is synthesised: no audio file to license or ship.
// Browsers keep audio locked until a user gesture, hence unlockAudio().
let ctx: AudioContext | null = null

export function unlockAudio() {
  ctx ??= new AudioContext()
  void ctx.resume()
}

export function playNewOrderChime() {
  if (!ctx || ctx.state !== 'running') return
  const start = ctx.currentTime
  // Two rising notes, repeated once: noticeable over kitchen noise, not shrill.
  const notes = [880, 1318.5, 880, 1318.5]
  notes.forEach((freq, i) => {
    const t = start + i * 0.16 + (i >= 2 ? 0.25 : 0)
    const osc = ctx!.createOscillator()
    const gain = ctx!.createGain()
    osc.type = 'triangle'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.5, t + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45)
    osc.connect(gain).connect(ctx!.destination)
    osc.start(t)
    osc.stop(t + 0.5)
  })
}

/** Robot trouble: two falling notes, lower than the chime so the two never blur. */
export function playAlert() {
  if (!ctx || ctx.state !== 'running') return
  const start = ctx.currentTime
  ;[660, 440, 660, 440].forEach((freq, i) => {
    const t = start + i * 0.22
    const osc = ctx!.createOscillator()
    const gain = ctx!.createGain()
    osc.type = 'square'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2)
    osc.connect(gain).connect(ctx!.destination)
    osc.start(t)
    osc.stop(t + 0.22)
  })
}
