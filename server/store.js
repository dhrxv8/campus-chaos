// A small JSON file that is written whole and swapped in, like scores.json and guests.json.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { writer } from './writer.js'
export function store(dir, name, empty) {
  const file = dir && resolve(dir, name)
  let data = empty
  if (file)
    try {
      data = JSON.parse(readFileSync(file, 'utf8'))
    } catch (e) {
      if (e.code !== 'ENOENT') throw e
    }
  const out = file ? writer(file, () => JSON.stringify(data)) : { touch() {}, flush() {}, save() {} }
  return { data, ...out }
}
