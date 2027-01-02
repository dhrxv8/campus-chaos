import { context } from './audio.js'
import { levels } from './core/spatial.js'
import { VOICE } from './core/config.js'
import { btn, show, close, toast, escape, $ } from './ui.js'
// Pitch up with two short sliding delays that take turns, so the voice stays in time.
// Plain Web Audio nodes: nothing to download, and it works in every browser that has voice chat.
export const SQUEAK = 1.6
export function squeaker(ctx) {
  const input = ctx.createGain(), output = ctx.createGain(), nodes = [], span = 0.1, size = Math.round(ctx.sampleRate * span)
  for (const half of [0, 0.5]) {
    const slide = ctx.createBuffer(1, size, ctx.sampleRate), fade = ctx.createBuffer(1, size, ctx.sampleRate)
    const a = slide.getChannelData(0), b = fade.getChannelData(0)
    for (let i = 0; i < size; i++) {
      const t = (i / size + half) % 1
      a[i] = (SQUEAK - 1) * span * (1 - t)
      b[i] = Math.sin(Math.PI * t) ** 2
    }
    const delay = ctx.createDelay(0.2), gain = ctx.createGain()
    delay.delayTime.value = gain.gain.value = 0
    for (const [buffer, param] of [[slide, delay.delayTime], [fade, gain.gain]]) {
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.connect(param)
      nodes.push(source)
    }
    input.connect(delay).connect(gain).connect(output)
  }
  for (const n of nodes) n.start()
  return {
    input, output,
    stop() {
      for (const n of nodes) n.stop()
      output.disconnect()
    },
  }
}
// What stopped the microphone, and what the player can do about it.
const micTrouble = (why) => why === 'NotAllowedError' ? 'The browser blocked it. Allow the microphone from the address bar, then press Voice again.'
  : why === 'NotFoundError' ? 'No microphone was found. Plug one in, then press Voice again.'
  : why === 'NotReadableError' ? 'Another app is holding the microphone. Close it, then press Voice again.'
  : 'This page can’t open a microphone. Voice needs an https address and a current browser.'
