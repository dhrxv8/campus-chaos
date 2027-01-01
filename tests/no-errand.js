// Today's errand depends on the date and pays money and aura, so tests that count either switch it off.
import { errands } from '../client/core/bucket.js'
errands.splice(0, errands.length, { id: 'none', rule: {} })
