// The live opening and the sights tour, looked at through their own cameras.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { campus, solid, hit, roomy, crowded } from './sight-kit.js'
import { views } from '../client/three/tour.js'
import { opening, stageAt, face } from '../client/three/opening.js'
import { beats } from '../client/core/story.js'
import { fountain } from '../client/core/world.js'
import { blocked, elevation } from '../client/geo/navigation.js'
import { unit } from '../client/three/geometry.js'

const scene = campus()

test('Sterling’s speech: the camera stays out of everything and his face stays in the picture', () => {
  assert.ok(beats.end < 35, 'short enough to sit through')
  const stage = opening(scene, (x, z) => elevation(x, z) * unit)
  stage.papers.forEach((o) => o.traverse((m) => (m.userData.skip = true)))
  const camera = new T.PerspectiveCamera(54, 1), focus = new T.Vector3()
  const centre = new T.Vector3(stageAt.x * unit, elevation(stageAt.x, stageAt.z) * unit + 2, stageAt.z * unit)
  const box = new T.Box3().setFromCenterAndSize(centre, new T.Vector3(24, 12, 24))
  stage.root.visible = false
  const town = solid(box, scene.children[0])
  stage.root.visible = true
  assert.ok(town.count > 1000, 'the campus around the stage was gathered')
  const ahead = (stageAt.z - fountain.z - 2.53) * unit
  assert.ok(ahead > 2, 'the stage itself is clear of the fountain')
  let set
  for (const aspect of [16 / 9, 1.33, .46]) {
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    for (let s = 0; s < beats.end; s += .1) {
      const subject = stage.frame(s, s, camera, focus), at = ' at ' + s.toFixed(1) + ' s, aspect ' + aspect.toFixed(2)
      stage.root.updateMatrixWorld(true)
      camera.updateMatrixWorld(true)
      const eye = camera.position, x = eye.x / unit, y = eye.z / unit
      assert.ok(Math.hypot(x - fountain.x, y - fountain.z) > 2.53 + .6, 'out of the fountain' + at)
      assert.ok(!blocked({ x, y }), 'not inside anything solid' + at)
      assert.ok(eye.y - elevation(x, y) * unit > .8, 'above the ground' + at)
      // The set moves, so it is filed afresh five times a second.
      if (Math.round(s * 10) % 2 === 0) set = solid(box, stage.root)
      assert.ok(roomy(town, eye, .6) && roomy(set, eye, .45), 'nothing against the lens' + at)
      if (subject !== 'sterling') continue
      // His whole face, from chin to hair.
      for (const [dx, dy] of [[0, 0], [-.11, 0], [.11, 0], [0, .11], [0, -.11]]) {
        const head = stage.root.localToWorld(new T.Vector3(face.x + dx, face.y + dy, face.z + .14))
        assert.equal(hit(town, eye, head), null, 'the campus hides him' + at)
        assert.equal(hit(set, eye, head), null, 'the set hides him' + at)
      }
      const seen = stage.root.localToWorld(new T.Vector3(face.x, face.y, face.z)).project(camera)
      assert.ok(Math.abs(seen.x) < .85 && seen.y > -.2 && seen.y < .75, 'his face is framed, ' + seen.x.toFixed(2) + ',' + seen.y.toFixed(2) + at)
    }
  }
})

test('no stop on the sights tour looks into a wall, a tree or a roof beam', () => {
  const camera = new T.PerspectiveCamera(60, 16 / 9, .05, 400)
  for (const view of views) {
    // The reading room is built only when you are in it.
    if (view.zone) continue
    const eye = new T.Vector3(...view.eye).multiplyScalar(unit), aim = new T.Vector3(...view.target).multiplyScalar(unit)
    const close = Math.min(eye.distanceTo(aim) * .45, 40)
    camera.fov = view.fov
    camera.updateProjectionMatrix()
    camera.position.copy(eye)
    camera.lookAt(aim)
    camera.updateMatrixWorld(true)
    const near = solid(new T.Box3().setFromCenterAndSize(eye, new T.Vector3(close * 3, close * 2, close * 3)), scene)
    assert.ok(roomy(near, eye, 1.5), view.name + ': something is against the lens')
    const filled = crowded(near, camera, close)
    assert.ok(filled < .15, view.name + ': ' + Math.round(filled * 100) + '% of the picture is something right in front')
  }
})
