import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {cast} from '../client/core/story.js'
import {auraOutfits} from '../client/core/aura-rewards.js'
import {load, ready, person, lens} from '../client/three/people.js'
import {release, seatHeight} from '../client/three/geometry.js'

// Exercise the actual packed meshes and animation, replacing only the
// browser image decoder. Native render checks decode the same WebP data.
const old = globalThis.Image
globalThis.Image = class {
  async decode() {
    assert.match(this.src.slice(0, 24), /^data:image\/webp;base64,/)
  }
}
const models = await Promise.all([...cast.keys(), 6].map(load))
if (old) globalThis.Image = old
else delete globalThis.Image

test('the cast and Sterling have fitted geometry, skin weights and animated eyes', () => {
  for (const [look, model] of models.entries()) {
    assert.ok(ready(look))
    const root = person({look, ...(cast[look]?.style ?? {hair:8, hat:0, extra:0, pack:4, kind:'president'})})
    const near = root.children.find(o => o.userData.person)
    const far = root.children.find(o => o.geometry === model.parts.lod)
    assert.deepEqual(Object.keys(near.morphTargetDictionary), ['blink','talk','smile','brow','lookX','lookY'])
    assert.equal(near.material.map.colorSpace, T.SRGBColorSpace)
    for (const mesh of root.children.filter(o => o.isSkinnedMesh)) {
      const g=mesh.geometry
      assert.ok(g.index.count && !(g.index.count % 3))
      const {skinIndex,skinWeight,position} = g.attributes
      for (const id of g.index.array) assert.ok(id < position.count)
      for (let i=0;i<position.count;i++) {
        const sum = skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)+skinWeight.getW(i)
        assert.ok(Math.abs(1-sum) < .001)
        for (let j=0;j<4;j++) assert.ok(skinIndex.getComponent(i,j) < model.bones.length)
      }
    }
    lens.set(0, 1.6, 2)
    root.userData.glad = true
    for (let j=1;j<=36;j++) root.userData.animate(j/24,0,0,0,false,0,'type')
    root.updateMatrixWorld(true)
    near.skeleton.update()
    assert.ok(near.skeleton.boneMatrices.every(Number.isFinite))
    assert.ok(near.visible && !far.visible)
    assert.ok(near.morphTargetInfluences[2] > .5)
    assert.ok(near.morphTargetInfluences[5] < -.1)
    lens.z = 32
    root.userData.animate(2,1,0,0)
    assert.ok(!near.visible && far.visible)
    if (look === 6) {
      const suit = root.children.find(o=>o.geometry === model.suit.parts.lod)
      assert.ok(suit.visible)
    }
    release(root)
  }
  lens.set(0,-1e4,0)
})

test('the suit and gym student share textures while keeping independent fitted bodies', () => {
  assert.equal(models[6].color, models[2].color)
  assert.equal(models[6].normal, models[2].normal)
  assert.notEqual(models[6].parts.body, models[2].parts.body)
})

test('every student contacts the bench and grass with shoes at ground level', () => {
  lens.set(0, 1.6, 2)
  const point = new T.Vector3()
  for (const look of cast.keys()) {
    const root = person({look, ...cast[look].style})
    const near = root.children.find(o => o.userData.person)
    const {tint} = near.geometry.attributes
    let frame = 0
    for (const pose of [true, 'grass', true]) {
      for (let j=0; j<36; j++) root.userData.animate(++frame/30, 0, 0, 0, pose)
      root.updateMatrixWorld(true)
      near.skeleton.update()
      // Test the deformed clothing, since a hip pivot alone cannot detect penetration.
      let jeans = Infinity, soles = Infinity
      for (let i=0; i<tint.count; i++) {
        const panel = tint.getX(i)
        if (panel !== 5 && panel !== 3) continue
        const {y, z} = near.getVertexPosition(i, point)
        if (panel === 3) soles = Math.min(soles, y)
        else if (z < root.userData.bones.hips.position.z + 0.08) jeans = Math.min(jeans, y)
      }
      const height = pose === 'grass' ? 0 : seatHeight
      assert.ok(Math.abs(jeans - height) < 0.035, 'seat contact ' + look + ' at ' + jeans)
      assert.ok(Math.abs(soles) < 0.025, 'sole contact ' + look + ' at ' + soles)
    }
    release(root)
  }
  lens.set(0,-1e4,0)
})

test('the leg panels stay attached at both distances and never pick up shirt color', () => {
  for (const look of [1,2]) {
    const model = models[look]
    const hips = model.bones[0][6]
    for (const g of [model.parts.body, model.parts.lod]) {
      const {position:p,tint} = g.attributes
      const edges = new Set()
      const xyz=i=>[p.getX(i),p.getY(i),p.getZ(i)].join('/')
      const ix=g.index.array
      for (let j=0;j<ix.length;j+=3) for (let k=0;k<3;k++) {
        const a=ix[j+k], b=ix[j+(k+1)%3]
        const inside=i=>Math.abs(p.getX(i)) < .08 && p.getY(i)<hips-.05 && p.getY(i)>hips-.22
        if (!inside(a) || !inside(b)) continue
        assert.equal(tint.getX(a), 5)
        const key=xyz(a)+' '+xyz(b)
        if (!edges.delete(xyz(b)+' '+xyz(a))) edges.add(key)
      }
      assert.equal(edges.size,0,'open seam on student '+look)
    }
  }
})

test('aura reward shirts keep their own colours on the new bodies', () => {
  for (const {index, color} of auraOutfits) {
    const root = person({look: 0, outfit: index, hat: 0, extra: 0, pack: 4})
    const uniforms = {}
    root.children.find(o => o.userData.person).material.onBeforeCompile({uniforms, vertexShader: '', fragmentShader: ''})
    assert.deepEqual(uniforms.tints.value[1].toArray(), new T.Color(color).multiplyScalar(1.22).toArray())
    release(root)
  }
})

test('every selectable hairstyle fits all six students without mutating shared meshes', () => {
  for (const look of cast.keys()) {
    const m=models[look]
    assert.equal(m.hair.styles.length,8)
    for (let hair=0;hair<8;hair++) {
      const root = person({look, hair, npc:true, id:'npc10', pack:4, extra:0, hat:0})
      const fitted=m.fitted[hair]
      assert.notEqual(fitted, m.hair.styles[hair])
      assert.ok(fitted.attributes.position.array.every(Number.isFinite))
      assert.ok(root.children.some(o=>o.geometry===fitted))
      release(root)
    }
  }
})
