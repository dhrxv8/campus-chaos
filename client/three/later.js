// Buildings too far off to be seen from where the game starts are made once the menu is up, a few
// milliseconds at a time, then joined and handed to the culler like the rest.
import * as T from 'three'
import { batch } from './batch.js'
import { slim } from './slim.js'

export function later(root, jobs, cull, budget = 12) {
  const group = new T.Group()
  let left = jobs.length
  function step(all) {
    if (!left) return
    const until = performance.now() + budget
    do jobs.shift()(group)
    while (--left && (all || performance.now() < until))
    if (left) return
    root.add(group)
    batch(group)
    slim(group)
    cull.add(group)
  }
  // A few milliseconds at a time, leaving the page free to draw and take input between. A timer, not
  // the frames, so a slow frame rate does not hold it up.
  const soon = () => setTimeout(() => { step(); if (left) soon() })
  // `now` does all that is left at once, for when the campus is about to be seen.
  return { soon, now: () => step(true) }
}
