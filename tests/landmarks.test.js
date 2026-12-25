import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {geo} from '../client/geo/tempe.js'
import {blocked,safePoint,cityHall,cityHallSolids,replacedSolids,contains} from '../client/geo/navigation.js'
import {places,move} from '../client/core/world.js'
import {SPAWN} from '../client/core/config.js'

const {x,y,half,foot,rise,margin,tower}=cityHall,S=Math.SQRT1_2
// Distance outside the glass base, measured square to its nearest face.
const outside=p=>Math.max(Math.abs((p.x-x)-(p.y-y)),Math.abs((p.x-x)+(p.y-y)))*S-foot
const atTower=p=>{const u=((p.x-x)-(p.y-y))*S,v=((p.x-x)+(p.y-y))*S;return Math.abs(u)<tower[2]+.6&&v>tower[0]-.6}

test('City Hall swaps exactly one mapped solid for its glass base and stair tower',()=>{
 assert.equal(replacedSolids.length,1)
 const ring=replacedSolids[0][0],xs=ring.map(p=>p[0])
 assert.ok(Math.abs((Math.max(...xs)-Math.min(...xs))/2-half*Math.SQRT2)<.3,'the removed solid is the roof outline')
 assert.equal(cityHallSolids.length,2)
 assert.ok(blocked({x,y}))
 const v=(tower[0]+tower[1])/2*S
 assert.ok(blocked({x:x+v,y:y+v}),'stair tower')
 // Street level under the roof edge is open.
 for(const [u,w] of [[-1,0],[1,0],[0,1],[0,-1]])assert.ok(!blocked({x:x+u*(half*1.2),y:y+w*(half*1.2)}))
 // The solid clears the sloping glass at head height (1.1 units).
 assert.ok(margin>=1.1*(half-foot)/rise)
})
test('walking and running at City Hall from every side stops beside the glass',()=>{
 for(const run of [false,true])for(let i=0;i<32;i++){
  const a=i*Math.PI/16,p={x:x+22*Math.cos(a),y:y+22*Math.sin(a),vx:0,vy:0,energy:100,hunger:100}
  if(blocked(p))continue
  for(let k=0;k<900&&!(k>40&&Math.hypot(p.vx,p.vy)<1e-6);k++)move(p,{x:-Math.cos(a),y:-Math.sin(a),run},.05)
  assert.ok(!blocked(p))
  if(atTower(p))continue
  const gap=outside(p)
  assert.ok(gap>=margin-1e-6&&gap<margin+.35,`angle ${i}: ${gap}`)
 }
})
test('City Hall leaves sites, spawn and mapped walks open and is shared with the server',()=>{
 assert.ok(!blocked(SPAWN))
 for(const p of places)assert.ok(!blocked(p),p.name)
 for(const p of places.filter(p=>Math.hypot(p.x-x,p.y-y)<80)){const q=safePoint(p.x,p.y);assert.ok(Math.hypot(q.x-p.x,q.y-p.y)<.01)}
 for(const [,,,pts] of geo.lines)for(const [u,v] of pts)
  if(Math.hypot(u-x,v-y)<30)assert.ok(!cityHallSolids.some(s=>contains(u,v,s)))
 // One rule for both ends: the authoritative game moves players with the same module.
 assert.match(readFileSync('client/core/world.js','utf8'),/blocked[^\n]*from ?'\.\.\/geo\/navigation\.js'/)
 assert.match(readFileSync('client/core/game.js','utf8'),/\bmove\b[^\n]*from ?'\.\/world\.js'|from ?'\.\/world\.js'/)
})
