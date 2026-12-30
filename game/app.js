'use strict'
const ui = id => document.getElementById(id)
const ocean = ui('ocean')
const panel = document.querySelector('dialog')
const engine = new Engine()
const audio = new DiveAudio()
const profile = new Profile()
const data = profile.data
audio.muted = !data.sound
ui('sound').checked = data.sound
ui('sound').onchange = () => {
  data.sound = ui('sound').checked
  audio.muted = !data.sound
  profile.save()
  audio.enable()
}
const renderer = new Renderer(ocean)
const names = ['Raywing', 'Bumble', 'Twinfin', 'Ghost Ray', 'Nautilus', 'Inferno', 'Golden Bumble']
const goals = ['', '', '', 'Clear dive 2', 'Clear dive 4', 'Clear dive 6', 'No damage or retries']
let model = 1

function select(index) {
  if (!profile.unlocked(index)) return
  model = index
  renderer.preview(ui('featured'), model)
  Array.from(ui('fleet').children).forEach((button,i) => button.setAttribute('aria-pressed', i === model))
}
names.forEach((name,i) => {
  const button = document.createElement('button')
  const preview = document.createElement('canvas')
  preview.width = 600
  preview.height = 265
  const lock = document.createElement('span')
  lock.textContent = goals[i]
  button.append(preview, name, lock)
  ui('fleet').append(button)
  renderer.preview(preview, i)
  button.onclick = () => {
    select(i)
    data.vehicle = model
    profile.save()
  }
})
select(data.vehicle)
engine.sensitivity = data.gain
ui('gain').value = data.gain
ui('value').value = data.gain + '×'
ui('gain').oninput = () => {
  data.gain = engine.sensitivity = Number(ui('gain').value)
  profile.save()
  ui('value').value = engine.sensitivity + '×'
}
ui('settings').onclick = () => {
  Array.from(ui('fleet').children).forEach((button,i) => {
    button.disabled = !profile.unlocked(i)
    button.lastChild.hidden = !button.disabled
  })
  ui('records').textContent = 'Campaign best ' + data.best + '  ·  ' + (data.cleared === 6
    ? 'Endless best ' + data.endlessBest + '  ·  Deepest dive ' + data.deepest
    : 'Clear dive 6 to unlock Endless') + (profile.available ? '' : '  ·  Session only')
  engine.settings(true)
  panel.showModal()
}
ui('done').onclick = () => panel.close()
panel.onclose = () => {
  engine.settings(false)
  ui('settings').blur()
  previous = null
}

engine.reduced = ui('motion').checked = data.reduced
ui('motion').onchange = () => {
  engine.reduced = data.reduced = ui('motion').checked
  profile.save()
}
ui('full').hidden = !document.fullscreenEnabled
ui('full').onclick = async () => {
  ui('full').blur()
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    ui('full').hidden = true
  }
}
document.onfullscreenchange = () => {
  const label = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen'
  ui('full').title = label
  ui('full').setAttribute('aria-label', label)
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) engine.pause()
})

function togglePause() {
  if (engine.state === 'playing') engine.pause()
  else if (engine.state === 'paused') engine.resume()
}
ui('pause').onclick = () => { togglePause(); ui('pause').blur() }
let home = true
let recorded = false
let reward = ''
function menu() {
  home = true
  engine.reset()
  previous = null
}
ui('home').onclick = menu
function launch(endless, checkpoint) {
  home = false
  engine.reset(endless)
  if (checkpoint) {
    const {wave,score,hp,flawless,retries} = checkpoint
    engine.loadDive(wave,score,hp)
    engine.flawless = flawless
    engine.retries = retries
  }
  previous = null
}
ui('new').onclick = () => launch(false)
ui('endless').onclick = () => launch(true)
ui('action').onclick = () => {
  audio.enable()
  if (home && data.checkpoint) return launch(false, data.checkpoint)
  home = false
  if (engine.state === 'paused') return engine.resume()
  if (engine.state === 'results') {
    if (!engine.hp && engine.endless) return launch(true)
    if (!engine.hp) engine.retry()
    else if (engine.final) return menu()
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
  ui('featured').hidden = paused || finished
  const victory = finished && hp && final
  ui('new').hidden = !(home && data.checkpoint)
  ui('endless').hidden = !(data.cleared === 6 && (home || victory))
  ui('home').hidden = home || victory || state === 'playing'
  ui('news').textContent = finished ? reward : ''
  if (victory) action = 'Main menu'
  if (home && data.checkpoint) {
    title = 'Welcome back'
    goal = 'Campaign checkpoint  ·  ' + data.checkpoint.score + ' points'
    action = 'Continue dive ' + data.checkpoint.wave
    ui('region').textContent = 'SEA QUEST'
  } else if (engine.endless) {
    ui('region').textContent = 'ENDLESS · ' + wave + '  /  ' + level.region.toUpperCase()
    if (finished && !hp) {
      title = 'Run complete'
      goal = score + ' points · Best ' + data.endlessBest
      action = 'Play again'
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
  const changed = state !== previous
  if (changed) {
    if (state === 'playing' || state === 'ready') recorded = false
    if (state === 'results' && !recorded) {
      const before = names.map((_,i) => profile.unlocked(i))
      const hadEndless = data.cleared === 6
      profile.record(engine)
      const gained = names.filter((_,i) => profile.unlocked(i) && !before[i])
      if (!hadEndless && data.cleared === 6) gained.push('Endless')
      reward = gained.length ? 'Unlocked · ' + gained.join(' + ') : ''
      recorded = true
    }
    ui('overlay').classList.toggle('victory', state === 'results' && engine.final && engine.hp > 0)
    ui('overlay').hidden = ['playing','settings'].includes(state)
    ui('pause').disabled = !['playing','paused'].includes(state)
    ui('pause').textContent = state === 'paused' ? 'Resume' : 'Pause'
    showSummary(state)
    previous = state
  }
  audio.observe(engine)
  if (changed || state === 'playing') renderer.draw(engine,model)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
