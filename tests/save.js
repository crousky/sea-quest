const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const source = readFileSync(join(__dirname, '../game/save.js'), 'utf8')
const Profile = vm.runInNewContext(source + '\nProfile')
function storage(raw) {
  const map = new Map()
  if (raw !== undefined) map.set(Profile.key, raw)
  return {
    getItem(key) { return map.get(key) ?? null },
    setItem(key, value) { map.set(key, value) },
  }
}

const clear = wave => ({wave, hp: 3, score: wave * 1550, flawless: true, retries: 0})

test('Bumble starts selected and only starter vehicles are available', () => {
  const p = new Profile(storage())
  assert.equal(p.available, true)
  assert.equal(p.data.vehicle, 1)
  for (const i of [0, 1, 2]) assert.equal(p.unlocked(i), true)
  for (const i of [3, 4, 5, 6, 7, -1, 1.5]) assert.equal(p.unlocked(i), false)
})

test('prototype selection migrates once and new preferences survive reload', () => {
  const db = storage()
  db.setItem('sea-quest.vehicle', 'Twinfin')
  const p = new Profile(db)
  assert.equal(p.data.vehicle, 2)
  Object.assign(p.data, {vehicle: 0, gain: 1.5, sound: false, reduced: true})
  assert.equal(p.save(), true)
  assert.deepEqual(new Profile(db).data, p.data)
})

test('campaign checkpoints advance, rollback on failure and persist on reload', () => {
  const db = storage()
  const p = new Profile(db)
  p.record(clear(1))
  assert.deepEqual({...new Profile(db).data.checkpoint},
    {wave: 2, hp: 3, score: 1550, flawless: true, retries: 0})
  p.record({...clear(2), hp: 0, entryScore: 1550})
  const restored = new Profile(db)
  assert.deepEqual({...restored.data.checkpoint},
    {wave: 2, hp: 3, score: 1550, flawless: false, retries: 1})
  assert.equal(restored.data.best, 1550)
  assert.equal(restored.data.cleared, 1)
})

test('regional rewards and a flawless finish persist across subsequent campaigns', () => {
  const db = storage()
  const p = new Profile(db)
  for (let wave = 1; wave <= 6; wave++) {
    p.record({...clear(wave), retries: 1, flawless: false})
    for (const i of [3, 4, 5]) assert.equal(p.unlocked(i), wave >= 2 * (i - 2))
    assert.equal(p.unlocked(6), false)
  }
  assert.equal(p.data.checkpoint, null)
  p.record(clear(6))
  p.data.vehicle = 6
  p.record({...clear(1), flawless: false})
  const restored = new Profile(db)
  assert.equal(restored.data.vehicle, 6)
  assert.equal(restored.data.cleared, 6)
  assert.equal(restored.data.best, 9300)
  assert.equal(restored.unlocked(6), true)
})

test('endless preserves campaign checkpoint and tracks independent bests', () => {
  const db = storage()
  const p = new Profile(db)
  p.record(clear(6))
  p.record(clear(2))
  const before = {...p.data}
  p.record({...clear(12), endless: true, hp: 0})
  p.record({...clear(8), endless: true})
  assert.deepEqual({...new Profile(db).data}, {...before, deepest: 12, endlessBest: 18600})
})

test('unreadable and malformed saves fall back safely', () => {
  const defaults = new Profile(storage()).data
  for (const raw of ['{', 'null', '[]', '{"version":0}', '{"version":{"toString":0}}']) {
    assert.deepEqual(new Profile(storage(raw)).data, defaults)
  }
  const valid = {wave: 1, hp: 3, score: 0, retries: 0, flawless: false}
  for (const bad of [{wave: 7}, {wave: 5}, {hp: 0}, {score: -1}, {retries: '1'}, {flawless: 1}]) {
    const raw = JSON.stringify({version: 1, vehicle: 6, gain: '2', best: -1,
      sound: 'false', reduced: 1, cleared: 12, flawless: true, checkpoint: {...valid, ...bad}})
    assert.deepEqual(new Profile(storage(raw)).data, defaults)
  }
})

test('an older build cannot overwrite a newer save', () => {
  const db = storage('{"version":2}')
  const p = new Profile(db)
  assert.equal(p.save(), false)
  assert.equal(db.getItem(Profile.key), '{"version":2}')
})

test('disabled storage and quota failures retain progress in memory', () => {
  function blocked() { throw new Error('blocked') }
  for (const db of [undefined, null, {getItem: blocked}, {...storage(), setItem: blocked}]) {
    const p = new Profile(db)
    assert.equal(p.record(clear(2)), false)
    assert.equal(p.available, false)
    assert.equal(p.unlocked(3), true)
    assert.equal(p.data.checkpoint.wave, 3)
  }
})
