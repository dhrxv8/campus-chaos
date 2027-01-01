// One vote per guest per month across every campus. Votes are stored under a digest that changes
// each month, so the file can't show how one person voted over time.
import { createHash } from 'node:crypto'
import { store } from './store.js'
import { houses, monthOf, monthEnds, tally } from '../client/core/houses.js'
export function ballot(dir, clock = Date.now) {
  const file = store(dir, 'houses.json', { month: monthOf(clock()), votes: {}, last: null })
  const box = file.data
  const slip = (voter) => createHash('sha256').update(box.month + '|' + voter).digest('hex').slice(0, 32)
  let winner = null
  function roll() {
    const month = monthOf(clock())
    if (month === box.month) return
    const [first] = tally(box.votes)
    box.last = first.votes ? { month: box.month, ...first } : null
    Object.assign(box, { month, votes: {} })
    winner = box.last
    file.touch()
  }
  return {
    // The new winner once, right after a month ends.
    fresh() {
      roll()
      const w = winner
      winner = null
      return w
    },
    champion: () => (roll(), box.last?.id || null),
    vote(voter, house) {
      roll()
      if (!voter || !houses.includes(house)) return false
      box.votes[slip(voter)] = { house, at: clock() }
      file.touch()
      return true
    },
    standing(voter) {
      roll()
      const list = tally(box.votes)
      return { month: box.month, ends: monthEnds(clock()), last: box.last, mine: (voter && box.votes[slip(voter)]?.house) || null, total: list.reduce((n, r) => n + r.votes, 0), list }
    },
    flush: file.flush,
    persist: file.save,
  }
}
