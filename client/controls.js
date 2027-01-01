// A stick's dead centre is ignored and the rest is stretched, so a light push really walks.
export function analogue(x = 0, y = 0, dead = 0.18) {
  const m = Math.hypot(x, y)
  if (m < dead) return [0, 0]
  const k = Math.min(1, (m - dead) / (0.95 - dead)) / m
  return [x * k, y * k]
}
// Pointer capture supports dragging to steer and pressing talk at the same time.
export function controls(send, voice, menu, shove, ridingScooter) {
  const stick = document.querySelector('#stick'),
    nub = stick.firstElementChild
  let touchX = 0,
    touchY = 0,
    held = false,
    climbing = 0,
    touchBrake = false,
    lastButtons = []
  function axis(e) {
    const box = stick.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * 2 - 1,
      y = ((e.clientY - box.top) / box.height) * 2 - 1
    const d = Math.max(1, Math.hypot(x, y))
    ;[touchX, touchY] = analogue(x / d, y / d, 0.12)
    nub.style.transform = 'translate(' + (x / d) * 35 + 'px,' + (y / d) * 35 + 'px)'
  }
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId)
    axis(e)
  }
  stick.onpointermove = (e) => {
    if (stick.hasPointerCapture(e.pointerId)) axis(e)
  }
  stick.onlostpointercapture = () => {
    touchX = touchY = 0
    nub.style.transform = ''
  }
  for (const b of document.querySelectorAll('[data-touch]')) {
    b.onpointerdown = (e) => {
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      if (b.dataset.touch === 'Space') climbing = 1
      if (b.dataset.touch === 'Shove') climbing = -1
      switch (b.dataset.touch) {
        case 'V':
          if (voice.stream) voice.press(true)
          else menu('voice')
          break
        case 'E':
          send('use')
          break
        case 'Space':
          send('action')
          break
        case 'Shove':
          if (ridingScooter()) touchBrake = true
          else shove()
          break
        case 'Z':
        case 'X':
          send('answer', { value: b.dataset.touch === 'Z' })
          break
      }
    }
    b.onlostpointercapture = () => {
      climbing = 0
      if (b.dataset.touch === 'Shove') touchBrake = false
      if (b.dataset.touch === 'V') voice.press(false)
    }
  }
  // A jumps, B gets on, off and in, X acts, Y opens missions, LB talks, RB or a stick click
  // sprints. On wheels the right trigger goes and the left brakes. In the air they climb and sink.
  // The right stick belongs to the camera, which reads it every frame.
  return (keys, camera) => {
    const pad = [...(navigator.getGamepads?.() || [])].find(Boolean)
    let [x, y] = analogue(pad?.axes[0], pad?.axes[1])
    const buttons = pad?.buttons.map((b) => b.pressed) || []
    const pressed = (i) => buttons[i] && !lastButtons[i]
    const pull = (i) => pad?.buttons[i]?.value || 0
    const mode = camera?.riding?.() || 0, wheels = mode > 0 && mode !== 6 && mode !== 7
    if (pressed(0)) send('jump')
    if (pressed(1)) send('use')
    if (pressed(2)) send('action')
    if (pressed(3)) menu('missions')
    if (pressed(9)) menu('pause')
    if (held !== !!buttons[4]) {
      held = !!buttons[4]
      voice.press(held)
    }
    lastButtons = buttons
    if (wheels) y -= pull(7)
    x += Number(keys.has('KeyD')) - Number(keys.has('KeyA')) + touchX
    y += Number(keys.has('KeyS')) - Number(keys.has('KeyW')) + touchY
    return {
      x,
      y,
      up: Number(keys.has('Space')) - Number(keys.has('ShiftLeft') || keys.has('ShiftRight')) + climbing + pull(7) - pull(6),
      touchSprint: Math.hypot(touchX, touchY) > 0.92,
      run:
        keys.has('ShiftLeft') ||
        keys.has('ShiftRight') ||
        (touchBrake && ridingScooter()) ||
        (wheels && pull(6) > 0.3) ||
        !!buttons[5] ||
        !!buttons[10],
    }
  }
}
