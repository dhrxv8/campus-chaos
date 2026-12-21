import {geo} from './tempe.js'
import {Grid,blocked} from './navigation.js'
import {dist} from '../core/config.js'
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
 return grid
}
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
export function walkRoute(start,end){
 if(!end||blocked(start)||blocked(end))return []
 if(!network)network=build()
 const from=closestTri(start),to=closestTri(end)
 if(!from||!to)return []
 const heap=[{n:from,cost:0,estimate:0}],best=new Map([[from,0]])
 while(heap.length){
  const item=pop(heap),{n,cost}=item
  if(best.get(n)<cost)continue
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
let previous=null
export function guide(start,end){
 if(!end||start.zone)return []
 if(previous?.id===end.id&&dist(previous,start)<6)return previous.route
 const route=walkRoute(start,end)
 previous={id:end.id,x:start.x,y:start.y,route}
 return route
}
