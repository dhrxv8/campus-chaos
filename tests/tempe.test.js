import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {geo} from '../client/geo/tempe.js'
import {coordinates,project,benches,blocked,tram,elevation,path} from '../client/geo/navigation.js'
import {facilities} from '../client/geo/facilities.js'
import {places,sites,move,findPlaces,mapSite} from '../client/core/world.js'
import {guide} from '../client/geo/walks.js'
import {SPAWN,dist} from '../client/core/config.js'
import {Game} from '../client/core/game.js'
import {issue,visitor,profiles} from '../server/identity.js'
import {pack,unpack} from '../client/core/wire.js'
import {earthMatrix} from '../client/geo/imagery.js'

test('campus search finds each ASU marker by key and shared building code, even across campus', () => {
  for (const id of Object.keys(facilities)) {
    const site = sites[id]
    assert.equal(findPlaces(' ' + id.toLowerCase() + ' ', SPAWN)[0], site, id)
    assert.ok(findPlaces(site.code, sites.stadium).includes(site), site.code + ' should include ' + id)
  }
  const legacy = sites.w544817159
  assert.equal(mapSite(legacy.pinX, legacy.pinY), sites.HLMK)
  assert.deepEqual(findPlaces('College Avenue Commons', SPAWN), [sites.HLMK])
  assert.equal(findPlaces('CAVC', SPAWN)[0], sites.HLMK)
  assert.deepEqual(findPlaces(' ', SPAWN), [])
})
test('the map guide gets around the new stands, screens and doorways on foot', () => {
  assert.ok(dist(sites.PS9, sites.UGB) > 40, 'the parking entrance is on 10th Street')
  for (const [start, end] of [
    [SPAWN, sites.STAUF], [SPAWN, sites.ALBER], [SPAWN, sites.PS9], [SPAWN, sites.WTC],
    [sites.STADS, sites.VDSCB], [sites.VDSB, sites.STADS], [sites.X62, sites.INTDSA144],
  ]) {
    const route = guide(start, end)
    assert.ok(route.length, 'no route to ' + end.id)
    assert.equal(dist(route[0], start), 0)
    assert.equal(dist(route.at(-1), end), 0)
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1], b = route[i], steps = Math.ceil(dist(a, b) / .05)
      for (let j = 1; j <= steps; j++) {
        const p = { x: a.x + (b.x - a.x) * j / steps, y: a.y + (b.y - a.y) * j / steps }
        assert.ok(!blocked(p), 'wall on route to ' + end.id + ' at ' + [p.x, p.y])
      }
    }
  }
})
test('geographic anchor, true walking speed, access zones and scale',()=>{
 const {lat,lon}=coordinates(SPAWN)
 assert.ok(Math.abs(lat-33.418438)<.000002&&Math.abs(lon+111.932708)<.000002)
 assert.ok(path(SPAWN.x,SPAWN.y))
 assert.ok(places.length>=310)
 for(const p of places)assert.equal(blocked(p),false,p.name)
 for(const [id,latitude,longitude] of [['hayden',33.418998,-111.934676],['mu',33.417664,-111.934363],['main',33.42056,-111.933972]]){
   const p=project(latitude,longitude)
   assert.ok(dist(p,{x:sites[id].cx,y:sites[id].cy})<.01)
 }
 assert.ok(Math.abs(dist(SPAWN,{x:sites.mu.cx,y:sites.mu.cy})*1.6-176)<3)
 const p={...SPAWN}
 for(let i=0;i<20;i++)move(p,{x:0,y:-1},.05)
 assert.ok(Math.abs(dist(SPAWN,p)*1.6-1.6)<.01)
 assert.ok(elevation(sites.hill.x,sites.hill.y)*1.6>90)
 assert.ok(earthMatrix().elements.every(Number.isFinite))
 assert.ok(geo.triangles.length>60000&&geo.buildings.length>2000)
 assert.ok(blocked({x:sites.lake.cx,y:sites.lake.cy}))
 assert.ok(dist(tram(1),tram(2))>7)
})
test('walls and tree collision, jump and bench pose reach nearby clients',()=>{
 const g=new Game(()=>{}),p=g.add('p',{}),q=g.add('q',{})
 g.action(p,{t:'jump'});const tick=p.jumpAt;g.tick(.05);g.action(p,{t:'jump'})
 assert.equal(p.jumpAt,tick)
 assert.ok(geo.trees.some(([x,y])=>blocked({x,y})))
 assert.ok(geo.walls.some(([[[x,y]]])=>blocked({x,y})))
 const seat=benches.find(b=>!blocked({x:b.x,y:b.y+.392}))
 assert.ok(blocked(seat))
 for(let i=0;i<17;i++)g.tick(.05)
 for(const a of [p,q])Object.assign(a,{x:seat.x,y:seat.y+.5})
 g.action(p,{t:'sit'});assert.equal(p.seated,seat.index)
 g.action(q,{t:'sit'});assert.equal(q.seated,null??undefined)
 g.action(p,{t:'dress',key:'shoes',i:2})
 const frame=unpack(pack(g.snapshot(q),{}),{})
 assert.equal(frame.players[0].seated,seat.index)
 assert.equal(frame.players[0].shoes,2)
 g.action(p,{t:'input',x:1,y:0});g.tick(.05);assert.equal(p.seated,null)
})
test('a rear approach seats the player in front of the same backrest for both clients',()=>{
 const g=new Game(()=>{}),p=g.add('p',{}),q=g.add('q',{})
 const seat=benches.find(b=>[.392,-.6,.6].every(d=>!blocked({x:b.x,y:b.y+d})))
 assert.ok(seat)
 Object.assign(q,{x:seat.x+1,y:seat.y})
 for(const approach of [-.6,.6]){
  Object.assign(p,{x:seat.x,y:seat.y+approach})
  g.action(p,{t:'sit'})
  // Walked there, round the end from behind.
  for(let i=0;i<120&&p.seated==null;i++)g.tick(.05)
  assert.equal(p.seated,seat.index)
  assert.ok(p.y>seat.y)
  const seen=unpack(pack(g.snapshot(q),{}),{}).players.find(o=>o.id===p.id)
  assert.equal(seen.seated,seat.index)
  assert.equal(seen.sitSide,1)
  g.action(p,{t:'sit'})
  assert.equal(p.seated,null)
 }
})
test('room chat travels to Mill while proximity chat and avatar data stay local',()=>{
 const received=[],g=new Game((p,m)=>received.push([p.id,m])),p=g.add('a',{}),q=g.add('b',{})
 q.x=sites.mill.x;q.y=sites.mill.y
 g.action(p,{t:'chat',text:'local'});assert.equal(received.length,1)
 assert.equal(g.snapshot(p).players.length,0)
 g.time+=2;g.action(p,{t:'chat',global:true,text:'meet downtown'})
 assert.equal(received.at(-1)[0],'b');assert.equal(received.at(-1)[1].global,true)
 q.blocks.add(p.id);g.time+=2;g.action(p,{t:'chat',global:true,text:'blocked'})
 assert.equal(received.at(-1)[0],'a')
})
test('persistent cookie identities keep guest progress through restart and isolate extra tabs',()=>{
 const dir=mkdtempSync(join(tmpdir(),'tempe-'))
 try{
  const h={}
  issue({headers:{},socket:{encrypted:true}},{setHeader:(k,v)=>h[k]=v})
  assert.match(h['Set-Cookie'],/HttpOnly.*Secure/)
  const id=visitor({headers:{cookie:h['Set-Cookie']}})
  assert.equal(id.length,64)
  const db=profiles(dir),p={cash:37,gpa:3.5,look:2,owned:[],score:80,pack:1}
  assert.ok(db.attach(id,p));assert.equal(db.attach(id,{}),false)
  db.release(id,p);db.flush()
  const q={look:2}
  assert.ok(profiles(dir).attach(id,q));assert.equal(q.cash,37);assert.equal(q.pack,1)
 }finally{rmSync(dir,{recursive:true,force:true})}
})
