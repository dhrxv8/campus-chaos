import test from 'node:test'
import assert from 'node:assert/strict'
import { Hub } from '../server/hub.js'
import { Voice } from '../client/voice.js'
import { socket } from './socket.js'

const withEnv = (env, fn) => {
  const old = { ...process.env }
  Object.assign(process.env, env)
  try {
    fn()
  } finally {
    for (const k of Object.keys(env)) old[k] === undefined ? delete process.env[k] : (process.env[k] = old[k])
  }
}
const calls = () => {
  const made = []
  globalThis.RTCPeerConnection = class {
    constructor(config) { made.push(config) }
    addTrack() {}
    getSenders() { return [] }
    setLocalDescription() { return new Promise(() => {}) }
  }
  return made
}
function policy(servers) {
  const made = calls(), v = new Voice(() => {})
  Object.assign(v, { stream: {}, id: 'a', servers })
  v.wanted.add('b')
  clearTimeout(v.make('b', 'tag').timer)
  delete globalThis.RTCPeerConnection
  return made[0].iceTransportPolicy
}

test('with a relay set up, calls use nothing else; without one the player is told', () => {
  withEnv({ TURN_URLS: 'turn:relay.example:3478', TURN_SECRET: 'shh' }, () => {
    const hub = new Hub(), a = socket(hub)
    assert.equal(a.msgs[0].relay, true)
    hub.message(a, { t: 'voice', on: true })
    assert.equal(policy(a.msgs.find((m) => m.t === 'ice').servers), 'relay')
  })
  assert.equal(socket(new Hub()).msgs[0].relay, false)
  assert.equal(policy([{ urls: 'stun:stun.example:19302' }]), 'all')
})
test('the microphone is not asked for without a tap', async (t) => {
  let asked = 0
  const was = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  t.after(() => (Object.defineProperty(globalThis, 'navigator', was), delete globalThis.window))
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userActivation: { isActive: false }, mediaDevices: { getUserMedia: () => asked++ } } })
  globalThis.window = { isSecureContext: true, RTCPeerConnection: 1, AudioContext: 1 }
  await new Voice(() => {}).enable()
  assert.equal(asked, 0)
})
test('signalling is limited and carries only what a call needs', () => {
  const hub = new Hub(), a = socket(hub), b = socket(hub)
  for (const ws of [a, b]) hub.message(ws, { t: 'voice', on: true })
  const to = hub.sessions.get(b).p.id, signals = () => b.msgs.filter((m) => m.t === 'signal')
  for (let i = 0; i < 400; i++) hub.message(a, { t: 'signal', to, tag: 't', ice: { candidate: 'c', sdpMid: '0', sdpMLineIndex: 0 } })
  assert.equal(signals().length, 300)
  assert.deepEqual(Object.keys(signals()[0].ice), ['candidate', 'sdpMid', 'sdpMLineIndex'])
})
