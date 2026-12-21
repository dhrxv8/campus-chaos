let ac,
  enabled = true
export function sound() {
  return enabled
}
export function toggle() {
  enabled = !enabled
  beep()
  return enabled
}
export function context() {
  if (!ac) ac = new AudioContext()
  if (ac.state === 'suspended') ac.resume().catch(() => {})
  return ac
}
export function beep(hz = 550, delay = 0, d = 0.1, volume = 0.035, type = 'square') {
  if (!enabled || !window.AudioContext) return
  const ctx = context(),
    osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime + delay
  osc.type = type
  osc.frequency.value = hz
  osc.connect(gain).connect(ctx.destination)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + d)
  osc.start(t)
  osc.stop(t + d + 0.01)
}
export function win() {
  ;[392, 523, 659, 784, 1047].forEach((hz, i) => beep(hz, i * 0.08, 0.23))
}
let beat = -1
export function music(station, time) {
  if (!station || !enabled) return
  const tick = Math.floor(time * [0, 4, 3, 4.5][station])
  if (tick === beat) return
  beat = tick
  const n = [0, 7, 12, 5, 10, 5, 7, 3][(tick * station + Math.floor(tick / 8)) % 8]
  beep([0, 110, 147, 98][station] * 2 ** (n / 12), 0, 0.25, 0.032, 'triangle')
  if (tick % 2 === 0) beep(64, 0.01, 0.17, 0.045, 'sine')
}
const banter = [
  [],
  [
    'Desert Disco • Forecast says 110. That’s just the dance floor.',
    'Desert Disco • You’re listening to the only station with a parking permit.',
  ],
  [
    'Library Lo-Fi • This next beat is due at 11:59.',
    'Library Lo-Fi • Shout-out to the guy microwaving salmon in the study room.',
  ],
  [
    'Mill After Dark • Traffic update. It’s all scooters.',
    'Mill After Dark • Lost your friends? Check the taco line.',
  ],
]
export const radio = (station, n) => banter[station][n % 2]
