// The beat map. Same seed and round, same chart, for the server, the bots and both players.
import { rng } from '../../config.js'

export const LEFT = 0, DOWN = 1, UP = 2, RIGHT = 3
export const PERFECT = 0.05, GOOD = 0.12, FINISH = 0.2, CHILL = 0.2 // seconds either side of the beat
export const LEAD = 4 // beats a prompt is on screen before it lands: the crowd calls, you answer
export const bpm = [120, 124, 128]

// One bar each. A number is a beat, "h" holds for a beat and a half, "n" is the nonchalant beat.
const bars = [
  [['0', '2'], ['0', '1', '2'], ['0', '2', '3'], ['0', '1', '2', '3']],
  [['0', '1', '1.5', '2'], ['0', '0.5', '1', '3'], ['0h', '2', '3'], ['0', 'n2'], ['0', '1', 'n2', '3'], ['0.5', '1', '2', '2.5']],
  [['0', '0.5', '1', '2', '3'], ['0', '1', '1.5', '2.5', '3'], ['0h', '2', '2.5', '3'], ['0', 'n1', '2', '3'], ['0', '0.5', '1.5', '2.5'], ['0', '1', 'n2', '3'], ['0.5', '1', '1.5', '2.5', '3']],
]
// Which bars are answered, and the pattern each must use. null means any pattern.
const forms = [
  [[2, 0], [4, 1], [6, 2], [8, 3]],
  [[2, 0], [3, null], [5, 2], [6, 4], [8, null], [9, 3]],
  [[2, null], [3, 3], [4, 2], [5, null], [7, 5], [8, null], [9, 2], [10, null]],
]
const ends = [40, 40, 44]

export function chart(seed, round) {
  const r = rng(seed + round * 7919), out = []
  for (let i = 0; i < 9; i++) r()
  let last = -1, runs = 0
  const pose = () => {
    let p = (r() * 4) | 0
    // Three of the same in a row reads as a stuck key, not a dance.
    if (p === last && ++runs > 1) p = (p + 1 + ((r() * 3) | 0)) % 4
    if (p !== last) runs = 0
    return (last = p)
  }
  for (const [bar, kind] of forms[round]) {
    const set = bars[round]
    for (const mark of set[kind ?? (r() * set.length) | 0]) {
      const n = mark[0] === 'n', h = mark.endsWith('h')
      out.push({ t: bar * 4 + parseFloat(n ? mark.slice(1) : mark), p: n ? -1 : pose(), ...(n && { k: 1 }), ...(h && { h: 1.5 }) })
    }
  }
  out.push({ t: ends[round], p: (r() * 3) | 0, k: 2 })
  return out
}
export const wide = (b) => (b.k === 2 ? FINISH : b.k === 1 ? CHILL : GOOD)
export const grade = (off) => (Math.abs(off) <= PERFECT ? 'perfect' : 'good')
export const times = (streak) => 1 + Math.min(3, Math.floor(streak / 6))
