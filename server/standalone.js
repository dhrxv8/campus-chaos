import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf8')
const result = await build({
  entryPoints: ['client/main.js'],
  bundle: true,
  write: false,
  format: 'iife',
  minify: true,
  target: 'es2022',
  legalComments: 'inline',
})
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const html = read('client/index.html')
  .replace(/<aside id="map-provider".*?<\/aside>/, '')
  .replace(/<script type="importmap">[^<]*<\/script>/, '')
  .replace(
    '<link rel="stylesheet" href="./style.css"><link rel="stylesheet" href="./start.css">',
    () => '<style>' + read('client/style.css') + read('client/start.css') + '</style>',
  )
  .replace(
    '<link rel="stylesheet" href="./phone.css">',
    () => '<style>' + read('client/phone.css') + '</style>',
  )
  .replace('<script type="module" src="./main.js"></script>', () => '<script>' + js + '</script>')
  .replace('</html>', () => '<!-- Three.js\n' + read('node_modules/three/LICENSE') + '\nMovement clips, Microsoft Rocketbox\n' + read('client/three/people/ROCKETBOX-LICENSE.md') + '-->\n</html>')
mkdirSync('dist', { recursive: true })
writeFileSync('dist/index.html', html)
writeFileSync('Tempe-Simulator.html', html)
