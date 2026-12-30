const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const source = readFileSync(join(__dirname, '../game/engine.js'), 'utf8')
const Engine = vm.runInNewContext(source + '\nEngine')

// Replay actual steering commands, with no firing or simulation state overrides.
for (const [method, routes] of Object.entries(require('./routes.json'))) {
  test(method + ' can finish every dive undamaged without firing', () => {
    const game = new Engine()
    for (const route of routes) {
      game.start()
      for (const [x,y] of route) {
        const remaining = game.pearls.length
        if (method === 'mouse') game.aim(x,y)
        for (let n=0; n<300 && game.state === 'playing' && game.pearls.length === remaining; n++) {
          if (method === 'keyboard') {
            const dx = x - game.p.x, dy = y - game.p.y
            game.key('a', dx < -18)
            game.key('d', dx > 18)
            game.key('w', dy < -18)
            game.key('s', dy > 18)
          }
          game.update(1/60)
        }
      }
      assert.equal(game.state, 'results')
      assert.equal(game.flawless, true, 'dive ' + game.wave)
      if (!game.final) game.next()
    }
    assert.equal(game.wave, 6)
    assert.equal(game.score, 9300)
  })
}
