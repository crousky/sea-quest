// World coordinates are 1280 × 720. Times and velocities use seconds.
class Engine {
  constructor() {
    this.sensitivity = 1
    this.reset()
  }

  reset() {
    this.hp = 3
    this.score = this.t = this.flash = this.ring = 0
    this.wave = 1
    this.shots = []
    this.wake = []
    this.p = {x:640, y:360, a:-.35, vx:0, vy:0}
    this.pearls = [[252,199],[510,153],[774,203],[1050,312],[839,434],[990,567],[436,509],[247,422]]
      .map(([x,y]) => ({x,y}))
    this.foes = [[374,310],[932,161],[708,525]]
      .map(([x,y],i) => ({x,y,i,stun:0}))
    this.transition('ready')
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
    p.x = Math.max(46, Math.min(1234, p.x + p.vx*dt))
    p.y = Math.max(90, Math.min(674, p.y + p.vy*dt))
    this.wake.unshift({x:p.x,y:p.y})
    if (this.wake.length > 22) this.wake.pop()
    this.t += dt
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
      f.x += dt * Math.cos(a) * 67
      f.y += dt * Math.sin(a) * 67
      if (!this.flash && dist(f,p) < 40) {
        this.flash = 2
        this.hp--
        return false
      }
      return true
    })
    if (!this.hp) this.transition('results')
    else if (!this.pearls.length && dist(p,{x:640,y:637}) < 49) {
      this.score += 500
      this.transition('results')
    }
  }
}
