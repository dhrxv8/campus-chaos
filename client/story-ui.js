import { cast, chapters, ranks, speech, duration, beats, lessons } from './core/story.js'
import { $, btn, icon, escape } from './ui.js'
import { dist, TIMERS } from './core/config.js'
import { missions } from './core/missions.js'
import { guidePoint } from './geo/walks.js'
import { sites } from './core/world.js'
import { beep } from './audio.js'

import { say, silence } from './dialogue.js'
export { silence }
const sterling = { voices: ['Nathan', 'Daniel'], pitch: .96, rate: .98 }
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
  let stage, started, lastBeat, lastFrame, elapsed, impact, chirped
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
      chirped = 0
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
    // Two cheerful beeps from the scooter, then one that is less cheerful.
    const chirp = elapsed>=beats.crash-1.8 ? 2 : elapsed>=beats.scooter+1.7 ? 1 : 0
    if (chirp > chirped) {
      chirped=chirp
      for(const j of [0,1])beep(chirp>1?190:880,j*.16,chirp>1?.3:.09,.05,chirp>1?'sawtooth':'square')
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
  const item = chapters[index]
  const progress = chapters.map((chapter, i) => `<li class="${i < index ? 'done' : ''}" ${i === index ? 'aria-current="step"' : ''}>${chapter.title}${i < index ? ' <span>✓</span>' : ''}</li>`).join('')
  return `<section class="tile arc"><b>${item ? 'Story · Chapter ' + (index + 1) + ' of ' + chapters.length : 'Story complete'}</b>` +
    (item ? '<p>' + item.brief + '</p>' + btn('story', index ? 'Continue story' : 'Start story', 'primary') : '<p>' + ranks[index] + '</p>') +
    '<ol class="chapter-list">' + progress + '</ol></section>'
}

export function chapterResult(m) {
  const current = chapters[m.story]
  if (!current || m.chapter <= m.story) return ''
  const next = chapters[m.chapter]
  return `<section class="arc chapter-result"><b>${next ? 'Chapter ' + (m.story + 1) + ' complete · ' + ranks[m.chapter] : 'Story complete · ' + ranks[m.chapter]}</b><p>${current.ending}</p></section>` +
    (next ? '<p>' + next.brief + '</p>' + btn('story', 'Next chapter · ' + next.title, 'primary') : '')
}

const touch = () => !!globalThis.matchMedia?.('(pointer:coarse)').matches
// Which controls to name. A plugged-in gamepad wins, since somebody plugged it in.
export const device = () => Array.from(globalThis.navigator?.getGamepads?.() || []).some(Boolean) ? 'pad' : touch() ? 'touch' : 'keys'
const moving = {
  keys: '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> walk · <kbd>Shift</kbd> run · <kbd>J</kbd> missions',
  touch: 'Push the stick to walk, all the way to run · Missions is up top',
  pad: 'Left stick walks · RB runs · Y opens missions',
}
// Mission hints are written for a keyboard. Say the button the player actually has.
export function buttons(text, kind = device()) {
  if (kind === 'keys') return text
  const act = kind === 'pad' ? 'X' : 'Act', use = kind === 'pad' ? 'A' : 'E', press = kind === 'pad' ? 'Press ' : 'Tap '
  return text.replace(/\b(Press|press|Use) (Space|E)\b/g, (m, verb, key) => (verb === 'press' ? press.toLowerCase() : press) + (key === 'E' ? use : act)).replace(/\bSpace\b/g, act)
}
const lines = {
  walk: [[0, 'Stop that scooter! It has my podium AND the master schedule!'], [4.2, 'Freshmen: if a podium passes you, you did not see a podium.']],
  story: [[0, 'Stop that scooter! It just enrolled you in an 8 AM!'], [4.2, 'Run to class. I will run after whatever that is.']],
}
// Sterling’s shout over the live campus, then how to move, until the player has actually moved.
export function welcome(view, story) {
  let box, name, says, help, began, from, shown, chased = false
  return (ms, p, busy) => {
    if (busy) {
      if (box) box.hidden = true
      return true
    }
    if (!box) {
      box = document.createElement('div')
      box.id = 'skit'
      box.className = 'dark'
      box.setAttribute('role', 'status')
      ;[name, says, help] = ['b', 'p', 'small'].map((tag) => document.createElement(tag))
      name.textContent = 'President Sterling'
      box.append(name, says, help)
      $('#game').append(box)
    }
    began ??= ms
    from ??= { x: p.x, y: p.y }
    const age = (ms - began) / 1000
    if (age > 1 && !chased) {
      chased = true
      view?.runaway?.()
    }
    const line = age < 1 || age >= 9 ? '' : lines[story ? 'story' : 'walk'].findLast(([at]) => age - 1 >= at)[1]
    if (line !== shown) {
      shown = line
      says.textContent = line
      name.hidden = says.hidden = !line
      if (line) beep(520, 0, .07, .03, 'triangle')
    }
    const walked = Math.hypot(p.x - from.x, p.y - from.y) > 4, keys = walked || story ? '' : moving[device()]
    if (help.innerHTML !== keys) help.innerHTML = keys
    box.hidden = !line && !keys
    const over = age >= 9 && (walked || story || age > 40)
    if (over) box.remove()
    return !over
  }
}
const arrows = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖']
// Which way to walk, as seen by the camera: up is straight ahead.
export const heading = (p, to, yaw = 0) => arrows[(Math.round((Math.atan2(to.x - p.x, p.y - to.y) + yaw) / (Math.PI / 4)) % 8 + 8) % 8]
// The line under a mission: which way, what, and how far. On the spot itself there
// is nowhere to point (an arrow there showed only the camera's angle), so it says so.
export function whereTo(p, mark, yaw) {
  if (p.zone) return mark.name
  const far = dist(p, mark)
  if (far < 1) return mark.name + ' · here'
  return heading(p, far > 2 ? guidePoint(p, mark) : mark, yaw) + ' ' + mark.name + ' · ' + Math.ceil(far * 1.6) + ' m'
}
let trackedTask, trackedDone = 0, cueUntil = 0
function changeText(id, value) {
  const node = $(id)
  if (node.textContent !== value) node.textContent = value
}

