// World coordinates are 1280 × 720. Times and velocities use seconds.
const LEVELS = [
  {
    name:'First Light', region:'Abyssal Bloom', hint:'Collect gold pearls to stun jellies. Enter the ring below after the last pearl.',
    pearls:[[839,434],[990,567],[436,509],[247,422],[252,199],[510,153],[774,203],[1050,312]],
    hunters:[[374,310],[932,161],[849,530]],
    urchins:[], speed:67
  },
  {
    name:'Crossroads', region:'Abyssal Bloom', hint:'Avoid spiny urchins. Pulses cannot clear them.',
    pearls:[[487,241],[250,155],[181,363],[340,551],[780,237],[1030,155],[1099,363],[927,551]],
    hunters:[[150,235],[500,535],[793,158],[1080,503]],
    urchins:[[388,361],[893,361]], speed:74
  },
  {
    name:'Slipstream', region:'Drift Narrows', hint:'Ride the current right. Return through still water.',
    pearls:[[240,195],[226,362],[464,362],[815,362],[1040,362],[986,578],[471,569],[747,159]],
    hunters:[[400,200],[903,208],[343,505],[1125,475]],
    currents:[{x:124,y:294,w:1032,h:136,vx:72}],
    urchins:[], speed:78
  },
  {
    name:'The Divide', region:'Drift Narrows', hint:'Switch lanes through calm water between the urchins.',
    pearls:[[510,218],[795,218],[1080,310],[944,531],[765,508],[465,508],[185,467],[247,210]],
    hunters:[[141,283],[445,374],[963,162],[1100,552],[524,583]],
    currents:[{x:108,y:150,w:1064,h:136,vx:80},{x:108,y:440,w:1064,h:136,vx:-80}],
    urchins:[[350,353],[914,382]], speed:83
  },
  {
    name:'First Ember', region:'Ember Rift', hint:'Rising bubbles warn of eruptions. Cross after the flare.',
    pearls:[[519,221],[225,165],[185,403],[410,555],[794,546],[1090,465],[1001,178],[756,249]],
    hunters:[[320,245],[855,369],[587,138],[302,570],[1108,281]],
    vents:[[391,355],[889,355]],
    urchins:[], speed:88
  },
  {
    name:'Last Descent', region:'Ember Rift', hint:'Watch for three vents. Ride the flow left or circle the flanks.',
    pearls:[[820,345],[1090,512],[1030,216],[756,159],[490,167],[241,203],[181,560],[405,338]],
    hunters:[[343,155],[489,556],[868,215],[123,314],[962,595],[1148,360]],
    currents:[{x:130,y:279,w:1020,h:132,vx:-80}],
    vents:[[453,497],[640,154],[829,491]],
    urchins:[], speed:93
  }
]

// These edge spawns clear pearls, hazards and existing hunters on every layout.
const REINFORCEMENTS = [[1184,144],[96,624],[1184,624],[96,144],[96,512]]

function endlessLevel(wave) {
  const circuit = Math.floor((wave-1) / LEVELS.length)
  const base = LEVELS[(wave-1) % LEVELS.length]
  const mirror = circuit % 2 === 1
  const reflect = ([x,y]) => [mirror ? 1280-x : x, y]
  const hunters = base.hunters.concat(REINFORCEMENTS.slice(0, circuit)).slice(0,8)
  const vents = (base.vents || []).map(reflect)
  // Change the eruption order without changing warning or burst durations.
  if (circuit % 4 >= 2) vents.reverse()
  return {
    ...base,
    speed:Math.min(145, base.speed + circuit*12),
    hunters:hunters.map(reflect),
    pearls:base.pearls.map(reflect),
    urchins:base.urchins.map(reflect),
    vents,
    currents:(base.currents || []).map(lane => mirror
      ? {...lane, x:1280-lane.x-lane.w, vx:-lane.vx}
      : {...lane}),
    hint:mirror && base.currents
      ? 'Follow the current arrows. The flow has reversed.'
      : base.hint
  }
}

class Engine {
  constructor() {
    this.sensitivity = 1
    this.reset()
  }

  reset(endless = false) {
    this.endless = endless
    this.flawless = true
    this.retries = 0
    this.loadDive(1, 0, 3)
  }

  get final() {
    return !this.endless && this.wave === LEVELS.length
  }

  next() {
    if (this.state === 'results' && this.hp > 0 && !this.final) {
      this.loadDive(this.wave + 1, this.score, this.hp)
    }
  }

  retry() {
    if (this.endless || this.state !== 'results' || this.hp !== 0) return
    this.retries++
    this.flawless = false
    this.loadDive(this.wave, this.entryScore, 3)
  }

  loadDive(wave, score, hp) {
    const point = ([x,y]) => ({x,y})
    this.wave = wave
    this.level = this.endless ? endlessLevel(wave) : LEVELS[wave-1]
    this.hp = hp
    this.score = this.entryScore = score
    this.clean = true
    this.t = this.flash = this.ring = 0
    this.ringCenter = null
    this.shots = []
    this.wake = []
    this.p = {x:640, y:360, a:-.35, vx:0, vy:0}
    this.pearls = this.level.pearls.map(point)
    this.urchins = this.level.urchins.map(point)
    this.currents = this.level.currents || []
    this.vents = (this.level.vents || []).map(pos => ({...point(pos),r:65}))
    this.syncVents()
    this.foes = this.level.hunters.map((pos,i) => ({...point(pos),i,stun:0}))
    this.transition('ready')
  }

  damage() {
    if (this.flash > 0 || !this.hp) return false
    this.clean = this.flawless = false
    this.flash = 2
    this.hp--
    return true
  }

