const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const source = readFileSync(join(__dirname, '../game/engine.js'), 'utf8')
const Engine = vm.runInNewContext(source + '\nEngine')
const frame = 1 / 120
const exit = {x: 640, y: 637}
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

function dive(wave) {
  const game = new Engine()
  game.loadDive(wave, 0, 3)
  game.start()
  return game
}

test('all six campaign layouts provide spawn, exit and pickup clearance', () => {
  for (let wave = 1; wave <= 6; wave++) {
    const g = dive(wave)
    assert.equal(g.foes.length, [3, 4, 4, 5, 5, 6][wave - 1])
    assert.equal(g.pearls.length, 8)
    for (const hazard of [...g.foes, ...g.urchins, ...g.vents]) {
      const where = `Dive ${wave}, hazard at ${hazard.x}, ${hazard.y}`
      assert.ok(distance(g.p, hazard) >= 180, 'Spawn blocked: ' + where)
      assert.ok(distance(exit, hazard) >= 110, 'Exit blocked: ' + where)
    }
    for (const q of g.pearls) {
      assert.ok(q.x >= 46 && q.x <= 1234 && q.y >= 90 && q.y <= 674)
      for (const u of g.urchins) assert.ok(distance(q, u) > 45)
      for (const v of g.vents) assert.ok(distance(q, v) > v.r)
    }
  }
})

test('current lanes move a resting sub at a bounded speed and ease near pearls', () => {
  for (const wave of [3, 4, 6]) {
    const g = dive(wave)
    g.foes = []
    assert.equal(g.currents.length, wave === 4 ? 2 : 1)
    if (wave === 4) assert.ok(g.currents[0].vx * g.currents[1].vx < 0)
    for (const lane of g.currents) {
      const x = lane.x + lane.w / 2
      const y = lane.y + lane.h / 2
      function drift(gap) {
        g.pearls = [{x: x + gap, y}]
        Object.assign(g.p, {x, y, vx: 0, vy: 0})
        g.update(frame)
        return (g.p.x - x) / frame
      }
      const full = drift(100)
      assert.ok(full * lane.vx > 0)
      assert.ok(Math.abs(full) <= 80 + 1e-6)
      assert.ok(Math.abs(drift(40)) < Math.abs(full))
    }
  }
})

test('each vent warns for 1.2 seconds, erupts for 0.8, then cools', () => {
  for (const wave of [5, 6]) {
    const g = dive(wave)
    g.foes = []
    g.currents = []
    assert.equal(g.vents.length, wave - 3)
    const history = g.vents.map(() => [])
    for (let i = 0; i < 1200; i++) {
      g.update(frame)
      assert.ok(g.vents.filter(v => v.phase === "active").length <= 1, "Vent eruptions overlap")
      g.vents.forEach((vent, j) => {
        assert.ok(vent.progress >= 0 && vent.progress <= 1)
        const events = history[j]
        if (events.at(-1)?.phase !== vent.phase) events.push({phase: vent.phase, i})
      })
    }
    for (const events of history) {
      const start = events.findIndex((e, index) => index > 0 && e.phase === 'warning')
      assert.ok(start > 0)
      const [warning, active, idle] = events.slice(start)
      assert.equal(active.phase, 'active')
      assert.equal(idle.phase, 'idle')
      assert.ok(Math.abs(active.i - warning.i - 144) <= 1)
      assert.ok(Math.abs(idle.i - active.i - 96) <= 1)
    }
  }
})

test('warning is safe, pause stops the timer, active vent costs one heart', () => {
  const g = dive(5)
  g.foes = []
  const vent = g.vents[0]
  for (let i = 0; i < 1200 && vent.phase !== 'warning'; i++) g.update(frame)
  assert.equal(vent.phase, 'warning')
  Object.assign(g.p, {x: vent.x, y: vent.y})
  const progress = vent.progress
  g.pause()
  g.update(2)
  assert.equal(vent.progress, progress)
  g.resume()
  for (let i = 0; i < 150 && vent.phase === 'warning'; i++) {
    assert.equal(g.hp, 3)
    g.update(frame)
  }
  assert.equal(vent.phase, 'active')
  assert.equal(g.hp, 2)
  g.update(0.8)
  assert.equal(g.hp, 2)
})

test('advance visits three regions, stops at victory and resets for a new run', () => {
  const g = new Engine()
  for (let wave = 1; wave <= 6; wave++) {
    assert.equal(g.state, 'ready')
    assert.equal(g.wave, wave)
    assert.equal(g.final, wave === 6)
    assert.equal(g.level.region, ['Abyssal Bloom', 'Drift Narrows', 'Ember Rift'][Math.floor((wave - 1) / 2)])
    g.start()
    g.pearls = []
    Object.assign(g.p, exit)
    g.update(frame)
    assert.equal(g.state, 'results')
    assert.equal(g.hp, 3)
    g.next()
  }
  assert.equal(g.wave, 6)
  assert.equal(g.state, 'results')
  g.reset()
  assert.equal(g.wave, 1)
  assert.equal(g.score, 0)
  assert.equal(g.final, false)
})