export function missionHud(state, now) {
  const p = state.me, m = p.task
  $('#quest').hidden = !m
  if (!m) {
    trackedTask = undefined
    return
  }
  const done = m.done ?? 0
  const cue = $('#questCue')
  if (trackedTask !== m.id) {
    trackedTask = m.id
    cueUntil = 0
  } else if (done > trackedDone && m.milestone) {
    changeText('#questCue', '✓ ' + m.milestone)
    cueUntil = now + 3400
  }
  trackedDone = done
  cue.hidden = now >= cueUntil
  const title = chapters[m.story]
  const left = Math.max(0, Math.ceil(m.left))
  const mark = m.mark || sites[m.goal]
  changeText('#questContext', title ? 'Chapter ' + (m.story + 1) + ' of ' + chapters.length + ' · ' + title.title : missions[m.i][0])
  changeText('#questClock', Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'))
  changeText('#questTitle', m.objective || missions[m.i][0])
  const far = mark && !p.zone ? dist(p, mark) : 0
  changeText('#questWhere', mark ? whereTo(p, mark, state.yaw) : '')
  changeText('#questHint', buttons(m.hint || ''))
  const progress = $('#questSteps'), total = m.total ?? 0
  progress.hidden = total < 2
  if (!progress.hidden) {
    const pips = Array.from({ length: total }, (_, i) => `<i class="${i < done ? 'done' : i === done ? 'now' : ''}"></i>`).join('')
    if (progress.innerHTML !== pips) progress.innerHTML = pips
  }
  let help = ''
  const kind = device()
  if (m.i === 0) help = kind === 'pad' ? 'Left stick to walk · Hold RB to sprint' : kind === 'touch' ? 'Push the stick to its edge to sprint · Tap the map for the route' : 'Move with WASD · Hold Shift to sprint · B opens the campus map'
  else if (!p.zone && !p.vehicle && far > 15 && (m.i === 2 || (m.i === 1 && done < 3))) {
    // Nobody should find out at minute five that this was never a walk.
    help = (far > 90 ? 'Too far to walk. ' : '') + (kind === 'keys' ? 'Press U to summon a scooter' : 'Tap Summon scooter for a ride')
  }
  changeText('#questHelp', help)
  changeText('#questStatus', m.status || '')
  $('#questAction').hidden = !m.action
  changeText('#questActionText', m.action || '')
  const answers = $('#questAnswers')
  answers.hidden = !m.answers
  if (m.answers) {
    const picks = m.choices?.map((label, i) => ['' + i, label, i + 1]) ?? [['yes', 'True', 'Z'], ['no', 'False', 'X']]
    const html = picks.map(([value, label, key]) => btn('exam:' + value, escape(label) + ' <kbd>' + key + '</kbd>')).join('')
    if (answers.drawn !== html) answers.innerHTML = answers.drawn = html
    answers.className = m.choices ? 'choices' : ''
  }
  const standing = state.race?.length > 1 ? state.race.map((q, i) => (i + 1) + '. ' + q.name).join(' · ') : ''
  changeText('#questRace', standing)
}
// A short hands-on tutorial that runs in the live world before the first mission,
// so nobody learns the controls while the roll call clock is running.
export function orientation(view, chapter = 0) {
  // The 2D view has no camera to turn.
  const steps = lessons.filter(l => view || l.key !== 'look')
  let index = 0, last, progress
  const reset = () => { progress = { moved: 0, turned: 0, sprinted: 0 }; last = null }
  reset()
  const draw = () => {
    const step = steps[index]
    if (!step) {
      // Returning players can ask to practice before a later chapter.
      $('#lesson').innerHTML = chapter
        ? '<small>Chapter ' + (chapter + 1) + ' of ' + chapters.length + '</small><b>' + chapters[chapter].title + '</b><p>' + chapters[chapter].brief + '</p>' + btn('skipLesson', 'Start mission', 'primary')
        : '<small>Chapter 1 of ' + chapters.length + '</small><b>Get to roll call</b><p>Follow the gold route to Murdock Lecture Hall. The ' + TIMERS[0] + '-second clock starts when you’re ready.</p>' + btn('skipLesson', 'Start roll call', 'primary')
      return
    }
    $('#lesson').hidden = false
    $('#lesson').innerHTML = '<small>Freshman orientation · '+(index+1)+' of '+steps.length+'</small><b>'+step.title+'</b>'+
      '<p>'+step[device()]+'</p>'+(chapter?'':'<small>Then: roll call at Murdock Lecture Hall. Gold marker.</small>')+'<div class="pips">'+steps.map((_, i)=>'<i class="'+(i<index?'done':i===index?'now':'')+'"></i>').join('')+'</div>'+
      btn('skipLesson', chapter ? 'Skip to the mission' : 'Skip to roll call')
  }
  draw()
  return {
    tick(p, yaw, sprinting) {
      if (index >= steps.length) return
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
    },
    end() { $('#lesson').hidden = true },
  }
}
