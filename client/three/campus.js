import {courtyards} from './courtyards.js'
import {masonry,dusk} from './surfaces.js'
import { group, box, cyl, bake, white, maroon, gold, metal, unit } from './geometry.js'
import { materials } from './materials.js'
import { architecture } from './architecture.js'
import { groves } from './groves.js'
import {geo} from '../geo/tempe.js'
import {elevation,tram} from '../geo/navigation.js'
import {blocks,furnishing,lake} from './district.js'
import {terrain} from './terrain.js'
import {court,panes} from './old-main.js'
import {places as detail} from './places/index.js'
export {elevation}
const glass=0x385468
export function buildCampus(scene){
 const root=group(scene),m=materials()
 root.scale.setScalar(unit)
 masonry(m)
 const ground=terrain(root),facades=blocks(root),waves=lake(root)
 ground(...geo.spawn)
 architecture(root,geo,elevation,m)
 const basin=group(root,0,elevation(geo.fountain[0],geo.fountain[1]),0)
 const fountain=court(basin,m)
 groves(root,elevation)
 furnishing(root)
 const gardens=courtyards(root)
 const nearby=detail(root,{geo,elevation,m})
 function update(t,day,focus,clock=t){
   const x=focus.x/unit,z=focus.z/unit
   gardens(x,z);ground(x,z);facades(day);waves(t);nearby(t,day,x,z)
   m.lit.emissiveIntensity=.018+(1-day)*1.36
   dusk.value=(1-day)*(1-.72*Math.min(1,Math.max(0,(.16-day)/.12)))
   if(panes.material)panes.material.emissiveIntensity=(1-day)*.85
   if(Math.hypot(geo.fountain[0]-x,geo.fountain[1]-z)<65)fountain(t)
   const q=tram(clock)
   train.position.set(q.x,elevation(q.x,q.y)+.12,q.y)
   train.rotation.y=q.angle
 }
 const train=group(root)
  for (let j = 0; j < 3; j++) {
    const x = j * 5.571
    box(train, x, 0.899, 0, 5.43, 1.493, 1.371, 0xd8dad8)
    box(train, x, 1.079, 0, 5.443, 0.764, 1.397, 0x28343e)
    box(train, x, 0.451, 0, 5.453, 0.169, 1.408, 0x3d829a)
    box(train, x, 0.297, 0, 5.451, 0.114, 1.392, 0xc28345)
    box(train, x, 1.696, 0, 4.097, 0.196, 1.197, 0x7c858a)
    for (const k of [-1, 1]) {
      for (let i = 0; i < 7; i++)
        box(train, x + (i - 3) * 0.734, 1.074, k * 0.705, 0.623, 0.617, 0.022, 0x517382)
      for (const t of [-1, 1]) {
        const pos = x + 1.707 * t
        cyl(train, pos, 0.115, k * 0.521, 0.175, 0.175, 0.223, metal).rotation.x = Math.PI / 2
        box(train, pos, 0.913, k * 0.726, 0.841, 1.262, 0.045, 0xb5bab8)
        for (const a of [-1, 1])
          box(train, pos + a * 0.185, 1.079, k * 0.759, 0.317, 0.497, 0.022, metal)
      }
      box(train, x, 1.527, k * 0.741, 1.81, 0.147, 0.029, metal)
    }
  }
  bake(train)
  return { root, train, update, glass: m.glass }
}
export function interior(scene) {
  const r = group(scene)
  r.scale.setScalar(unit)
  box(r, 0, -0.067, 0, 16, 0.1, 11, 0xad7656)
  for (let i = 0; i < 4; i++) {
    const wall = group(r)
    wall.rotation.y = (i * Math.PI) / 2
    const w = i % 2 ? 11 : 16,
      d = i % 2 ? 8 : 5.5
    box(wall, 0, 2, -d, w, 0.001 + 4, 0.107, 0xd6a47b)
    box(wall, 0, 0.451, -d + 0.076, w, 0.9, 0.084, maroon)
    for (let j = -1; j <= 1; j++) {
      box(wall, j * 3, 2.3, -d + 0.072, 2.335, 1.427, 0.102, metal)
      box(wall, j * 3, 2.3, -d + 0.135, 2.172, 1.282, 0.055, glass)
      box(wall, j * 3, 0.43, -d + 0.538, 1.871, 0.551, 0.56, metal)
    }
  }
  for (let j = -2; j <= 2; j++) box(r, j * 2, 3.7, 0, 0.12, 0.021, 5.64, j % 2 ? gold : 0xb94573)
  bake(r)
  return r
}
