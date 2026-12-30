// Each renderer owns a static seascape and draws only from simulation state.
class Renderer {
  constructor(screenCanvas) {
    const bg = document.createElement('canvas')
    bg.width = 1280
    bg.height = 720
    let c = bg.getContext('2d'),
      seed = 53
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
      tau = Math.PI * 2,
      cyan = '#55fffd',
      pink = '#ff52ba',
      gold = '#ffcf59'
    function dot(x, y, r, col) {
      c.fillStyle = col
      c.beginPath()
      c.arc(x, y, r, 0, tau)
      c.fill()
    }
    function light(x, y, r, col) {
      let g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, col)
      g.addColorStop(1, col.slice(0, 7) + '00')
      dot(x, y, r, g)
    }
    function paint(d, col, line, w = 2) {
      if (col) {
        c.fillStyle = col
        c.fill(d)
      }
      if (line) {
        c.strokeStyle = line
        c.lineWidth = w
        c.stroke(d)
      }
    }
    function gradient(y, h, ...colors) {
      let g = c.createLinearGradient(0, y, 0, h)
      colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
      return g
    }
    c.fillStyle = gradient(0, 720, '#191362', '#110d49', '#040628')
    c.fillRect(0, 0, 1280, 720)
    light(480, -100, 720, '#009cde')
    light(1060, 310, 510, '#7419a489')
    for (let i = 0; i < 70; i++) {
      let x = rnd() * 1160,
        w = rnd() * 60,
        b = x + (x - 840) * 0.6
      paint(
        new Path2D('M' + x + ' 0 h' + w + ' L' + (b + w * 2) + ' 700 H' + b + 'Z'),
        gradient(0, 640, '#7ddcff0d', '#737aff00'),
      )
    }
    function fan(x, y, a, h, n, col) {
      let X = x + h * Math.sin(a),
        Y = y - h * Math.cos(a)
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(X, Y)
      c.strokeStyle = col
      c.lineWidth = n * n * 0.44
      c.stroke()
      if (n) for (let s of [-1, 1]) fan(X, Y, a + s * rnd() * 0.64, h * (0.58 + rnd() * 0.35), n - 1, col)
      else if (rnd() < 0.33) dot(X, Y, rnd() * 3, '#a677ff80')
    }
    for (let j = 0; j < 3; j++) {
      let col = ['#18104b', '#100b37', '#060523'][j]
      let y = 380 + j * 80
      for (let i = 0; i < 120; i++) {
        let x = rnd() * 1280,
          v = y + 210 * Math.sin(x / 407) + rnd() * 130
        if (i % 5 === 0) fan(x, v, 0.2 - rnd() * 0.4, 16 + rnd() * 38, 6, col)
        dot(x, v + 97, 105, col)
      }
    }
    for (let i = 0; i < 60; i++) {
      let x = rnd() > 0.5 ? rnd() * 123 : 1280 - rnd() * 123,
        y = 240 + 480 * rnd(),
        a = x < 640 ? 1 : -1
      c.save()
      c.translate(x - a * 110, y)
      c.rotate(a * 0.86)
      c.scale(0.35 + rnd(), 0.7 + rnd())
      paint(
        new Path2D('M0 0 Q-37 -96 18 -160 Q11 -122 22 -72 Q25 -39 0 0'),
        gradient(-160, 0, i % 2 ? '#2995d286' : '#9b2bde88', '#090924'),
      )
      c.restore()
    }
    for (let x of [18, 118, 283, 1050, 1200, 1266]) fan(x, 720, 0, 48, 6, '#511ca0')
    for (let i = 0; i < 500; i++) {
      let x = rnd() * 1280,
        y = 720 - rnd() ** 2 * 105
      light(x, y, 14, '#8f32ff50')
      dot(x, y, rnd() * 2, '#daa4ff88')
    }
    const dust = Array.from({ length: 300 }, () => [rnd() * 1280, rnd() * 720, rnd() * 2])
    c = screenCanvas.getContext('2d')
    function hull(type) {
      const ink = '#041636',
        steel = gradient(-28, 28, '#aac2dc', '#20355c', '#071129', '#6b85b2')
      const shell = gradient(
        -28,
        25,
        ...[
          ['#fff', '#cbfcff', '#9ec8f8', '#3752ae'],
          ['#fff1a4', '#ffce28', '#ffac07', '#e55a00'],
          ['#fff3dc', '#ff8954', '#ff471b', '#ae1e37'],
        ][type],
      )
      const part = (str, color, edge = ink, width = 1.8) => paint(new Path2D(str), color, edge, width)
      function pair(fn) {
        for (let d of [-1, 1]) {
          c.save()
          c.scale(1, d)
          fn()
          c.restore()
        }
      }
      function jet(x, y) {
        c.save()
        c.translate(x, y)
        light(-8, 0, 23, '#0afafa8c')
        part('M0 -5 Q-18 -4 -35 0 Q-16 4 0 5Z', '#42fcff75', null)
        part('M0 -3 L-19 0 L0 3Z', '#ddffff', null)
        part('M-2 -6h7v12h-7Z', steel)
        c.fillStyle = cyan
        c.fillRect(-3, -4, 2, 8)
        c.restore()
      }
      function lens(x, y, r) {
        dot(x, y, r + 3, ink)
        dot(x, y, r + 1, '#8bd2ff')
        let g = c.createRadialGradient(x + 4, y - 6, 1, x, y, r)
        ;['white', '#27fbff', '#0aa9ea', '#062669', '#071332'].forEach((s, i) => g.addColorStop(i / 4, s))
        dot(x, y, r, g)
        dot(x + r * 0.4, y - r * 0.38, r * 0.16, 'white')
        part('M' + (x - r * 0.72) + ' ' + (y + r * 0.15) + ' q3 8 10 7', null, '#4adeff', 1.2)
      }
      if (type === 0) {
        pair(() => {
          part('M20 0 Q20 14 -6 33 Q-17 42 -28 55 Q-26 31 -20 14 L-32 0Z', shell)
          part('M-26 49 Q-17 26 4 14 L-16 13Z', '#1957b4', null)
          part('M-21 39 L-12 23', null, cyan, 2)
          jet(-22, 15)
          part('M-21 9 L14 9 L-5 20 H-21Z', steel)
          part('M-20 11 L9 11 L-7 15 H-20Z', cyan, null)
        })
        part('M-35 0 Q-17 -26 21 -15 Q51 0 21 15 Q-17 26 -35 0', shell)
        part('M-37 0 Q-20 -9 0 -7 L0 7 Q-18 9 -37 0', steel)
        for (let i = 0; i < 3; i++) ((c.fillStyle = cyan), c.fillRect(-21 + 6 * i, -4, 2, 8))
        lens(12, 0, 11)
      } else if (type === 1) {
        pair(() => {
          part('M-21 9 Q-39 14 -37 28 L-14 22 L0 10Z', shell)
          part('M-31 19 l1 6', null, '#fff', 3)
          jet(-31, 9)
        })
        part('M-31 -14 Q-3 -48 28 -20 Q54 0 28 20 Q-3 48 -31 14Z', shell)
        part('M-12 -25 Q-23 -1 -12 25', null, '#7c4119', 2)
        for (let i = -1; i <= 1; i++) part('M-26 ' + i * 6 + 'h7', null, ink, 3)
        lens(13, 0, 20)
        pair(() => {
          dot(7, 25, 3, ink)
          dot(7, 25, 2, '#fff')
          dot(31, 16, 3, '#fff')
        })
      } else {
        part('M-24 -24 H16 L39 0 L16 24 H-24Z', steel)
        pair(() => {
          jet(-35, 23)
          part('M-32 15 H19 L30 22 L17 31 H-25 L-32 28Z', gradient(14, 32, '#ffca7d', '#ff5522', '#a81422'))
          part('M-18 16h6v14h-6Z', '#fff', null)
          part('M-9 20h21v6H-9Z', ink, null)
          part('M-7 23h16', null, cyan, 2)
          dot(23, 23, 3, 'white')
        })
        part('M-20 -9 L-7 -16 L25 -13 L43 0 L25 13 L-7 16 L-20 9Z', shell)
        part('M-16 -7H0V7H-16Z', steel)
        lens(14, 0, 11)
      }
      light(37, 0, 14, '#5effffae')
      dot(37, 0, 3, 'white')
    }

