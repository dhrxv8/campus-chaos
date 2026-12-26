import { unpack } from '../client/core/wire.js'

export function socket(hub, data = {}) {
  const cache = {},
    msgs = [],
    ws = {
      msgs,
      send: (s) => {
        const m = JSON.parse(s)
        msgs.push(m.t === 'state' ? unpack(m, cache) : m)
      },
      bufferedAmount: 0,
      readyState: 1,
      close: () => hub.leave(ws),
    }
  hub.message(ws, { t: 'join', name: 'Guest', ...data }, String(hub.sessions.size))
  return ws
}
