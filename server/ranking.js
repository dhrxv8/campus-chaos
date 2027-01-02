import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { writer } from './writer.js'
export function leaderboard(dir) {
  const data = new Map(),
    file = resolve(dir, 'scores.json')
  try {
    for (const entry of JSON.parse(readFileSync(file, 'utf8'))) data.set(entry.name, entry)
  } catch (e) {
    if (e.code !== 'ENOENT') throw e
  }
  const top = () => [...data.values()].sort((a, b) => b.score - a.score).slice(0, 10)
  const out = writer(file, () => {
    const rows = top()
    data.clear()
    for (const item of rows) data.set(item.name, item)
    return JSON.stringify(rows)
  })
  return {
    top,
    record(p) {
      if ((data.get(p.name)?.score || 0) < p.score) {
        data.set(p.name, { name: p.name, score: p.score })
        out.touch()
      }
    },
    flush: out.flush,
    persist: out.save,
  }
}