    this.preview = (canvas, model) => {
      const main = c
      c = canvas.getContext('2d')
      c.save()
      c.clearRect(0, 0, canvas.width, canvas.height)
      const scale = Math.min(canvas.width / 156, canvas.height / 115)
      c.translate(canvas.width * 0.52, canvas.height * 0.52)
      c.scale(scale, scale)
      c.rotate(-0.35)
      light(0, 0, 90, '#308af86e')
      hull(model)
      c.restore()
      c = main
    }

    // Sharp red silhouettes mark fixed hazards, independent of pearl stuns.
    const spine = new Path2D('M-5 -13 L0 -35 L5 -13Z')
    function urchin({ x, y }, t) {
      c.save()
      c.translate(x, y)
      light(0, 0, 66, '#ff234883')
      for (let i = 0; i < 12; i++) {
        c.rotate(tau / 12)
        paint(spine, '#49133e', '#ff755e', 1.6)
        dot(0, -34, 2, '#ffceb7')
      }
      dot(0, 0, 21, '#ff786a')
      dot(0, 0, 19, '#210d34')
      for (let i = 0; i < 8; i++) {
        c.rotate(tau / 8)
        dot(0, 15, 1.6, '#ff7e8c')
      }
      dot(0, 0, 10 + Math.sin(4 * t), '#fa3654')
      paint(new Path2D('M-4 -4L4 4 M4 -4L-4 4'), null, 'white', 2.8)
      c.restore()
    }

