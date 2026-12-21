import {build} from 'esbuild'
await build({
  entryPoints:['tools/stream.js'],outfile:'client/geo/stream.js',bundle:true,format:'esm',target:'es2022',minify:true,legalComments:'inline',
  plugins:[{name:'shared-three',setup(b){b.onResolve({filter:/^three$/},()=>({path:'three',external:true}))}}]
})
