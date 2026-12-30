// One versioned record keeps preferences, rewards and the active campaign separate.
class Profile {
  static key = 'sea-quest.profile'

  constructor(storage) {
    this.data = {
      version: 1, vehicle: 1, gain: 1, sound: true, reduced: false,
      cleared: 0, flawless: false, checkpoint: null,
      best: 0, endlessBest: 0, deepest: 0
    }
    this.available = false
    let raw
    try {
      this.storage = storage === undefined ? globalThis.localStorage : storage
      raw = this.storage.getItem(Profile.key)
      if (raw === null) {
        const previous = this.storage.getItem('sea-quest.vehicle')
        const index = ['Raywing', 'Bumble', 'Twinfin'].indexOf(previous)
        if (index >= 0) this.data.vehicle = index
      }
      this.available = true
    } catch {
      this.storage = null
      return
    }
    if (raw === null) return

    let saved
    try { saved = JSON.parse(raw) } catch { return }
    if (saved?.version !== 1) {
      // Leave newer saves intact if the player opens an older offline copy.
      if (Number.isSafeInteger(saved?.version) && saved.version > 1) {
        this.storage = null
        this.available = false
      }
      return
    }
    const d = this.data
    const count = n => Number.isSafeInteger(n) && n >= 0
    for (const field of ['best', 'endlessBest', 'deepest']) {
      if (count(saved[field])) d[field] = saved[field]
    }
    if (count(saved.cleared) && saved.cleared <= 6) d.cleared = saved.cleared
    d.flawless = d.cleared === 6 && saved.flawless === true
    if (this.unlocked(saved.vehicle)) d.vehicle = saved.vehicle
    if (Number.isFinite(saved.gain) && saved.gain >= .5 && saved.gain <= 2) d.gain = saved.gain
    if (typeof saved.sound === 'boolean') d.sound = saved.sound
    if (typeof saved.reduced === 'boolean') d.reduced = saved.reduced

    const cp = saved.checkpoint
    if (cp && count(cp.wave) && cp.wave >= 1 && cp.wave <= Math.min(6, d.cleared + 1)
        && count(cp.hp) && cp.hp >= 1 && cp.hp <= 3 && count(cp.score)
        && count(cp.retries) && typeof cp.flawless === 'boolean') {
      const {wave, score, hp, flawless, retries} = cp
      d.checkpoint = {wave, score, hp, flawless: flawless && retries === 0 && hp === 3, retries}
    }
  }

  unlocked(index) {
    if (!Number.isInteger(index) || index < 0 || index > 6) return false
    if (index < 3) return true
    if (index === 6) return this.data.flawless
    return this.data.cleared >= (index - 2) * 2
  }

  save() {
    try {
      this.storage.setItem(Profile.key, JSON.stringify(this.data))
      this.available = true
    } catch {
      this.available = false
    }
    return this.available
  }

  record(engine) {
    const {wave, hp, score, entryScore, flawless, retries} = engine
    const d = this.data
    if (engine.endless) {
      d.endlessBest = Math.max(d.endlessBest, score)
      d.deepest = Math.max(d.deepest, wave)
    } else if (!hp) {
      d.checkpoint = {wave, score: entryScore, hp: 3, flawless: false, retries: retries + 1}
    } else {
      d.cleared = Math.max(d.cleared, wave)
      d.best = Math.max(d.best, score)
      if (wave === 6) {
        d.checkpoint = null
        if (flawless && !retries) d.flawless = true
      } else {
        d.checkpoint = {wave: wave + 1, score, hp, flawless, retries}
      }
    }
    return this.save()
  }
}
