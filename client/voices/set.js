// Which spoken takes and which palm ambience play.
// The first recordings (./riley.js, drew.js, casey.js, moonwalk.js and palms.js) have no known source, see
// ASSET_LICENSES.md, so the game plays takes made again with an openly licensed voice model and an
// ambience made in code. The old files are kept so that any of them can be switched back on here.
import { palmLoop, PALMS } from '../palm-loop.js'

export const riley = () => import('./kokoro/riley.js') // first recording: './riley.js'
export const drew = () => import('./kokoro/drew.js') // './drew.js'
export const casey = () => import('./kokoro/casey.js') // './casey.js'
export const moonwalk = () => import('./kokoro/moonwalk.js') // './moonwalk.js'

// A loop and where in it to repeat.
export const palms = async (ctx) => ({ buffer: palmLoop(ctx), from: 0, to: PALMS })
// First recording (MP3 padding means it repeats from .04 s):
// export const palms = async (ctx, decode) => ({ buffer: await decode(ctx, (await import('./palms.js')).default), from: 0.04, to: 26.04 })