    function descent(t) {
      c.save()
      c.translate(640, 637)
      light(0, 0, 112, '#17fff9df')
      for (let side of [-1, 1]) {
        for (let i = 0; i < 48; i++) {
          const u = (i / 48 + t * 0.39) % 1
          const x = side * (64 - 41 * u + 11 * Math.sin(u * 9 + t))
          const y = -225 + 192 * u
          c.globalAlpha = u
          const r = 1.5 + 3 * ((i % 5) / 5)
          dot(x, y, r, cyan)
          dot(x, y, r * 0.6, '#08689b')
        }
      }
      c.globalAlpha = 1
      for (let i = 0; i < 3; i++) {
        const y = -120 + 19 * i + 4 * Math.sin(t * 4 - i)
        paint(new Path2D('M-13 ' + y + 'l13 8 13 -8'), null, cyan, 4)
      }
      dot(0, 0, 48, cyan)
      dot(0, 0, 45, '#013452')
      for (let j = 0; j < 24; j++)
        dot(Math.sin(t + (j * tau) / 24) * 47, Math.cos(t + (j * tau) / 24) * 47, 2.5, 'white')
      label('DIVE', 0, 8, 'white', 24)
      c.restore()
    }

    function jelly(f, t) {
      c.save()
      c.translate(f.x, f.y + Math.sin(t * 2 + f.i) * 5)
      if (f.stun > 0) {
        // Countdown arc empties as the bell regains its color.
        c.beginPath()
        c.arc(0, -5, 41, -Math.PI / 2, -Math.PI / 2 + Math.PI * f.stun)
        c.lineWidth = 4
        c.strokeStyle = f.stun < 0.5 ? gold : cyan
        c.stroke()
        c.globalAlpha = 1 - Math.min(0.6, f.stun * 1.2)
      }
      light(0, 7, 102, '#ff1ba477')
      for (let i = -4; i <= 4; i++) {
        let l = 99 - Math.abs(i) * 11 + 10 * Math.sin(i * 3)
        c.beginPath()
        c.moveTo(i * 6, 0)
        for (let j = 0; j <= l; j += 2)
          c.lineTo(i * 6 + Math.sin(j / 11 + t * 3 + i) * j * 0.1 + Math.sin(t + f.i) * j * 0.28, j)
        c.strokeStyle = gradient(0, l, '#ffcbfb', pink, '#752dee00')
        c.lineWidth = i % 2 ? 3 : 1.4
        c.stroke()
      }
      c.scale(1 + 0.09 * Math.sin(t * 4 + f.i), 1)
      paint(
        new Path2D('M-36 6 C-36 -49 36 -49 36 6 Q34 15 23 9 Q12 19 0 11 Q-14 19 -23 9 Q-36 16 -36 6'),
        gradient(-35, 13, '#fff5ff', '#ff52ca', '#9b1cd6aa', '#ff96ec'),
        '#ffbaea',
        2,
      )
      for (let i = -2; i <= 2; i++)
        paint(new Path2D('M0 -32 Q' + i * 18 + ' -26 ' + i * 12 + ' 7'), null, '#ffb2ee9e')
      dot(-11, -21, 4, 'white')
      dot(-21, -14, 2, 'white')
      c.restore()
    }
    function label(txt, x, y, col = 'white', size = 22) {
      c.textAlign = 'center'
      c.font = 'bold ' + size + 'px monospace'
      c.fillStyle = col
      c.fillText(txt, x, y)
    }

