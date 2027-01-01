// A small file written whole and swapped in, so a crash leaves the old copy or the new one.
// save() writes without holding up the game (the owners call it persist), and flush() writes before returning, for shutdown.
import { mkdirSync, writeFileSync, renameSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
export function writer(file, text) {
  let dirty = false, busy = null, latest = 0
  const failed = (err) => {
    dirty = true
    console.warn(file, 'write failed:', err.code || err.message)
  }
  return {
    touch: () => (dirty = true),
    flush() {
      if (!dirty) return
      try {
        latest++
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file + '.tmp', text(), { mode: 0o600 })
        renameSync(file + '.tmp', file)
        dirty = false
      } catch (err) {
        failed(err)
      }
    },
    save() {
      if (!dirty || busy) return busy
      const mine = ++latest
      dirty = false
      return (busy = (async () => {
        const data = text()
        await mkdir(dirname(file), { recursive: true })
        await writeFile(file + '.new', data, { mode: 0o600 })
        // A flush that happened meanwhile wrote something newer.
        if (mine === latest) renameSync(file + '.new', file)
      })().catch(failed).finally(() => (busy = null)))
    },
  }
}
