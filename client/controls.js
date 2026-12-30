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
    touchX = x / d
    touchY = y / d
    nub.style.transform = 'translate(' + touchX * 35 + 'px,' + touchY * 35 + 'px)'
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
  return (keys, camera) => {
    const pad = navigator.getGamepads?.()?.[0]
    const axis = (i) => (Math.abs(pad?.axes[i]) > 0.18 ? pad.axes[i] : 0)
    const x = Number(keys.has('KeyD')) - Number(keys.has('KeyA')) + touchX + axis(0)
    const y = Number(keys.has('KeyS')) - Number(keys.has('KeyW')) + touchY + axis(1)
    if (pad) {
      const buttons = pad.buttons.map((x) => x.pressed)
      const pressed = (i) => buttons[i] && !lastButtons[i]
      if (pressed(0)) send('use')
      if (pressed(2)) send('action')
      if (pressed(3)) menu('missions')
      if (pressed(9)) menu('pause')
      if (held !== buttons[4]) {
        held = buttons[4]
        voice.press(held)
      }
      camera?.turn(-axis(2) * 0.093, axis(3) * 0.062)
      lastButtons = buttons
    }
    return {
      x,
      y,
      up: Number(keys.has('Space')) - Number(keys.has('ShiftLeft') || keys.has('ShiftRight')) + climbing + (pad ? (pad.buttons[7]?.value || 0) - (pad.buttons[6]?.value || 0) : 0),
      touchSprint: Math.hypot(touchX,touchY)>.92,
      run:
        keys.has('ShiftLeft') ||
        keys.has('ShiftRight') ||
        (touchBrake && ridingScooter()) ||
        !!pad?.buttons[5]?.pressed,
    }
  }
}
