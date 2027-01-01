import { cast, chapters, ranks, speech, duration, beats, lessons } from './core/story.js'
import { $, btn, icon } from './ui.js'
import { sound, beep } from './audio.js'

// Only local synthetic voices, never a microphone, network speech service or recording.
const synth = globalThis.speechSynthesis
synth?.getVoices()
export function silence() { synth?.cancel() }
const sterling = { voices: ['Grandpa', 'Reed', 'Daniel'], pitch: .95, rate: 1.08 }
function pick(names = []) {
  const all = synth?.getVoices().filter(v => v.localService && /^en[-_]/i.test(v.lang)) || []
  for (const name of names) {
    const found = all.filter(v => v.name.startsWith(name))
    if (found.length) return found.find(v => /US/i.test(v.lang)) || found[0]
  }
  return all[0]
}
function say(text, { voices, pitch = 1, rate = 1 } = {}, volume = .88) {
  silence()
  if (!sound()) return
  const voice = pick(voices)
  if (!voice || !globalThis.SpeechSynthesisUtterance) return
  const line = new SpeechSynthesisUtterance(text)
  Object.assign(line, { voice, lang: voice.lang, pitch, rate, volume })
  synth.speak(line)
}
// Characters around campus never talk over a line that is already playing.
export function npcVoice(text, voice, volume) {
  const words = text.replace(/\*[^*]*\*|[()]/g, ' ').trim()
  if (words && !synth?.speaking) say(words, voice, volume)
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
  const index = said.get(i) || 0
  said.set(i,(index+1)%cast[i].lines.length)
  return speakLine(i, index)
}
// Friends fade with distance. A muted friend passes volume 0 and stays silent.
export function speakLine(look, index, volume = .88) {
  const actor = cast[look], text = actor?.lines[index]
  if (text && volume > .03) say(text, actor, volume)
  return text
}
export function introduction(view, invited) {
  let stage, started, lastBeat, lastFrame, elapsed, impact
  let preferStory = false
  function change(next, story = false) {
    silence()
    stage=next
    document.body.dataset.stage=next
    $('#join').hidden = $('#bio').hidden = next !== 'cast'
    $('#title3').hidden = next !== 'poster'
    $('#broadcast').hidden = next !== 'cinema'
    $('#tour').hidden = next !== 'poster'
    $('#backTitle').hidden = next !== 'cast' || invited || !view
    $('#replay').hidden = invited || (!!view && next !== 'poster')
    view?.cinematic(next === 'cast' ? null : -1)
    if (next === 'cast') {
      const play = $('#play'), start = $('#startStory')
      start.hidden = invited || !$('#inviteField').hidden
      $('#orientationField').hidden = start.hidden || (!story && !!view)
      // Native Enter in the name field submits the first button in document order.
      if (preferStory !== story) {
        preferStory = story
        start.classList.toggle('primary', story)
        play.classList.toggle('primary', !story)
        $('#join').insertBefore(story ? start : play, story ? play : start)
      }
    }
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
      say(speech[i][1], sterling)
      lastBeat=i
    }
    if (!impact && elapsed>=beats.crash) {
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
  // The compatibility renderer has no stage, so it opens on character select.
  $('#brand').hidden = !!view
  change(invited || !view ? 'cast' : 'poster')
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
  return heading+'<div class="guidance">Follow the gold marker. '+(touch()?'Push the stick to its edge':'Move with WASD · Hold Shift')+' to sprint.</div>'
}
const touch = () => !!globalThis.matchMedia?.('(pointer:coarse)').matches
// A short hands-on tutorial that runs in the live world before the first mission,
// so nobody learns the controls while the roll call clock is running.
export function orientation(view) {
  // The 2D view has no camera to turn.
  const steps = lessons.filter(l => view || l.key !== 'look')
  let index = 0, last, progress
  const reset = () => { progress = { moved: 0, turned: 0, sprinted: 0, signed: false, mapped: false }; last = null }
  reset()
  const draw = () => {
    const step = steps[index]
    $('#lesson').hidden = !step
    if (!step) return
    $('#lesson').innerHTML = '<small>Freshman orientation · '+(index+1)+' of '+steps.length+'</small><b>'+step.title+'</b>'+
      '<p>'+(touch()?step.touch:step.keys)+'</p><div class="pips">'+steps.map((_, i)=>'<i class="'+(i<index?'done':i===index?'now':'')+'"></i>').join('')+'</div>'+
      btn('skipLesson','Skip tutorial')
  }
  draw()
  return {
    note(key) { progress[key] = true },
    // Returns true once every step is complete.
    tick(p, yaw, sprinting) {
      if (last) {
        const step = Math.hypot(p.x-last.x, p.y-last.y)
        if (step < 2) progress.moved += step
        if (step < 2 && step > .001 && sprinting) progress.sprinted += step
        progress.turned += Math.abs(Math.atan2(Math.sin(yaw-last.yaw), Math.cos(yaw-last.yaw)))
      }
      last = { x: p.x, y: p.y, yaw }
      if (steps[index]?.test(progress)) {
        beep(740, 0, .12, .04, 'triangle'); beep(988, .09, .16, .04, 'triangle')
        index++
        reset()
        draw()
      }
      return index >= steps.length
    },
    end() { index = steps.length; draw() },
  }
}
