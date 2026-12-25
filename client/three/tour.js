import {sites} from '../core/world.js'
import {elevation,safePoint} from '../geo/navigation.js'
function outside(id,dx,dz,h,aim,fov,hour){
 const {cx,cy,name}=sites[id],{x,y}=safePoint(cx+dx,cy+dz)
 return {name,eye:[x,elevation(x,y)+h,y],target:[cx,elevation(cx,cy)+aim,cy],fov,hour}
}
export const views=[
 outside('main',-6,-34,2.1,4.9,55,14.74),
 outside('palm',-.52,6.5,1.18,1.43,62,10.59),
 outside('hayden',20,50,3.8,4,66,9.66),
 {name:'Hayden Reading Room',zone:'hayden',eye:[6.79,1.129,1.266],target:[-5.9,1.072,.37],fov:64,hour:10.66},
 outside('mu',-41,0,1.72,4.7,65,15.33),
 outside('stadium',63,113,82,0,66,16.5),
 outside('gammage',-33,36,3.4,6.2,62,15.4),
 outside('lake',9,98,4,4,58,17.61),
 outside('hill',-88,89,48,-6,58,16.15),
 outside('mill',1.4,25,1.38,3,66,19.18)
]
export function tourUI(view, $) {
  let index = -1
  const bar = $('#tourbar'),
    lobby = $('#lobby')
  function select(i) {
    index = (i + views.length) % views.length
    const shot = views[index]
    view.shot(shot)
    $('#sight').textContent = shot.name
    $('#tourcount').textContent =
      'TEMPE   /   ' +
      String(index + 1).padStart(2, '0') +
      '  OF  ' +
      String(views.length).padStart(2, '0')
    bar.hidden = false
    lobby.hidden = true
  }
  const stop = () => {
    index = -1
    view.shot(null)
    bar.hidden = true
    lobby.hidden = false
    $('#tour').focus()
  }
  $('#tour').onclick = () => select(0)
  $('#endtour').onclick = stop
  $('#prevsight').onclick = () => select(index - 1)
  $('#nextsight').onclick = () => select(index + 1)
  window.addEventListener('keydown', (e) => {
    if (index < 0) return
    if (e.key === 'ArrowLeft') select(index - 1)
    if (e.key === 'ArrowRight') select(index + 1)
    if (e.key === 'Escape') {
      // Otherwise the title screen reads the same key press as "skip intro".
      e.stopImmediatePropagation()
      stop()
    }
  })
}
