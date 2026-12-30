'use strict'
const ui = id => document.getElementById(id)
const ocean = ui('ocean')
const panel = document.querySelector('dialog')
const engine = new Engine()
const audio = new DiveAudio()
ui('sound').onchange = () => {
  audio.muted = !ui('sound').checked
  audio.enable()
}
const renderer = new Renderer(ocean)
const names = ['Raywing', 'Bumble', 'Twinfin']
let model = 1

function select(index) {
  model = index
  Array.from(ui('fleet').children).forEach((button,i) => button.setAttribute('aria-pressed', i === model))
}
names.forEach((name,i) => {
  const button = document.createElement('button')
  const preview = document.createElement('canvas')
  preview.width = 600
  preview.height = 265
  button.append(preview, name)
  ui('fleet').append(button)
  renderer.preview(preview, i)
  button.onclick = () => {
    select(i)
    try { localStorage.setItem('sea-quest.vehicle', name) } catch {}
  }
})
try {
  const index = names.indexOf(localStorage.getItem('sea-quest.vehicle'))
  if (index >= 0) model = index
} catch {}
select(model)
ui('gain').oninput = () => {
  engine.sensitivity = Number(ui('gain').value)
  ui('value').value = engine.sensitivity + '×'
}
ui('settings').onclick = () => {
  engine.settings(true)
  panel.showModal()
}
ui('done').onclick = () => panel.close()
panel.onclose = () => {
  engine.settings(false)
  ui('settings').blur()
}

function togglePause() {
  if (engine.state === 'playing') engine.pause()
  else if (engine.state === 'paused') engine.resume()
}
ui('pause').onclick = () => { togglePause(); ui('pause').blur() }
ui('action').onclick = () => {
  audio.enable()
  if (engine.state === 'paused') return engine.resume()
  if (engine.state === 'results') {
    if (!engine.hp) engine.retry()
    else if (engine.final) engine.reset()
    else engine.next()
    return
  }
  engine.start()
}
function aim(e) {
  const rect = ocean.getBoundingClientRect()
  engine.aim((e.clientX-rect.left)*1280/rect.width,(e.clientY-rect.top)*720/rect.height)
}
ocean.onpointermove = aim
ocean.onpointerdown = e => {
  if (e.isPrimary && e.button === 0) { aim(e); engine.fire() }
}
ocean.onpointerleave = ocean.onpointercancel = () => engine.leave()
window.onkeydown = e => {
  if (panel.open || e.altKey || e.ctrlKey || e.metaKey) return
  const key = e.key.toLowerCase()
  if (key === ' ' && e.target instanceof HTMLButtonElement) return
  if (key === ' ' || key.startsWith('arrow')) e.preventDefault()
  if (e.repeat) return
  if (key === 'p' || key === 'escape') togglePause()
  else if (key === 'enter' && !ui('overlay').hidden && e.target === document.body) ui('action').click()
  else if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' '].includes(key)) engine.key(key,true)
}
window.onkeyup = e => engine.key(e.key.toLowerCase(),false)
window.onblur = () => engine.pause()

function showSummary(state) {
  const {wave,level,hp,score,clean,final} = engine
  const finished = state === 'results'
  const paused = state === 'paused'
  ui('region').textContent = level.region.toUpperCase() + ' · ' + String(wave).padStart(2,'0')
  document.title = 'Sea Quest • ' + level.name
  let title = level.name
  let action = 'Start dive'
  let goal = level.hint
  if (paused) {
    title = 'Paused'
    action = 'Resume'
    goal = 'Gather the gold pearls and reach the glowing ring below.'
  } else if (finished) {
    if (!hp) {
      title = 'Dive ended'
      action = 'Retry dive'
      goal = 'Restart this dive with three hearts and ' + engine.entryScore + ' points.'
    } else {
      title = final ? 'Descent complete' : 'Dive complete'
      action = final ? 'Play again' : 'Next dive'
      goal = score + ' points  ·  ' + (clean ? 'Clean dive +250' : 'Hull repaired +1')
    }
  }
  ui('title').textContent = title
  ui('action').textContent = action
  ui('goal').textContent = goal
}

let previous, last = performance.now()
function frame(now) {
  engine.update(Math.min(.05,(now-last)/1000))
  last = now
  const state = engine.state
  if (state !== previous) {
    ui('overlay').classList.toggle('victory', state === 'results' && engine.final && engine.hp > 0)
    ui('overlay').hidden = ['playing','settings'].includes(state)
    ui('pause').disabled = !['playing','paused'].includes(state)
    ui('pause').textContent = state === 'paused' ? 'Resume' : 'Pause'
    showSummary(state)
    previous = state
  }
  audio.observe(engine)
  renderer.draw(engine,model)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
