const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const source = readFileSync(join(__dirname, '../game/engine.js'), 'utf8')
const Engine = vm.runInNewContext(source + '\nEngine')
const frame = 1 / 120
const exit = {x: 640, y: 637}

function dive() {
  const game = new Engine()
  game.start()
  return game
}

function jelly(x, y) {
  return {x, y, i: 0, stun: 0}
}

function collect(game) {
  for (const pearl of [...game.pearls]) {
    Object.assign(game.p, {x: pearl.x, y: pearl.y})
    game.update(frame)
  }
  assert.equal(game.pearls.length, 0)
}

function finish(game) {
  Object.assign(game.p, exit)
  game.update(frame)
  assert.equal(game.state, 'results')
  assert.ok(game.hp > 0)
}

test('pearl event anchors the ring and stuns for two seconds inside 205 px', () => {
  const g = dive()
  const q = g.pearls[0]
  Object.assign(g.p, {x: q.x + 20, y: q.y})
  const inside = jelly(q.x + 200, q.y)
  const outside = jelly(q.x + 210, q.y)
  g.foes = [inside, outside]
  g.update(frame)
  assert.equal(g.score, 100)
  assert.equal(g.ringCenter.x, q.x)
  assert.equal(g.ringCenter.y, q.y)
  assert.equal(outside.stun, 0)
  assert.ok(inside.stun > 1.98)
  g.key('s', true)
  g.update(0.15)
  assert.ok(g.ring > 0)
  assert.equal(g.ringCenter.y, q.y)
  g.key('s', false)
  g.update(1.8)
  assert.ok(inside.stun > 0)
  g.update(0.1)
  assert.equal(inside.stun, 0)
})

test('one pulse clears only the first jelly and awards 50 points', () => {
  const g = dive()
  const {x, y} = g.p
  const far = jelly(x + 210, y)
  g.foes = [far, jelly(x + 120, y)]
  g.aim(x + 400, y)
  g.fire()
  g.leave()
  g.update(0.5)
  assert.equal(g.shots.length, 0)
  assert.equal(g.foes.length, 1)
  assert.equal(g.foes[0], far)
  assert.equal(g.score, 50)
})

test('stunned contact is safe, overlapping hits cost one heart, then protection ends', () => {
  const g = dive()
  const {x, y} = g.p
  g.foes = [{...jelly(x, y), stun: 1}]
  g.update(frame)
  assert.equal(g.hp, 3)
  g.foes.push(jelly(x, y), jelly(x, y))
  g.update(frame)
  assert.equal(g.hp, 2)
  assert.equal(g.clean, false)
  assert.equal(g.flawless, false)
  g.update(1.95)
  assert.equal(g.hp, 2)
  g.update(0.1)
  assert.equal(g.hp, 1)
})

test('exit waits for all pearls, pays once and heals one heart after damage', () => {
  const g = dive()
  Object.assign(g.p, exit)
  g.foes = [jelly(exit.x, exit.y)]
  g.update(frame)
  assert.equal(g.state, 'playing')
  assert.equal(g.hp, 2)
  collect(g)
  assert.equal(g.score, 800)
  finish(g)
  g.update(0.2)
  assert.equal(g.score, 1300)
  assert.equal(g.hp, 3)
})

test('clean bonus carries forward and failure rolls back failed points on retry', () => {
  const g = dive()
  g.foes = []
  collect(g)
  finish(g)
  assert.equal(g.score, 1550)
  assert.equal(g.hp, 3)
  assert.equal(g.flawless, true)
  g.next()
  assert.equal(g.wave, 2)
  assert.equal(g.state, 'ready')
  assert.equal(g.entryScore, 1550)
  assert.equal(g.urchins.length, 2)
  g.start()
  g.foes = []
  Object.assign(g.p, g.pearls[0])
  g.update(frame)
  assert.equal(g.score, 1650)
  Object.assign(g.p, g.urchins[0])
  for (let i = 0; i < 300 && g.hp; i++) g.update(1 / 60)
  assert.equal(g.hp, 0)
  assert.equal(g.state, 'results')
  g.retry()
  assert.equal(g.wave, 2)
  assert.equal(g.state, 'ready')
  assert.equal(g.hp, 3)
  assert.equal(g.score, 1550)
  assert.equal(g.pearls.length, 8)
  assert.equal(g.flawless, false)
})

test('both Bloom dives can be cleared without firing or taking damage using only pointer steering', () => {
  const g = new Engine()
  const routes = [
    [0, 1, 7, 6, 5, 4, 3, 2], // Sweep the left side before crossing to the right.
    [0, 1, 2, 3, 4, 5, 6, 7], // Cross the middle after clearing the left loop.
  ]
  for (const [index, route] of routes.entries()) {
    if (index) g.next()
    g.start()
    const points = route.map(i => g.pearls[i])
    for (const goal of [...points, exit]) {
      g.aim(goal.x, goal.y)
      for (let i = 0; i < 360 && g.state === 'playing'; i++) {
        g.update(1 / 60)
        if (Math.hypot(g.p.x - goal.x, g.p.y - goal.y) < 28) break
      }
    }
    assert.equal(g.wave, index + 1)
    assert.equal(g.pearls.length, 0)
    assert.equal(g.state, 'results')
    assert.equal(g.score, 1550 * (index + 1))
    assert.equal(g.flawless, true)
  }
})
