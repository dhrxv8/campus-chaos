import { cast, chapters, ranks, speech, duration } from './core/story.js'
import { $, btn, icon } from './ui.js'
import { sound, beep } from './audio.js'

// Only local synthetic voices, never a microphone, network speech service or recording.
const synth = globalThis.speechSynthesis
synth?.getVoices()
export function silence() { synth?.cancel() }
function say(text, { pitch = .77, rate = 1.14 } = {}) {
  silence()
  if (!sound()) return
  const voice = synth?.getVoices().find(v => v.localService && /^en[-_]/i.test(v.lang))
  if (!voice || !globalThis.SpeechSynthesisUtterance) return
  const line = new SpeechSynthesisUtterance(text)
  Object.assign(line, { voice, lang: voice.lang, pitch, rate, volume: .88 })
  synth.speak(line)
}
const motifs = [
 'M3 15V11a9 9 0 1118 0v4M3 13h5v8H5l-2-2zm18 0h-5v8h3l2-2z',
 'M7 3h10v6q0 5-5 6-5-1-5-6zM7 5H3q0 6 5 6m9-6h4q0 6-5 6m-4 4v5m-5 1h10',
 'M6 6v12M3 9v6m15-9v12m3-9v6M6 12h12',
 'M12 7Q7 4 2 5v14q6-1 10 2 4-3 10-2V5q-5-1-10 2zm0 0v14',
 'M3 10v5h6l10 5V4L9 10zm6 5 1 6H6l-1-6m16-5v4',
 'M7 18a2 2 0 11-4 0 2 2 0 014 0zm14 0a2 2 0 11-4 0 2 2 0 014 0zM7 18h6l4-7m2 7L15 4h-4',
]
const glyph = i => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+motifs[i]+'"/></svg>'
export function showCast(look) {
  const actor = cast[look]
  $('#role').textContent = '0'+(look+1)+'  /  '+actor.role
  $('#actor').textContent = actor.name
  $('#perk').textContent = actor.perk
  $('#outfit').textContent = actor.name
  $('#signature').innerHTML = icon('sound')+' '+actor.signature+'  ·  7'
  $('#quip').textContent=''
  $('#swatches').innerHTML = cast.map(({name},i) =>
    '<button type="button" aria-pressed="'+(i===look)+'" data-do="look:'+i+'" class="'+(i===look?'chosen':'')+'">'+glyph(i)+name+'</button>'
  ).join('')
}
const said = new Map()
export function quip(i) {
  const actor = cast[i], index = said.get(i) || 0, text = actor.lines[index]
  said.set(i,(index+1)%actor.lines.length)
  say(text, actor)
  return text
}
export function introduction(view, invited) {
  let stage, started, lastBeat, lastFrame, elapsed, impact
  function change(next) {
    silence()
    stage=next
    document.body.dataset.stage=next
    $('#join').hidden = $('#bio').hidden = next !== 'cast'
    $('#title3').hidden = next !== 'poster'
    $('#broadcast').hidden = next !== 'cinema'
    $('#tour').hidden = next === 'cinema'
    view?.cinematic(next === 'cast' ? null : -1)
    if(next === 'cast') $('#startStory').hidden = invited
    if(next === 'cinema'){
      started = lastFrame = performance.now()
      elapsed = 0
      lastBeat = -1
      impact = false
      for (const [j,hz] of [220,330,440,554].entries()) beep(hz,j*.14,.46,.033,'triangle')
      tick(started)
    }
  }
  function tick(ms) {
    if (stage !== 'cinema') return
    // Pause the story clock while backgrounded, including after a suspended tab.
    elapsed += document.hidden ? 0 : Math.max(0,Math.min(.25,(ms-lastFrame)/1000))
    lastFrame = Math.max(ms,lastFrame)
    if(elapsed >= duration) return change('cast')
    view?.cinematic(elapsed)
    const i = speech.findLastIndex(([time])=>elapsed>=time)
    if (i !== lastBeat) {
      $('#line').textContent=speech[i][1]
      say(speech[i][1])
      lastBeat=i
    }
    if (!impact && elapsed>=15.25) {
      impact=true
      for(let i=0;i<7;i++)beep(910-i*118,i*.067,.21,.05,'triangle')
    }
    $('#playhead').style.transform='scaleX('+(elapsed/duration)+')'
  }
  document.addEventListener('visibilitychange',()=>{
    if(stage!=='cinema')return
    silence()
    lastFrame=performance.now()
    if(!document.hidden)lastBeat=-1
  })
  change(invited?'cast':'poster')
  return {change,tick,stage:()=>stage}
}
export function chapterMenu(index) {
  const item=chapters[index]
  return '<section class="tile arc"><b>'+ranks[index]+'</b>'+
    (item?'<p>Chapter '+(index+1)+' / 4 · '+item.title+'</p><p>'+item.brief+'</p>'+
      btn('story',index?'Continue story':'Play story','primary') :
      '<p>Four chapters complete. Replay any mission below.</p>')+'</section>'
}
export function chapterResult(m) {
  const current=chapters[m.story]
  if(!current)return ''
  const next=chapters[m.chapter]
  const cleared=m.chapter>m.story
  return '<section class="arc"><b>'+ranks[m.chapter]+'</b><p>'+
    (cleared?current.ending:'That scooter is still out there. Give it another shot.')+'</p></section>'+
    (next?'<p>'+next.brief+'</p>'+btn('story',(cleared?'Next':'Retry')+' · '+next.title,'primary'):'')
}
export function tutorial(p) {
  const n=p.task?.story
  if(n===undefined)return ''
  const heading='<div class="chapter-tag">'+(n+1)+' / 4 &nbsp; '+chapters[n].title+'</div>'
  if(n!==0)return heading
  const touch=globalThis.matchMedia?.('(pointer:coarse)').matches
  const hint=touch?'Push the stick to its edge to sprint. Tap the map to zoom.':
    'WASD move · Shift sprint · B map'
  return heading+'<div class="guidance">'+hint+'<br>Follow the gold route to roll call.</div>'
}
