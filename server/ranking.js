import { mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { resolve } from 'node:path'
export function leaderboard(dir) {
  const data = new Map(),
    file = resolve(dir, 'scores.json')
  try {
    for (const entry of JSON.parse(readFileSync(file, 'utf8'))) data.set(entry.name, entry)
  } catch (e) {
    if (e.code !== 'ENOENT') throw e
  }
  const top = () => [...data.values()].sort((a, b) => b.score - a.score).slice(0, 10)
  let dirty = false
  return {
    top,
    record(p) {
      if ((data.get(p.name)?.score || 0) < p.score) {
        data.set(p.name, { name: p.name, score: p.score })
        dirty = true
      }
    },
    flush() {
      if (!dirty) return
      try {
        mkdirSync(dir, { recursive: true })
        const rows = top()
        writeFileSync(file + '.tmp', JSON.stringify(rows))
        renameSync(file + '.tmp', file)
        data.clear()
        for (const item of rows) data.set(item.name, item)
        dirty = false
      } catch (err) {
        console.warn('Leaderboard write failed:', err.message)
      }
    },
  }
}
