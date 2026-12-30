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
    function bloom() {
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
    }
    function rift() {
      c.save()
      c.scale(4 / 3, 4 / 3)
      const g = c,
        ink = '#110d1b',
        sin = Math.sin
      function rect(x, y, w, h, color, d = c) {
        d.fillStyle = color
        d.fillRect(x, y, w, h)
      }
      function path(points, color, width = 0, d = c) {
        d.beginPath()
        for (let i = 0; i < points.length; i += 2) d.lineTo(points[i], points[i + 1])
        if (width) {
          d.strokeStyle = color
          d.lineWidth = width
          d.stroke()
        } else {
          d.fillStyle = color
          d.fill()
        }
      }
      function glow(x, y, r, color, d = c) {
        const a = d.createRadialGradient(x, y, 0, x, y, r)
        a.addColorStop(0, color)
        a.addColorStop(1, color.slice(0, 7) + '00')
        rect(x - r, y - r, r * 2, r * 2, a, d)
      }
      let seed = 137
      function rand() {
        return (seed = (seed * 16807) % 2147483647) / 2147483647
      }
      const sky = g.createLinearGradient(0, 0, 0, 540)
      ;['#210f20', '#792332', '#e55226', '#ffad45'].forEach((s, i) => sky.addColorStop(i / 3, s))
      rect(0, 0, 960, 540, sky, g)
      for (let n = 0; n < 4; n++) {
        for (let x = -20; x < 1010; x += 16 + rand() * 42) {
          let h = 200 + n * 76 + rand() * 125 - 180 * Math.pow(Math.abs(x - 480) / 480, 2)
          let w = 15 + rand() * 40
          path(
            [
              x - w,
              540,
              x - w * 0.5,
              h + 15,
              x - w * 0.42,
              h,
              x + w * 0.25,
              h - 7,
              x + w * 0.42,
              h + 11,
              x + w * 0.7,
              h + 115,
              x + w,
              540,
            ],
            ['#84223080', '#942234a0', '#67192ac0', '#431329'][n],
            0,
            g,
          )
        }
      }
      for (let i = 0; i < 580; i++) glow(rand() * 960, rand() * 500, rand() * 98, '#210e231e', g)
      for (let x of [118, 305, 701, 879]) {
        let y = x === 118 ? 303 : x === 879 ? 237 : 412,
          w = x === 118 ? 33 : 19
        for (let j = 0; j < 80; j++)
          glow(x - 25 * sin(j * 0.08) + rand() * 32, y - j * 4, 32 + j * 0.55, '#230e1d44', g)
        glow(x, y, 108, '#ff6112', g)
        path(
          [
            x - w * 2,
            540,
            x - w,
            y + 40,
            x - w * 1.1,
            y + 4,
            x - w * 0.7,
            y - 7,
            x + w,
            y,
            x + w * 0.9,
            y + 42,
            x + w * 2,
            540,
          ],
          '#301126',
          0,
          g,
        )
        path([x - w, y + 2, x + w, y, x + 4, y + 6], '#ffdc50', 0, g)
        for (let j = 0; j < 20; j++) {
          let a = x + (rand() - 0.5) * w * 2
          path([a, y + 4, a + 4, y + rand() * 60 + 18, a + 1, y + 3], j % 2 ? '#ff5412' : '#761127', 0, g)
        }
      }
      for (let i = 0; i < 85; i++) {
        let x = rand() * 960,
          y = 460 + rand() * 80 - 140 * Math.pow(Math.abs(x - 480) / 480, 4)
        let w = 18 + rand() * 56
        path([x - w, 540, x - w, y + 25, x, y, x + w, y + 18, x + w * 2, 540], ink, 0, g)
        path([x - w, y + 25, x, y, x + w, y + 18, x - 5, y + 9, x - 15, y + 22], '#52192a', 0, g)
        if (i % 3 === 0) {
          glow(x, y, 89, '#ff4500a0', g)
          path(
            [x - w, y + 25, x, y, x + 7, y + 7, x - 14, y + 34, x + 7, y + 66, x - 19, y + 35, x, y + 6],
            '#ff580b',
            0,
            g,
          )
          path([x - w, y + 25, x, y, x - 16, y + 34], '#ffda55', 2, g)
        }
      }

      rect(0, 0, 960, 540, '#0f0a2866')
      c.restore()
    }
    function narrows() {
      c.fillStyle = gradient(0, 720, '#008e95', '#06496a', '#071c41', '#040f2d')
      c.fillRect(0, 0, 1280, 720)
      light(750, -80, 610, '#1ce6cb9d')
      for (let i = 0; i < 44; i++) {
        const x = 1280 * rnd(),
          w = 100 * rnd()
        paint(
          new Path2D('M' + x + ' 0 h' + w + ' l-380 720 h-' + 2 * w + 'Z'),
          gradient(0, 610, '#baffdf10', '#28fff000'),
        )
      }
      const leaf = new Path2D('M0 0Q-3 -34 28 -49 Q40 -56 41 -73 Q45 -38 30 -28 Q10 -21 0 0')
      for (let layer = 0; layer < 3; layer++) {
        for (let i = 0; i < 34; i++) {
          let x = 1280 * rnd(),
            height = (0.5 + rnd() * 0.55) * (95 + 530 * Math.pow(Math.abs(x / 640 - 1), 2))
          if (layer === 0) height += 155
          c.save()
          c.globalAlpha = [0.21, 0.5, 1][layer]
          c.translate(x, 737)
          const dy = 38,
            phase = rnd() * tau
          const bend = (y) => Math.sin(phase + y * 0.016) * 30
          for (let y = 0; y < height; y += dy) {
            const a = bend(y),
              b = bend(y + dy)
            paint(new Path2D('M' + a + ' ' + -y + ' L' + b + ' ' + (-y - dy)), null, '#00273c', 5)
            c.save()
            c.translate(a, -y)
            c.scale(y % 76 === 0 ? 1 : -1, 0.68 + rnd() * 0.58)
            c.rotate((b - a) * 0.01)
            paint(leaf, gradient(-73, 0, layer === 2 ? '#188a89' : '#036579', '#003449', '#06152f'))
            paint(new Path2D('M0 0Q4 -27 27 -42'), null, '#65ffea48', 1.5)
            if (rnd() < 0.29) {
              light(29, -45, 15, '#55ffc3a8')
              dot(29, -45, 2.3, '#81ffcf')
            }
            c.restore()
          }
          c.restore()
        }
      }
      for (let i = 0; i < 140; i++) {
        const x = rnd() * 1280,
          y = 730 - rnd() * 60,
          r = 10 + rnd() * 48
        dot(x, y, r, gradient(y - r, y, '#0f4454', '#030f29'))
      }
    }
    function current({ x, y, w, h, vx }, t) {
      c.save()
      c.translate(x + (vx < 0 ? w : 0), y)
      if (vx < 0) c.scale(-1, 1)
      c.beginPath()
      c.rect(0, 0, w, h)
      c.clip()
      c.fillStyle = gradient(0, h, '#39eff346', '#008eb740', '#39eff346')
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 4; i++) {
        const line = new Path2D()
        for (let x = 0; x <= w + 12; x += 12) {
          line.lineTo(x, 9 + ((h - 18) * i) / 3 + 6 * Math.sin(x * 0.019 - t * 1.8 + i))
        }
        paint(line, null, i === 0 || i === 3 ? '#7dfaed90' : '#99ffff40', 2)
      }
      for (let x = ((Math.abs(vx) * t) % 134) - 70; x < w; x += 134) {
        c.save()
        c.translate(x, h * 0.5)
        paint(new Path2D('M0 -12L12 0L0 12 M12 -12L24 0L12 12'), null, '#b2ffffc0', 4)
        c.restore()
      }
      c.restore()
    }

    function vent({ x, y, r, phase, progress }, t) {
      const live = phase === 'active',
        warn = phase === 'warning'
      c.save()
      c.translate(x, y)
      light(0, 0, r * 1.65, live ? '#ff4900ee' : '#ff570088')
      dot(0, 0, r + 2, live ? '#fffac2' : warn ? '#ffbe58' : '#ac5242')
      dot(0, 0, r, live ? '#ed3d10' : '#2c1631')
      for (let i = 0; i < 18; i++) {
        c.rotate(tau / 18)
        const d = r * (0.72 + 0.1 * Math.sin(i * 31))
        dot(0, -d, r * 0.17, live ? '#ff9411' : '#662234')
        dot(0, -d, r * 0.13, live ? '#ffca1c' : '#381533')
      }
      if (live) {
        light(0, 0, r, '#fffce5')
        for (let i = 0; i < 23; i++) {
          const d = ((i * 0.313 + t * 1.2) % 1) * r * 0.9
          dot(Math.sin(i * 7) * d, Math.cos(i * 7) * d, 3, '#fffeb0')
        }
        paint(new Path2D('M-13 -13L13 13 M-13 13L13 -13'), null, '#71112b', 7)
      } else if (warn) {
        c.beginPath()
        c.arc(0, 0, r - 3, -Math.PI / 2, -Math.PI / 2 + tau * progress)
        c.strokeStyle = '#fff8a3'
        c.lineWidth = 7
        c.stroke()
        for (let i = 0; i < 9; i++) {
          const u = (i * 0.218 + t * 0.9) % 1
          dot(Math.sin(i * 41) * r * 0.39, -r * u * 1.6, 4 * (1 - u), '#ffd38e')
        }
        label('!', 0, 12, '#ffffaf', 39)
      } else {
        light(0, 0, r * 0.76, '#ff592bde')
        dot(0, 0, r * 0.35, '#140f22')
      }
      c.restore()
    }

    // Repaint the cached terrain only when the dive enters another region.
    let region
    function scenery(next) {
      if (region === next) return
      region = next
      seed = 53
      const main = c
      c = bg.getContext('2d')
      c.save()
      if (region === 'Ember Rift') rift()
      else if (region === 'Drift Narrows') narrows()
      else bloom()
      c.restore()
      c = main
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
          ['#f9ffff', '#89fff1', '#559afa', '#7024b5'],
          ['#ffe9bf', '#cc9577', '#9e4764', '#351c4b'],
          ['#fff4a5', '#fa8334', '#cc1721', '#360926'],
          ['#fffed3', '#f7b413', '#fff899', '#e27a0d', '#7a3311'],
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
      } else if (type === 1 || type === 6) {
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
        if (type === 6) {
          light(0, -28, 34, '#fff095a0')
          part(
            'M-18 -26 L-23 -44 L-11 -38 L-5 -52 L2 -38 L13 -45 L9 -27Z',
            gradient(-51, -25, '#ffed7f', '#e89816', '#fff9b9'),
            ink,
          )
          part('M-17 -30 L9 -31', null, '#975018', 2.4)
          part('M-5 -42l4 6 -4 4 -4 -4Z', '#ed2678', 'white', 1)
          for (let [x, y] of [
            [-23, -44],
            [-5, -52],
            [13, -45],
          ])
            dot(x, y, 2.4, '#fff4ad')
          part('M-23 -16 Q-19 -22 -12 -23', null, 'white', 2)
          dot(31, -15, 3.8, 'white')
        }
      } else if (type === 2) {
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
      } else if (type === 3) {
        light(-14, 0, 65, '#47f3ee9f')
        pair(() => {
          part(
            'M21 3 Q14 33 -42 46 Q-15 26 -29 12 L-43 5Z',
            gradient(0, 45, '#9566ffcc', '#6ff9ff66', '#bcffffaa'),
            cyan,
          )
          part('M10 12 Q-2 29 -33 41 M-1 9 Q-12 31 -36 42', null, '#e3faff', 1)
          part('M-21 13 Q-45 26 -65 13 Q-35 20 -20 6Z', '#9985ffab', '#9edfff', 1)
          for (let j = 0; j < 5; j++) dot(-2 - 7 * j, 24 + j * 4, 1.4, '#fff')
        })
        part('M-44 0 Q-25 -15 16 -16 Q60 0 16 16 Q-25 15 -44 0', shell, '#d9ffff')
        part('M-51 0Q-29 -6 1 -4V4Q-29 6 -51 0', '#573cd6', cyan)
        lens(14, 0, 12)
      } else if (type === 4) {
        pair(() => {
          jet(-29, 18)
          part('M-29 9L-6 14 18 27 -12 34 -28 28Z', steel)
          part('M-19 26L-7 29', null, cyan)
        })
        part('M-15 -27L18 -21 42 0 18 21 -15 27Z', shell)
        dot(-9, 0, 31, ink)
        dot(-9, 0, 29, shell)
        c.save()
        c.translate(-9, 0)
        for (let i = 0; i < 12; i++) {
          c.rotate(tau / 12)
          part('M-2 -28 Q2 -24 4 -16', null, '#4a2435', 2)
          dot(3, -25, 1.8, '#fff5d8')
        }
        dot(0, 0, 20, ink)
        part(
          'M13 14 C-3 29 -25 8 -16 -10 C-7 -26 16 -17 13 0 C10 15 -10 12 -8 0 Q-5 -8 2 -3',
          null,
          '#ffd49b',
          4,
        )
        c.restore()
        lens(23, 0, 11)
      } else if (type === 5) {
        light(-14, 0, 70, '#ff4200ad')
        pair(() => {
          part('M-14 4 L-61 16 L-39 5 -46 1Z', '#ff6e12', '#ffb00d')
          part('M23 1 L-6 30 -45 39 -36 17 -44 6 Z', shell, ink)
          part('M18 8 L-11 29 -42 35 -36 18 -41 8Z', '#351631')
          part('M-37 32L-27 21 -20 23 -12 12 M-27 21L-31 13', null, '#ff9a33', 2.3)
          part('M-38 36L-8 29 18 8', null, '#ffe470', 1.6)
        })
        part('M-33 -4 L-14 -15 9 -19 41 0 9 19 -14 15 -33 4Z', shell)
        part('M-30 -4 L-12 -10 14 0 -12 10 -30 4Z', ink)
        part('M-32 0 L-18 -3 -16 2 -7 -1', null, '#ffdd62', 2)
        lens(15, 0, 11)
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
      const sway = Math.sin(t + f.i) * 0.28
      for (let i = -4; i <= 4; i++) {
        const l = 99 - Math.abs(i) * 11 + 10 * Math.sin(i * 3)
        c.beginPath()
        c.moveTo(i * 6, 0)
        for (let j = 4; j <= l; j += 4)
          c.lineTo(i * 6 + Math.sin(j / 11 + t * 3 + i) * j * 0.1 + sway * j, j)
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
    function label(txt, x, y, col = 'white', size = 22, maxWidth = 1280) {
      c.textAlign = 'center'
      c.font = 'bold ' + size + 'px monospace'
      c.fillStyle = col
      c.fillText(txt, x, y, maxWidth)
    }

    function hud(wave, score, hp, remaining, endless) {
      c.fillStyle = gradient(0, 87, '#040e2ef5', '#040e2ed6', '#03042300')
      c.fillRect(0, 0, 1280, 87)
      const number = String(wave).padStart(2, '0')
      if (endless) label('ENDLESS  ' + number, 170, 44, cyan, 25, 290)
      else label('DIVE  ' + number, 105, 44, cyan, 27)
      label('SCORE', 430, 42, '#bdd1fa', 20)
      label(String(score).padStart(6, '0'), 562, 46, 'white', 34, 174)
      light(822, 34, 20, '#ffbd44aa')
      dot(822, 34, 10, gold)
      dot(819, 31, 3, 'white')
      label(8 - remaining + ' / 8', 897, 44, gold, 28)
      for (let i = 0; i < 3; i++) label('♥', 1102 + 48 * i, 47, i < hp ? pink : '#536891', 39)
    }

    this.draw = (engine, model = 1) => {
      const { reduced, p, pearls, foes, shots, hp, score, wave, flash, ring, ringCenter, wake } = engine
      // Freeze decoration only. Hazard phases, stun countdowns and positions
      // continue to follow simulation time, including when sound is muted.
      const t = reduced ? 0 : engine.t
      c.save()
      c.scale(screenCanvas.width / 1280, screenCanvas.height / 720)
      scenery(engine.level.region)
      c.drawImage(bg, 0, 0)
      for (const lane of engine.currents) current(lane, t)
      for (const v of engine.vents) vent(v, t)
      if (!reduced) {
        c.beginPath()
        for (const [x, y, r] of dust) {
          const px = x + 7 * Math.sin(t + y)
          const py = (720 + y - ((t * r * 9) % 720)) % 720
          c.moveTo(px + r, py)
          c.arc(px, py, r, 0, tau)
        }
        c.fillStyle = region === 'Ember Rift' ? '#ffb55aac' : '#abfcff75'
        c.fill()
      }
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
      if (!reduced) wake.forEach((v, i) => light(v.x, v.y, Math.max(1, 24 - i), '#10efff26'))
      if (ring > 0) {
        c.globalAlpha = ring
        c.beginPath()
        c.arc(ringCenter.x, ringCenter.y, reduced ? 205 : 205 * (1 - ring / 0.56), 0, tau)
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
        c.globalAlpha = reduced ? 1 : 0.68 + 0.28 * Math.cos(t * 12)
        c.stroke()
      }
      c.rotate(p.a)
      hull(model)
      c.restore()
      hud(wave, score, hp, pearls.length, engine.endless)
      c.restore()
    }
  }
}
