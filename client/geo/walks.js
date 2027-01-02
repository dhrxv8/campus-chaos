import {geo} from './tempe.js'
import {Grid,blocked,openWalk} from './navigation.js'
import {dist, SPAWN} from '../core/config.js'
// Adjacency is by shared edges. Equal x/y points at a single corner never connect two sidewalks.
let network
function build(){
 const nodes=[],edges=new Map(),grid=new Grid()
 const key=([x,y])=>Math.round(x*100)*200000+Math.round(y*100)
 for(let i=0;i<geo.triangles.length;i+=3){
  const verts=geo.triangles.slice(i,i+3).map(j=>geo.vertices[j])
  const node={x:0,y:0,links:[]}
  for(let k=0;k<3;k++){
   const [x,y]=verts[k],[u,v]=verts[(k+1)%3]
   node.x+=x/3;node.y+=y/3
   const a=key(verts[k]),b=key(verts[(k+1)%3]),id=Math.min(a,b)+'/'+Math.max(a,b)
   if(a===b)continue
   const other=edges.get(id)
   if(other){
    const gate={x:(x+u)/2,y:(y+v)/2}
    if(!blocked(gate)){
     node.links.push({other,gate});other.links.push({other:node,gate})
    }
   }else edges.set(id,node)
  }
  nodes.push(node)
  grid.add(node,verts,4)
 }
 // Which pieces of sidewalk join up, so a search for somewhere cut off ends at once.
 let piece=0
 for(const first of nodes){
  if(first.piece!==undefined)continue
  first.piece=++piece
  for(const queue=[first];queue.length;)for(const {other} of queue.pop().links)if(other.piece===undefined){other.piece=piece;queue.push(other)}
 }
 return grid
}
// Corners of the sidewalk graph looked at by the last search, for callers that share out time.
export let searched=0
function clear(a,b){
 const steps=Math.ceil(dist(a,b)/.14)
 for(let k=1;k<steps;k++){
   const s=k/steps
   if(blocked({x:a.x+s*(b.x-a.x),y:a.y+s*(b.y-a.y)}))return false
 }
 return true
}
function closestTri(p){
 let d=Infinity,best
 for(const n of network.at(p.x,p.y)){
   const cost=dist(p,n)
   if(cost<d&&clear(p,n)){d=cost;best=n}
 }
 return best
}
// Which piece of sidewalk a search from here would start on, if any is near enough.
export function pieceAt(p){
 if(blocked(p))return
 if(!network)network=build()
 return closestTri(p)?.piece
}
// Stable Dijkstra/A* heap with lazy rejection of superseded entries.
function push(heap,item){
 let i=heap.length
 while(i){
  const j=(i-1)>>1
  if(heap[j].estimate<=item.estimate)break
  heap[i]=heap[j];i=j
 }
 heap[i]=item
}
function pop(heap){
 const root=heap[0],tail=heap.pop()
 if(heap.length){
  let i=0
  while(i*2+1<heap.length){
    let j=i*2+1
    if(j+1<heap.length&&heap[j+1].estimate<heap[j].estimate)j++
    if(tail.estimate<=heap[j].estimate)break
    heap[i]=heap[j];i=j
  }
  heap[i]=tail
 }
 return root
}
export function walkRoute(start,end,limit=Infinity){
 searched=0
 if(!end||blocked(start)||blocked(end))return []
 if(!network)network=build()
 const from=closestTri(start),to=closestTri(end)
 if(!from||!to||from.piece!==to.piece)return []
 const heap=[{n:from,cost:0,estimate:0}],best=new Map([[from,0]])
 while(heap.length){
  const item=pop(heap),{n,cost}=item
  if(best.get(n)<cost)continue
  if(++searched>limit)return []
  if(n===to){
    const path=[{x:end.x,y:end.y}]
    for(let p=item;p;p=p.prev){
      path.push({x:p.n.x,y:p.n.y})
      if(p.gate)path.push(p.gate)
    }
    path.push({x:start.x,y:start.y})
    return path.reverse()
  }
  for(const {gate,other} of n.links){
   const g=cost+dist(n,gate)+dist(other,gate)
   if(g>=(best.get(other)??Infinity))continue
   best.set(other,g);push(heap,{n:other,gate,cost:g,estimate:g+dist(other,to),prev:item})
  }
 }
 return []
}
// The sidewalk survey predates some walls and posts. Repair only the obstructed
// span for walkers and charge those grid visits against the same search budget.
const directions = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]
export function bypass(start, end, limit) {
  return detour(start, end, 0.65, Math.min(120, limit - searched), true)
}
function detour(start, end, step, budget = 4000, count = false) {
  const heap = [{ x: end.x, y: end.y, u: 0, v: 0, cost: 0, estimate: 0 }]
  const best = new Map([[0, 0]]), stride = Math.ceil(geo.H / step) + 1
  // Bound the search per frame. Weighted A* favours getting to the marker
  // quickly over finding the shortest possible route.
  while (heap.length && budget-- > 0) {
    if (count) searched++
    const at = pop(heap), index = at.u * stride + at.v
    if (at.cost > best.get(index)) continue
    best.set(index, -1)
    if (dist(at, start) < step * 3 && openWalk(start, at, 0)) {
      const path = [{ x: start.x, y: start.y }]
      for (let p = at; p; p = p.prev) path.push({ x: p.x, y: p.y })
      return path
    }
    for (const [dx, dy] of directions) {
      const u = at.u + dx, v = at.v + dy, key = u * stride + v
      const cost = at.cost + step * (dx && dy ? Math.SQRT2 : 1)
      if (cost >= (best.get(key) ?? Infinity)) continue
      const p = { x: end.x + u * step, y: end.y + v * step }
      // A doorway may be flush against the wall. Leave clearance on the rest of the route.
      if (!openWalk(at, p, at.prev ? 0.04 : 0)) continue
      best.set(key, cost)
      push(heap, { ...p, u, v, cost, estimate: cost + 1.65 * dist(p, start), prev: at })
    }
  }
  return []
}
function section(start, end) {
  if (dist(start, end) < 16 && openWalk(start, end)) return [{ x: start.x, y: start.y }, { x: end.x, y: end.y }]
  const route = walkRoute(start, end)
  if (route.length && route.every((p, i) => !i || openWalk(route[i - 1], p))) return route
  // Start at the door so the grid lines up with its opening. If the player
  // is in a narrow space too, try a grid aligned with them instead.
  for (const step of [3, 1.5, 0.7]) {
    const path = detour(start, end, step)
    if (path.length) return path
    const forward = detour(end, start, step)
    if (forward.length) return forward.reverse()
  }
  return []
}
// The sidewalk graph alternates triangle centres with mid-edge gates. A
// walkable line between nearby gates removes needless zigzags in the guide.
// Keep the horizon shorter than guidePoint's 13 units and preserve real bends.
function directionsForPlayer(route) {
  if (route.length < 3) return route
  const result = [route[0]]
  for (let i = 0; i < route.length - 1;) {
    let next = i + 1
    for (let j = i + 2; j < route.length && j <= i + 32; j++) {
      if (dist(route[i], route[j]) > 11) continue
      if (openWalk(route[i], route[j], .14)) next = j
    }
    result.push(route[next])
    i = next
  }
  return result
}
export function markerRoute(start, end) {
  if (!end || blocked(start) || blocked(end)) return []
  const route = section(start, end)
  if (route.length || !dist(start, SPAWN) || !dist(end, SPAWN)) return directionsForPlayer(route)
  // Two narrow courtyards may not share a grid alignment. Palm Walk is
  // a tested open connection to both sides of campus.
  const first = section(start, SPAWN)
  if (!first.length) return []
  const last = section(SPAWN, end)
  return last.length ? directionsForPlayer(first.concat(last.slice(1))) : []
}
let previous = null
export function guide(start, end) {
  if (!end || start.zone) return []
  if (previous?.goalX === end.x && previous.goalY === end.y && dist(previous, start) < 6) return previous.route
  const route = markerRoute(start, end)
  previous = { goalX: end.x, goalY: end.y, x: start.x, y: start.y, route }
  return route
}

let lead
export function guidePoint(start, end) {
  if (start.zone || !end) return end
  if (lead?.goalX === end.x && lead.goalY === end.y && dist(lead, start) < 1.2) return lead.point || end
  const nearby = dist(start, end) < 16 && openWalk(start, end, 0)
  let path = nearby ? [] : guide(start, end)
  // The route opens at the nearest sidewalk node. Standing nearer the one after it means the
  // first is behind you, and the arrow must not send you back for it.
  if (path.length > 2 && dist(start, path[2]) < dist(path[1], path[2]) && openWalk(start, path[2], .08)) path = [path[0], ...path.slice(2)]
  const point = path.findLast((p) => {
    const d = dist(start, p)
    return d >= 2 && d <= 13 && openWalk(start, p, .08)
  })
  lead = { goalX: end.x, goalY: end.y, x: start.x, y: start.y, point }
  return point || end
}
