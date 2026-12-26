// A small JSON file that is written whole and swapped in, like scores.json and guests.json.
import { mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { resolve } from 'node:path'
export function store(dir, name, empty) {
  const file = dir && resolve(dir, name)
  let data = empty, dirty = false
  if (file)
    try {
      data = JSON.parse(readFileSync(file, 'utf8'))
    } catch (e) {
      if (e.code !== 'ENOENT') throw e
    }
  return {
    data,
    touch: () => (dirty = true),
    flush() {
      if (!dirty || !file) return
      try {
        mkdirSync(dir, { recursive: true })
        writeFileSync(file + '.tmp', JSON.stringify(data))
        renameSync(file + '.tmp', file)
        dirty = false
      } catch (err) {
        console.warn(name, 'write failed:', err.message)
      }
    },
  }
}
