// Short synthesized effects. Every cue also has a visual counterpart.
class DiveAudio {
  constructor() {
    this.muted = false
    this.context = null
  }

  enable() {
    if (this.muted || !window.AudioContext) return
    try {
      this.context ??= new AudioContext()
      if (this.context.state === 'suspended') this.context.resume().catch(() => {})
    } catch { this.context = null }
  }

  sweep(from, to, duration, type = 'sine') {
    const ctx = this.context
    if (this.muted || !ctx || ctx.state !== 'running') return
    const oscillator = ctx.createOscillator()
    const envelope = ctx.createGain()
    const now = ctx.currentTime
    oscillator.type = type
    oscillator.frequency.setValueAtTime(from, now)
    oscillator.frequency.exponentialRampToValueAtTime(to, now + duration)
    envelope.gain.setValueAtTime(0, now)
    envelope.gain.linearRampToValueAtTime(.12, now + .008)
    envelope.gain.exponentialRampToValueAtTime(.0001, now + duration)
    oscillator.connect(envelope).connect(ctx.destination)
    oscillator.start(now)
    oscillator.stop(now + duration)
  }

  observe(game) {
    if (game.state === 'playing' || game.state === 'results') {
      if (game.hp < this.health) this.sweep(180, 38, .45, 'triangle')
      if (game.pearls.length < this.remaining) {
        if (game.pearls.length) this.sweep(620, 1380, .23)
        else this.sweep(340, 1620, .85)
      }
      if (game.shots.length > this.projectiles) this.sweep(410, 108, .17)
      game.vents.forEach((vent,i) => {
        if (this.phases?.[i] === vent.phase) return
        if (vent.phase === 'warning') this.sweep(220, 740, .6, 'triangle')
        if (vent.phase === 'active') this.sweep(108, 32, .75, 'triangle')
      })
      this.phases = game.vents.map(v => v.phase)
    } else if (game.state === 'ready') {
      // The opening warning is already visible before Start. Play it once on
      // launch, leaving the last audible phase intact across pause and settings.
      this.phases = []
    }
    this.health = game.hp
    this.remaining = game.pearls.length
    this.projectiles = game.shots.length
  }
}
