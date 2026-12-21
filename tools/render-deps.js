import { build } from 'esbuild'
import { writeFileSync } from 'node:fs'
const { outputFiles } = await build({
  write: false,
  entryPoints: ['node_modules/three/examples/jsm/csm/CSM.js'],
  outfile: 'client/three/cascade.js',
  bundle: true,
  format: 'esm',
  target: 'es2022',
  minify: true,
  legalComments: 'inline',
  banner: {
    js: '// Three.js CSM — MIT, see LICENSE-THREE.txt. Rebuild with node tools/render-deps.js.',
  },
  plugins: [
    {
      name: 'shared-three',
      setup(b) {
        b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', external: true }))
      },
    },
  ],
})
// Normalize whitespace in embedded GLSL sources.
for (const out of outputFiles) writeFileSync(out.path, out.text.replace(/^ +(?=\t)/gm, ''))