  transition(state) {
    this.state = state
    this.keys = new Set()
    this.target = null
    this.p.vx = this.p.vy = 0
  }

  start() {
    if (this.state === 'ready') this.transition('playing')
  }

  pause() {
    if (this.state === 'playing') this.transition('paused')
    if (this.state === 'settings' && this.beforeSettings === 'playing') this.beforeSettings = 'paused'
  }

  resume() {
    if (this.state === 'paused') this.transition('playing')
  }

  settings(open) {
    if (open && this.state !== 'settings') {
      this.beforeSettings = this.state
      this.transition('settings')
    } else if (!open && this.state === 'settings') {
      this.transition(this.beforeSettings)
    }
  }

  aim(x,y) {
    if (this.state !== 'playing') return
    this.target = {x,y}
    this.steer()
  }

  leave() {
    this.target = null
  }

  key(k,down) {
    if (!down) return this.keys.delete(k)
    if (this.state !== 'playing' || this.keys.has(k)) return
    this.keys.add(k)
    if (k === ' ') this.fire()
    else {
      this.leave()
      this.steer()
    }
  }

  fire() {
    if (this.state !== 'playing') return
    const {x,y,a} = this.p
    const dx = Math.cos(a), dy = Math.sin(a)
    this.shots.push({x:x+31*dx, y:y+31*dy, dx, dy})
  }

  steer() {
    const held = (letter,arrow) => Number(this.keys.has(letter) || this.keys.has(arrow))
    const p = this.p
    let dx = held('d','arrowright') - held('a','arrowleft')
    let dy = held('s','arrowdown') - held('w','arrowup')
    let speed = 300
    if (!dx && !dy) {
      if (!this.target) return 0
      dx = this.target.x - p.x
      dy = this.target.y - p.y
      const distance = Math.hypot(dx,dy)
      if (distance < 10) return 0
      speed = Math.min(speed, distance * 3 * this.sensitivity)
    }
    p.a = Math.atan2(dy,dx)
    return speed
  }

  drift() {
    const {x,y} = this.p
    for (const lane of this.currents) {
      if (x < lane.x || x > lane.x+lane.w || y < lane.y || y > lane.y+lane.h) continue
      // Fade the flow down to zero at the catch radius.
      let scale = 1
      for (const q of this.pearls) {
        scale = Math.min(scale, (Math.hypot(x-q.x,y-q.y)-34)/16)
      }
      return lane.vx * Math.max(0,scale)
    }
    return 0
  }

  syncVents() {
    // Each vent has a 4 s cycle. Stagger bursts evenly around the arena.
    this.vents.forEach((vent,i) => {
      const time = (this.t - 4*i/this.vents.length + 1e-9) % 4
      if (time < 0) {
        // Every eruption must first show the full warning, even on the first cycle.
        vent.phase = 'idle'
        vent.progress = Math.max(0, (time+2)/2)
      } else if (time < 1.2) {
        vent.phase = 'warning'
        vent.progress = time/1.2
      } else if (time < 2) {
        vent.phase = 'active'
        vent.progress = (time-1.2)/.8
      } else {
        vent.phase = 'idle'
        vent.progress = (time-2)/2
      }
    })
  }

  update(dt) {
    // Small bounded steps keep collisions stable even on slow frames.
    while (dt > 1e-10 && this.state === 'playing') {
      const step = Math.min(dt, 1/120)
      this.tick(step)
      dt -= step
    }
  }

  tick(dt) {
    const p = this.p
    const speed = this.steer()
    const mix = 1 - Math.exp(-dt/.115)
    p.vx += (Math.cos(p.a)*speed - p.vx)*mix
    p.vy += (Math.sin(p.a)*speed - p.vy)*mix
    p.x = Math.max(46, Math.min(1234, p.x + (p.vx+this.drift())*dt))
    p.y = Math.max(90, Math.min(674, p.y + p.vy*dt))
    this.wake.unshift({x:p.x,y:p.y})
    if (this.wake.length > 22) this.wake.pop()
    this.t += dt
    this.syncVents()
    this.flash = Math.max(0, this.flash - dt)
    this.ring = Math.max(0, this.ring - dt)

    const dist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y)
    this.shots = this.shots.filter(b => {
      b.x += b.dx * 410 * dt
      b.y += b.dy * 410 * dt
      const hit = this.foes.findIndex(f => dist(b,f) < 35)
      if (hit !== -1) {
        this.foes.splice(hit,1)
        this.score += 50
        return false
      }
      return b.x > 0 && b.x < 1280 && b.y > 0 && b.y < 720
    })

    this.pearls = this.pearls.filter(q => {
      if (dist(p,q) > 34) return true
      this.score += 100
      this.ring = .56
      this.ringCenter = q
      for (const f of this.foes) if (dist(q,f) <= 205) f.stun = 2
      return false
    })

    this.foes = this.foes.filter(f => {
      if (f.stun > 0) {
        f.stun = Math.max(0, f.stun - dt)
        return true
      }
      const a = Math.atan2(p.y-f.y,p.x-f.x) + .72*Math.sin(this.t*2+f.i*4)
      f.x += dt * Math.cos(a) * this.level.speed
      f.y += dt * Math.sin(a) * this.level.speed
      if (dist(f,p) < 40 && this.damage()) return false
      return true
    })
    if (this.urchins.some(u => dist(u,p) < 45)) this.damage()
    if (this.vents.some(v => v.phase === 'active' && dist(v,p) < v.r)) this.damage()
    if (!this.hp) this.transition('results')
    else if (!this.pearls.length && dist(p,{x:640,y:637}) < 49) {
      this.score += 500 + (this.clean ? 250 : 0)
      this.hp = Math.min(3, this.hp+1)
      this.transition('results')
    }
  }
}
