import { box } from '../geometry.js'
export function create(kit) {
  const { root, sites, unit, height, camera, body } = kit, at = sites.main
  root.position.set(at.x * unit, height(at.x, at.y) + 2, at.y * unit)
  box(root, 0, -0.1, 0, 6, 0.2, 6, 0x931635)
  const people = []
  return {
    hour: 17.6,
    key(code, down) { if (down && code === 'Space') kit.act('go') },
    pointer(kind) { if (kind === 'down') kit.act('go') },
    frame({ match, t, focus }) {
      match.seats.forEach((s, i) => { if (!people[i]) { people[i] = body(s.style); people[i].root.position.x = i - 1; root.add(people[i].root) } people[i].animate(t, { emote: match.turn?.seat === i ? 2 : 0 }) })
      focus.copy(root.position)
      camera.position.set(root.position.x, root.position.y + 2, root.position.z + 6)
      camera.lookAt(root.position.x, root.position.y + 1, root.position.z)
    },
  }
}
