const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const source = readFileSync(join(__dirname, '../game/engine.js'), 'utf8')
const Engine = vm.runInNewContext(source + '\nEngine')

function dive() {
  const game = new Engine()
  game.start()
  assert.equal(game.state, 'playing')
  game.foes = [] // Keep the range clear for repeatable trajectory checks.
  return game
}

function advance(game, seconds, fps = 60) {
  for (let i = 0; i < Math.round(seconds * fps); i++) game.update(1 / fps)
}

function near(actual, expected, tolerance) {
  assert.ok(Math.abs(actual - expected) <= tolerance,
    `Expected ${expected} ± ${tolerance}, got ${actual}`)
}

test('ready waits for explicit start and ignores steering and firing', () => {
  const game = new Engine()
  assert.equal(game.state, 'ready')
  const x = game.p.x
  game.aim(1100, 300)
  game.key('d', true)
  game.fire()
  advance(game, 1)
  assert.equal(game.state, 'ready')
  assert.equal(game.p.x, x)
  assert.equal(game.shots.length, 0)
})

test('ten quick clicks create ten pulses with no automatic repeats', () => {
  const game = dive()
  for (let i = 0; i < 10; i++) {
    game.fire()
    game.update(1 / 60)
  }
  advance(game, 0.25)
  assert.equal(game.shots.length, 10)
})

test('pulses retain the original non-cardinal heading and speed through a turn', () => {
  const game = dive()
  game.aim(game.p.x + 400, game.p.y + 200)
  game.update(1 / 60)
  game.fire()
  const { x, y } = game.shots[0]
  game.aim(100, 200)
  advance(game, 0.5)
  const [shot] = game.shots
  near(shot.x - x, 205 * 2 / Math.sqrt(5), 1)
  near(shot.y - y, 205 / Math.sqrt(5), 1)
  assert.ok(game.p.vx < 0)
})

test('consistent travel and acceleration at 30, 60 and 120 fps', () => {
  const distances = [30, 60, 120].map(fps => {
    const game = dive()
    const x = game.p.x
    game.aim(1200, game.p.y)
    advance(game, 0.1, fps)
    assert.ok(game.p.vx > 0 && game.p.vx < 300)
    advance(game, 0.9, fps)
    near(game.p.vx, 300, 1)
    return game.p.x - x
  })
  assert.ok(Math.max(...distances) - Math.min(...distances) < 5, distances.join(', '))
})

test('diagonal keyboard motion respects the speed cap and cancels a stale pointer', () => {
  const game = dive()
  game.aim(1180, 380)
  game.key('a', true)
  game.key('w', true)
  advance(game, 0.75)
  near(game.p.vx, -300 / Math.sqrt(2), 2)
  near(game.p.vy, -300 / Math.sqrt(2), 2)
  game.key('a', false)
  game.key('w', false)
  const { x, y } = game.p
  advance(game, 1)
  assert.ok(Math.hypot(game.p.x - x, game.p.y - y) < 35)
  near(Math.hypot(game.p.vx, game.p.vy), 0, 1)
})

for (const state of ['paused', 'settings']) {
  test(`${state} freezes simulation and clears held input`, () => {
    const game = dive()
    game.key('d', true)
    advance(game, 0.5)
    state === 'paused' ? game.pause() : game.settings(true)
    assert.equal(game.state, state)
    const { x, y } = game.p
    game.fire()
    game.aim(100, 100)
    advance(game, 1)
    assert.equal(game.p.x, x)
    assert.equal(game.p.y, y)
    assert.equal(game.shots.length, 0)
    state === 'paused' ? game.resume() : game.settings(false)
    assert.equal(game.state, 'playing')
    advance(game, 1)
    near(Math.hypot(game.p.vx, game.p.vy), 0, 1)
  })
}

test('repeated Space keydown events fire only once per press', () => {
  const game = dive()
  for (let i = 0; i < 30; i++) {
    game.key(' ', true)
    game.update(1 / 60)
  }
  assert.equal(game.shots.length, 1)
  game.key(' ', false)
  game.key(' ', true)
  assert.equal(game.shots.length, 2)
})

test('losing focus in settings returns to pause without stale input', () => {
  const game = dive()
  game.aim(1150, 520)
  game.settings(true)
  game.pause()
  game.settings(false)
  assert.equal(game.state, 'paused')
  game.resume()
  advance(game, 0.5)
  assert.equal(game.p.vx, 0)
  assert.equal(game.p.vy, 0)
})

test('pointer dead zone prevents jitter and sensitivity scales slow steering', () => {
  const speed = (distance, sensitivity) => {
    const game = dive()
    game.sensitivity = sensitivity
    game.aim(game.p.x + distance, game.p.y)
    advance(game, 0.1)
    return game.p.vx
  }
  assert.equal(speed(2, 1), 0)
  assert.ok(speed(45, 1.5) > speed(45, 0.75))
})
