// The two picture sheets: drawn by tools/draw_sheets.py, packed into atlas.js, in the size the game's crops expect.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as atlas from '../client/three/atlas.js'

const file = (name) => readFileSync(new URL('../client/assets/' + name + '.jpg', import.meta.url))
// Width and height from the start-of-frame marker of a JPEG.
function size(b) {
  for (let i = 2; i < b.length; ) {
    const marker = b[i + 1], length = b.readUInt16BE(i + 2)
    if (marker >= 0xc0 && marker <= 0xc2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]
    i += 2 + length
  }
}

test('the packed sheets are the files on disk, at 1254 square', () => {
  for (const name of ['surfaces', 'windows']) {
    assert.equal(atlas[name], 'data:image/jpeg;base64,' + file(name).toString('base64'), name + ': run node tools/pack-assets.js')
    assert.deepEqual(size(file(name)), [1254, 1254], name)
  }
})
