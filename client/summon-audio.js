import { context, sound, bus } from './audio.js'
import { clamp, dist } from './core/config.js'
import { delivery } from './core/scooter.js'

const cues = [
  { at: delivery.strike, noise: [2100, 250, .34, .27], pitch: [104, 34, .44, .28] },
  { at: delivery.land, noise: [570, 145, .17, .16], pitch: [151, 53, .18, .24] },
  { at: delivery.ready, noise: [4500, 730, .13, .10], pitch: [790, 285, .18, .09] },
  { at: delivery.fly + .08, noise: [380, 3400, .39, .16], pitch: [92, 610, .38, .16] },
]

export function summonSounds() {
  let last = -Infinity, who, texture
  const heard = new Map()
  function play(cue, volume, pan) {
    const ac = context(), at = ac.currentTime
    if (!texture) {
      texture = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
      const data = texture.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    const side = ac.createStereoPanner?.()
    if (side) {
      side.pan.value = pan
      side.connect(bus('effects'))
    }
    const envelope = (source, d, gain) => {
      const node = ac.createGain()
      node.gain.setValueAtTime(.0001, at)
      node.gain.exponentialRampToValueAtTime(Math.max(.0002, gain * volume), at + .012)
      node.gain.exponentialRampToValueAtTime(.0001, at + d)
      source.connect(node).connect(side || bus('effects'))
    }
    const noise = ac.createBufferSource(), filter = ac.createBiquadFilter()
    const [hz, tail, duration, power] = cue.noise
    noise.buffer = texture
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(hz, at)
    filter.frequency.exponentialRampToValueAtTime(tail, at + duration)
    noise.connect(filter)
    envelope(filter, duration, power)
    noise.start(at, Math.random() * .4)
    noise.stop(at + duration)
    const [from, to, length, gain] = cue.pitch, tone = ac.createOscillator()
    tone.type = 'triangle'
    tone.frequency.setValueAtTime(from, at)
    tone.frequency.exponentialRampToValueAtTime(to, at + length)
    envelope(tone, length, gain)
    tone.start(at)
    tone.stop(at + length)
    tone.onended = () => { if (side) side.disconnect() }
  }
  return (state) => {
    if (state.time < last || state.me.id !== who) heard.clear()
    last = state.time
    who = state.me.id
    for (const [id, memo] of heard) if (state.time > memo.until) heard.delete(id)
    if (!sound() || document.hidden || !globalThis.AudioContext || state.me.zone) return
    for (const event of state.summons || []) {
      const age = state.time - event.start
      const near = clamp(1 - dist(event, state.me) / 16, 0, 1)
      if (near < .04) continue
      const memo = heard.get(event.id) || { until: event.start + delivery.end + .25, bits: 0 }
      const yaw = state.yaw || 0
      const side = (event.x - state.me.x) * Math.cos(yaw) - (event.y - state.me.y) * Math.sin(yaw)
      const pan = clamp(side / 8, -.9, .9)
      cues.forEach((cue, i) => {
        if (age < cue.at || age > cue.at + .15 || memo.bits & 1 << i) return
        memo.bits |= 1 << i
        play(cue, near ** 1.6, pan)
      })
      heard.set(event.id, memo)
    }
  }
}
