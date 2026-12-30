const {test} = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const {readFileSync} = require('node:fs')
const {join} = require('node:path')
const Engine = vm.runInNewContext(readFileSync(join(__dirname, '../game/engine.js'), 'utf8') + '\nEngine')

test('Endless mirrors circuits, bounds difficulty and ends on death', () => {
  const game = new Engine()
  game.reset(true)
  const first = game.pearls[0].x
  for (let wave = 1; wave <= 60; wave++) {
    assert.equal(game.wave, wave)
    assert.equal(game.final, false)
    assert.ok(game.foes.length <= 8 && game.level.speed <= 145)
    if (wave === 7) {
      assert.equal(game.pearls[0].x, 1280 - first)
      assert.equal(game.foes.length, 4)
    }
    for (const foe of game.foes) assert.ok(Math.hypot(foe.x - 640, foe.y - 360) >= 180)
    game.start()
    game.pearls = []
    Object.assign(game.p, { x:640, y:637 })
    game.update(1/60)
    game.next()
  }
  assert.equal(game.foes.length,8)
  assert.equal(game.level.speed,145)
  game.start()
  game.hp = 1
  Object.assign(game.foes[0],game.p)
  game.update(1/60)
  game.retry()
  game.next()
  assert.equal(game.state,'results')
  game.reset()
  assert.equal(game.wave,1)
  assert.equal(game.endless,false)
})
