import { readFileSync, writeFileSync } from 'node:fs'
let source = '// Drawn by tools/draw_sheets.py (no outside source). Regenerate with node tools/pack-assets.js\n'
for (const key of ['surfaces', 'windows']) {
  const data = readFileSync('client/assets/' + key + '.jpg').toString('base64')
  source += 'export const ' + key + '="data:image/jpeg;base64,' + data + '"\n'
}
writeFileSync('client/three/atlas.js', source)
