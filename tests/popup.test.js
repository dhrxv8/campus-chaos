import test from 'node:test'
import assert from 'node:assert/strict'
import { show } from '../client/ui.js'

// The smallest page that can open the panel. A browser gives the focus to the first button.
function page() {
  const heading = {}, content = { querySelector: () => null }, close = { focus: () => (doc.activeElement = close) }
  const box = {
    open: false,
    showModal() { this.open = true; doc.activeElement = close },
    focus() { doc.activeElement = box },
  }
  const doc = { activeElement: null, querySelector: (id) => ({ '#dialog': box, '#content': content, '#heading': heading })[id] }
  return { doc, box, close }
}

test('a result that lands over play is not under the key the player is pressing', (t) => {
  const { doc, box, close } = page()
  globalThis.document = doc
  t.after(() => delete globalThis.document)
  show('Missions', '')
  assert.equal(doc.activeElement, close)
  box.open = false
  show('GPA Destroyer', '', true)
  assert.equal(doc.activeElement, box)
})