    function hud(wave, score, hp, remaining) {
      c.fillStyle = gradient(0, 87, '#040e2ef5', '#040e2ed6', '#03042300')
      c.fillRect(0, 0, 1280, 87)
      label('DIVE  ' + String(wave).padStart(2, '0'), 105, 44, cyan, 27)
      label('SCORE', 430, 42, '#bdd1fa', 20)
      label(String(score).padStart(6, '0'), 562, 46, 'white', 34)
      light(822, 34, 20, '#ffbd44aa')
      dot(822, 34, 10, gold)
      dot(819, 31, 3, 'white')
      label(8 - remaining + ' / 8', 897, 44, gold, 28)
      for (let i = 0; i < 3; i++) label('♥', 1102 + 48 * i, 47, i < hp ? pink : '#536891', 39)
    }

    this.draw = (engine, model = 1) => {
      const { t, p, pearls, foes, shots, hp, score, wave, flash, ring, ringCenter, wake } = engine
      c.save()
      c.scale(screenCanvas.width / 1280, screenCanvas.height / 720)
      c.drawImage(bg, 0, 0)
      for (let [x, y, r] of dust)
        dot(x + 7 * Math.sin(t + y), (720 + y - ((t * r * 9) % 720)) % 720, r, '#abfcff75')
      if (!pearls.length) descent(t)
      for (const hazard of engine.urchins) urchin(hazard, t)
      for (let b of pearls) {
        let { x, y } = b
        light(x, y, 50 + 6 * Math.sin(t * 3 + x), '#ff9e00ab')
        dot(x, y, 12, gold)
        dot(x, y, 9, '#fff6b5')
        dot(x - 3, y - 4, 4, 'white')
        for (let j = 0; j < 6; j++)
          dot(x + 17 * Math.sin(t + (j * tau) / 6), y + 17 * Math.cos(t + (j * tau) / 6), 1.7, gold)
      }

      foes.forEach((f) => jelly(f, t))
      wake.forEach((v, i) => light(v.x, v.y, Math.max(1, 24 - i), '#10efff26'))
      if (ring > 0) {
        c.globalAlpha = ring
        c.beginPath()
        c.arc(ringCenter.x, ringCenter.y, 205 * (1 - ring / 0.56), 0, tau)
        c.strokeStyle = gold
        c.lineWidth = 5
        c.stroke()
        c.globalAlpha = 1
      }
      shots.forEach((b) => {
        light(b.x, b.y, 25, cyan)
        dot(b.x, b.y, 8, cyan)
        dot(b.x, b.y, 5, 'white')
      })
      c.save()
      c.translate(p.x, p.y)
      if (flash > 0) {
        c.beginPath()
        c.arc(0, 0, 49, 0, tau)
        c.strokeStyle = cyan
        c.lineWidth = 3
        c.globalAlpha = 0.68 + 0.28 * Math.cos(t * 12)
        c.stroke()
      }
      c.rotate(p.a)
      hull(model)
      c.restore()
      hud(wave, score, hp, pearls.length)
      c.restore()
    }
  }
}