export class Voice {
  constructor(send) {
    this.send = send
    this.people = new Map()
    this.pref = new Map()
    this.wanted = new Set()
    this.mute = false
    this.open = false
    this.held = false
    this.circle = false
    this.crewOnly = false
    this.mates = new Set()
    this.servers = []
    this.relay = false // whether the server has a relay that hides your address
    this.speech = false
    this.samples = new Float32Array(512)
    this.level = 0 // loudness of your own mic, used on this device only
    this.helium = new Map() // player id -> when the squeak ends
  }
  // Helium boba: raises the pitch of what you hear from one person. The call itself is untouched.
  tune(id, a) {
    if (!a.src || !a.low) return
    const on = (this.helium.get(id) || 0) > performance.now()
    if (on === !!a.squeak) return
    a.src.disconnect()
    a.squeak?.stop()
    a.squeak = on ? squeaker(this.ctx) : null
    if (on) {
      a.src.connect(a.squeak.input)
      a.squeak.output.connect(a.low)
    } else a.src.connect(a.low)
  }
  settings(id) {
    if (!this.pref.has(id)) this.pref.set(id, { muted: false, volume: 1 })
    return this.pref.get(id)
  }
  panel(online) {
    const active = !!this.stream
    show(
      'Proximity voice',
      `<p>Talk to up to ${VOICE.peers} nearby students. Voices fade over ${VOICE.range} tiles. Use headphones and hold <kbd>V</kbd> to talk. <kbd>M</kbd> mutes you.</p>
  <div class="tile"><b>Keep campus welcoming</b><small>No harassment, slurs or sharing private information. Use People to mute, block or report. We never record or store voice audio.</small></div>
  <div class="tile"><b>${this.relay ? 'Your address stays private' : 'Others can see your network address'}</b><small>${
    this.relay
      ? 'Voice goes through a relay, so other players don’t learn your IP address.'
      : 'Voice connects your device straight to other players, who can find your IP address and roughly where you are. Leave the mic off if that’s not okay.'
  }</small></div>
  ${
    !online
      ? '<p>Voice needs the multiplayer server. Solo play is mic-free.</p>'
      : active
        ? btn('micMute', this.mute ? 'Unmute self' : 'Mute self') +
          btn('openMic', this.open ? 'Use push-to-talk' : 'Switch to open mic') +
          btn('voiceStop', 'Disconnect microphone')
        : '<p>Enable your mic to join. You can always use nearby text chat with Enter.</p>' +
          btn('enable', 'Agree & enable microphone', 'primary')
  }
  ${btn('circle', this.circle ? 'Hide hearing radius' : 'Show hearing radius') + btn('chat', 'Use text chat')}`,
    )
  }
  async enable() {
    if (this.starting || this.stream) return
    // The microphone is only ever opened by a tap or a key press, never by the game on its own.
    if (navigator.userActivation && !navigator.userActivation.isActive) return
    this.starting = true
    try {
      if (
        !window.isSecureContext ||
        !navigator.mediaDevices?.getUserMedia ||
        !window.RTCPeerConnection ||
        !window.AudioContext
      )
        throw Error()
      const ctx = context()
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
        video: false,
      })
      if (!this.starting) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      this.stream = stream
      this.ctx = ctx
      this.track = stream.getAudioTracks()[0]
      this.track.enabled = false
      this.track.onended = () => {
        this.stop()
        toast('Mic disconnected. Press Enter to chat.')
      }
      this.source = ctx.createMediaStreamSource(stream)
      this.analyser = ctx.createAnalyser()
      this.analyser.fftSize = 512
      this.source.connect(this.analyser)
      this.send('voice', { on: true })
      this.refresh = setInterval(() => this.send('voice', { on: true }), 10800000)
      close()
      toast('Voice ready. Hold V to talk.')
    } catch (e) {
      this.stop()
      show(
        'Your mic is off',
        '<p>' + micTrouble(e?.name) + '</p><p>Press Enter to type to the people near you instead.</p>' +
          btn('chat', 'Open chat', 'primary') +
          btn('close', 'Keep exploring'),
      )
    } finally {
      this.starting = false
    }
  }
  press(v) {
    this.held = v
    this.update()
  }
  // Crew only: strangers standing next to you get no audio at all, not just a quieter version.
  route(id, a) {
    const on = !this.crewOnly || this.mates.has(id)
    if (a.sending === on) return
    a.sending = on
    for (const tx of a.pc?.getSenders?.() || []) tx.replaceTrack(on ? this.track : null).catch(() => {})
  }
  crew(list, code) {
    this.mates = new Set(list.map((m) => m.id))
    if (this.crewOnly && !code) {
      this.crewOnly = false
      if (this.stream) {
        this.mute = true
        toast('You left the crew, so your mic is muted. M turns it back on.')
      }
      this.update()
    }
    for (const [id, a] of this.people) this.route(id, a)
  }
  update() {
    if (this.track) this.track.enabled = !!(!this.mute && (this.open || this.held))
  }
  stop() {
    this.starting = false
    if (this.stream) this.send('voice', { on: false })
    clearInterval(this.refresh)
    this.mute = this.open = this.held = this.speech = false
    this.level = 0
    this.stream?.getTracks().forEach((t) => t.stop())
    this.stream = this.track = null
    this.source?.disconnect()
    this.wanted.clear()
    for (const id of this.people.keys()) this.drop(id)
  }
  drop(id) {
    const a = this.people.get(id)
    if (!a) return
    this.people.delete(id)
    clearTimeout(a.timer)
    a.pc.onconnectionstatechange = null
    for (const tx of a.pc.getSenders()) tx.replaceTrack(null).catch(() => {})
    a.gain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.015)
    setTimeout(() => {
      a.pc.close()
      a.squeak?.stop()
      a.el?.pause()
      if (a.el) a.el.srcObject = null
      for (const n of [a.src, a.low, a.pan, a.gain]) n?.disconnect()
    }, 100)
  }
  retry(id, a) {
    if (this.people.get(id) !== a) return
    this.drop(id)
    setTimeout(() => {
      if (!this.wanted.has(id) || this.people.has(id) || !this.stream) return
      if (this.id < id) this.make(id)
      else this.send('signal', { to: id, tag: a.tag, reset: true })
    }, 800)
  }
  make(id, tag) {
    if (!this.stream || !this.wanted.has(id) || this.people.has(id)) return
    let pc
    try {
      // Once a relay is offered, nothing else is tried: a direct route would show your address.
      const relay = this.servers.some((s) => [s.urls].flat().some((url) => /^turns?:/.test(url)))
      pc = new RTCPeerConnection({ iceServers: this.servers, iceTransportPolicy: relay ? 'relay' : 'all' })
    } catch {
      toast('Check the relay configuration. Text chat is available.')
      this.stop()
      return
    }
    const a = { pc, tag: tag || crypto.randomUUID(), pending: [] }
    this.people.set(id, a)
    const signal = (payload) => {
      if (this.people.get(id) === a) this.send('signal', { to: id, tag: a.tag, ...payload })
    }
    a.signal = signal
    a.timer = setTimeout(() => this.retry(id, a), 16000)
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') clearTimeout(a.timer)
      if (pc.connectionState === 'failed') this.retry(id, a)
      if (pc.connectionState === 'disconnected')
        a.timer = setTimeout(() => {
          if (pc.connectionState !== 'connected') this.retry(id, a)
        }, 4000)
    }
    pc.onicecandidate = (e) => {
      if (e.candidate) signal({ ice: e.candidate.toJSON() })
    }
    pc.ontrack = (e) => {
      if (this.people.get(id) !== a || a.src || e.track.kind !== 'audio') return
      const ctx = this.ctx,
        stream = new MediaStream([e.track])
      // The muted sink keeps incoming MediaStreams active on Chromium.
      a.el = new Audio()
      a.el.muted = true
      a.el.srcObject = stream
      a.el.play().catch(() => {})
      a.src = ctx.createMediaStreamSource(stream)
      a.gain = ctx.createGain()
      a.pan = ctx.createStereoPanner()
      a.low = ctx.createBiquadFilter()
      a.low.type = 'lowpass'
      a.gain.gain.value = 0
      a.src.connect(a.low).connect(a.pan).connect(a.gain).connect(ctx.destination)
    }
    pc.addTrack(this.track, this.stream)
    a.sending = true
    this.route(id, a)
    if (!tag)
      pc.setLocalDescription()
        .then(() => signal({ sdp: pc.localDescription }))
        .catch(() => this.retry(id, a))
    return a
  }
  async message(m) {
    if (m.t === 'welcome') {
      this.id = m.id
      this.relay = !!m.relay
      // Calls run between browsers and outlive a dropped server line, so they are kept.
      if (m.back) return this.stream ? this.send('voice', { on: true }) : undefined
      this.wanted.clear()
      for (const id of this.people.keys()) this.drop(id)
      if (this.stream) this.send('voice', { on: true })
    }
    if (!this.stream) return
    if (m.t === 'ice') this.servers = m.servers
    if (m.t === 'peers') {
      this.wanted = new Set(m.ids)
      for (const id of this.people.keys()) if (!this.wanted.has(id)) this.drop(id)
      for (const id of m.ids) if (this.id < id) this.make(id)
    }
    if (m.t !== 'signal' || !this.wanted.has(m.from)) return
    const id = m.from
    let a = this.people.get(id)
    if (m.reset && this.id < id && a?.tag === m.tag) {
      this.retry(id, a)
      return
    }
    if (m.sdp?.type === 'offer' && this.id > id) {
      this.drop(id)
      a = this.make(id, m.tag)
    }
    if (!a || a.tag !== m.tag) return
    try {
      if (m.ice) {
        if (a.pc.remoteDescription) await a.pc.addIceCandidate(m.ice)
        else a.pending.push(m.ice)
      }
      if (m.sdp) {
        await a.pc.setRemoteDescription(m.sdp)
        for (const candidate of a.pending.splice(0)) await a.pc.addIceCandidate(candidate)
        if (m.sdp.type === 'offer') {
          await a.pc.setLocalDescription()
          a.signal({ sdp: a.pc.localDescription })
        }
      }
    } catch {
      this.retry(id, a)
    }
  }
  tick(state) {
    state.radius = this.circle ? VOICE.range : 0
    if (!this.stream) return
    this.analyser.getFloatTimeDomainData(this.samples)
    if (this.track.enabled && this.samples.some((v) => Math.abs(v) > 0.025))
      this.until = performance.now() + 220
    let sum = 0
    if (this.track.enabled) for (const v of this.samples) sum += v * v
    const at = performance.now()
    // Falls away over a fraction of a second, at the same speed on any screen.
    this.level = Math.max(Math.sqrt(sum / this.samples.length), this.level * Math.exp((this.heardAt - at) / 120) || 0)
    this.heardAt = at
    const speaking = this.track.enabled && performance.now() < this.until
    if (speaking !== this.speech) {
      this.speech = speaking
      this.send('talk', { on: speaking })
    }
    state.me.speaking = speaking
    const now = this.ctx.currentTime
    for (const [id, a] of this.people) {
      const p = state.players.find((v) => v.id === id),
        pref = this.settings(id)
      if (p) p.audible = !!a.gain && !pref.muted
      if (!a.gain) continue
      this.tune(id, a)
      const { volume, pan, hz } = this.mates.has(id) ? { volume: 1, pan: 0, hz: 19500 } : p ? levels(state.me, p, state.yaw) : { volume: 0, pan: 0, hz: 19000 }
      const value = pref.muted ? 0 : pref.volume * volume
      if (value !== a.value) {
        a.gain.gain.setTargetAtTime(value, now, VOICE.fade)
        a.value = value
      }
      if (pan !== a.pos) {
        a.pan.pan.setTargetAtTime(pan, now, VOICE.fade)
        a.pos = pan
      }
      if (hz !== a.hz) {
        a.low.frequency.setTargetAtTime(hz, now, VOICE.fade)
        a.hz = hz
      }
    }
  }
}
