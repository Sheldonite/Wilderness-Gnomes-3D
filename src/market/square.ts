import * as T from 'three'
import { Batch, PI, TAU, brass, cos, cream, iron, lantern, randomSequence, sides, sin } from './craft'
import type { Materials, Point } from './craft'

const stone = 0xe2c497, slate = 0x48605d, limestone = 0xffebcd
const white = 0xffffff

function sash(b: Batch, x: number, y: number, z: number, width = .87, height = 1.35) {
  b.box([x, y, z], [width + .19, height + .16, .125], 0x644831)
  b.box([x, y, z + .08], [width, height, .055], white, 'windows')
  for (let i = -1; i <= 1; i++) {
    b.box([x + i * width / 2, y, z + .125], [.05, height + .1, .05], stone, 'stone')
    b.box([x, y + i * height * .25, z + .125], [width, .036, .05], stone, 'stone')
  }
  for (const side of sides)
    b.box([x, y + side * (height / 2 + .03), z + .11], [width + .28, .108, .28], limestone, 'stone')
  b.box([x, y + height / 2 + .16, z + .12], [width + .42, .08, .35], stone, 'stone')
}

function clock(b: Batch, y: number, z: number, size: number) {
  const face = (r: number, depth: number, tint: number) =>
    b.cylinder([0, y, z + depth], size * r, size * r, .08, tint, 'metal', 40, [PI / 2, 0, 0])
  face(1, 0, brass)
  face(.907, .045, iron)
  face(.765, .09, cream)
  for (let i = 0; i < 12; i++) {
    const a = i * PI / 6
    b.box([size * sin(a) * .63, y + size * cos(a) * .63, z + .14],
      [i % 3 ? .034 : .055, .16 * size, .03], iron, 'metal', [0, 0, -a])
  }
  b.pole([0, y, z + .185], [-.25 * size, y + .41 * size, z + .185], .036, iron, 'metal')
  b.pole([0, y, z + .185], [.53 * size, y + .3 * size, z + .185], .028, iron, 'metal')
  b.oval([0, y, z + .21], [.065, .065, .05], brass, 'metal')
}

function pediment(b: Batch, x: number, y: number, z: number, r: number, h: number) {
  const triangle = new T.Shape()
  triangle.moveTo(-r, 0)
  triangle.lineTo(0, h)
  triangle.lineTo(r, 0)
  triangle.closePath()
  const gable = new T.ExtrudeGeometry(triangle, { depth: .35, bevelEnabled: false })
  b.add(gable, [x, y, z - .38], [1, 1, 1], 0xd07548, 'stone')
  b.box([x, y, z - .49], [r * 2 + .45, .13, 1.25], limestone, 'stone')
  b.box([x, y - .155, z - .39], [r * 2 + .25, .18, .92], 0xbd8554, 'stone')
  for (const s of sides) {
    const rot: Point = [0, 0, -s * Math.atan(h / r)]
    const w = Math.hypot(r, h)
    b.box([x + s * r / 2, y + h / 2 + .065, z - 1.85], [w + .46, .21, 4.12], slate, 'metal', rot)
    b.box([x + s * r / 2, y + h / 2 + .015, z + .175], [w + .41, .14, .16], limestone, 'matte', rot)
    b.box([x + s * r / 2, y + h / 2 + .118, z + .214], [w + .43, .07, .17], brass, 'metal', rot)
  }
}

/** The courthouse portico doubles as the opening onto the woodland trail. */
function courthouse(b: Batch) {
  for (const s of sides) {
    const x = 6.45 * s
    b.box([x, 2.56, -15.2], [8.7, 5.12, 6], white, 'brick')
    b.box([x, .32, -12.22], [8.7, .64, .3], stone, 'stone')
    b.box([x, 4.91, -12.21], [8.7, .24, .35], stone)
    for (let i = 0; i < 5; i++) {
      const u = (3.07 + 1.49 * i) * s
      sash(b, u, 1.57, -12.2)
      sash(b, u, 3.72, -12.2, .8, 1.21)
    }
    // Projecting gables, tall quoins and bright stone cornices on the wings.
    b.box([8.75 * s, 2.5, -12.02], [3.75, 5, 1.38], 0xfff0e4, 'brick')
    for (const side of sides) {
      const u = 8.75 * s + .76 * side
      sash(b, u, 1.51, -11.32)
      sash(b, u, 3.57, -11.32, .81, 1.19)
      for (let i = 0; i < 11; i++) b.box([8.75 * s + 1.78 * side, i * .42 + .22, -11.33],
        [i % 2 ? .25 : .36, .401, .22], i % 2 ? 0xb9926a : 0xc99d6d)
    }
    b.box([8.75 * s, .35, -11.35], [4, .7, .54], stone, 'stone')
    pediment(b, 8.75 * s, 4.91, -11.15, 2, .84)
    b.oval([8.75 * s, 5.222, -11.11], [.162, .162, .08], brass, 'metal')
    b.box([9.84 * s, 6.05, -14.44], [.71, 2.3, .75], white, 'brick')
    b.box([9.84 * s, 7.19, -14.44], [.88, .22, .86], stone)
    // Tuscan columns with stepped plinths and turned capitals.
    for (const u of [2.48 * s, 4.16 * s]) {
      b.box([u, .33, -10.81], [.9, .66, .93], stone, 'stone')
      b.box([u, .682, -10.81], [.88, .14, .88], limestone, 'stone')
      b.cylinder([u, 2.64, -10.81], .258, .314, 3.72, limestone, 'stone', 24)
      for (let j = 0; j < 16; j++) {
        const a = j * PI / 8, dx = cos(a), dz = sin(a)
        b.pole([u + dx * .304, .92, -10.81 + dz * .304], [u + dx * .252, 4.32, -10.81 + dz * .252],
          .021, limestone, 'stone')
      }
      for (const [cy, r, h] of [[.79, .41, .11], [.88, .369, .097], [4.36, .31, .12], [4.46, .38, .08]])
        b.cylinder([u, cy, -10.81], r, r, h, stone, 'matte', 22)
      b.box([u, 4.573, -10.81], [.89, .17, .89], limestone, 'stone')
      b.shade(u, -10.81, 2.6, 2.7)
    }
    b.box([3.36 * s, .14, -10.97], [2.79, .28, 2.02], stone, 'stone')
    b.box([3.36 * s, .25, -11.2], [2.62, .28, 1.91], limestone, 'stone')
    b.shade(s * 3.26, -10.39, 5.72, 3)
    b.shade(s * 8.75, -11.3, 8.63, 2.881)
    b.pole([2.48 * s, 3.23, -10.81], [2.48 * s, 3.23, -10.05], .038, iron, 'metal')
    b.pole([2.48 * s, 3.09, -10.12], [2.48 * s, 3.23, -10.12], .02, iron, 'metal')
    lantern(b, 2.48 * s, 2.84, -10.12, .23)
  }
  b.box([0, 4.69, -11.25], [9.6, .155, 2.2], stone)
  b.box([0, 4.89, -11.25], [9.4, .31, 2.18], 0xae512b)
  for (let i = -15; i <= 15; i++) b.box([i * .297, 4.93, -10.12], [.11, .12, .125], limestone)
  pediment(b, 0, 5.18, -10, 4.9, 1.64)
  clock(b, 5.842, -9.967, .578)
  // Raised gilt laurel fronds either side of the clock.
  for (const s of sides) {
    for (let j = 0; j < 14; j++) {
      const u = .623 + j * .143, v = 5.481 + .066 * (u - 1.33) ** 2
      const r = .19 - .005 * j
      b.pole([s * u, v, -9.99], [s * (u + .15), v + .021 * (u - 1.33), -9.99], .018, brass, 'metal')
      b.oval([s * (u + .076), v + .103, -9.99], [.041, r, .042], brass, 'metal', [0, 0, -.657 * s])
      b.oval([s * (u + .069), v - .073, -9.99], [.033, r * .64, .04], brass, 'metal', [0, 0, .832 * s])
    }
  }
  b.box([0, 5.17, -15.17], [22.16, .18, 6.47], limestone)
  for (const s of sides) {
    b.box([0, 5.72, -15.17 + s * 1.66], [22.17, .32, 3.7], slate, 'metal', [s * .331, 0, 0])
    for (let j = -21; j <= 21; j++) {
      b.box([j * .51, 5.884, -15.17 + s * 1.6], [.045, .047, 3.69], 0x709175, 'metal', [s * .331, 0, 0])
    }
  }
  b.box([0, 6.36, -15.17], [22.29, .18, .25], 0x70877a, 'metal')
  // Vaulted passage and ring of individually cut voussoirs.
  const vault = new T.Shape()
  vault.moveTo(-2.11, 0)
  vault.lineTo(-2.11, 2.96)
  vault.lineTo(2.11, 2.96)
  vault.lineTo(2.11, 0)
  vault.absarc(0, 0, 2.11, 0, PI, false)
  const arch = new T.ExtrudeGeometry(vault, { depth: 6, bevelEnabled: false })
  b.add(arch, [0, 2.14, -18.2], [1, 1, 1], 0x985b42)
  for (let i = 0; i < 19; i++) {
    const a = (i + .5) * PI / 19
    b.box([cos(a) * 2.225, 2.14 + sin(a) * 2.225, -12.15],
      [i === 9 ? .49 : .32, .355, .36], i === 9 ? brass : stone, 'stone', [0, 0, a])
  }
  b.shade(0, -14.35, 15, 11)
  // The octagonal cupola and ribbed copper dome above the roofline.
  const domeZ = -14.64
  b.cylinder([0, 7.02, domeZ], 1.68, 1.68, 1.93, 0xac5331, 'matte', 8, [0, PI / 8, 0])
  for (const y of [6.42, 7.86, 8.02])
    b.cylinder([0, y, domeZ], 1.85, 1.83, .121, stone, 'matte', 8, [0, PI / 8, 0])
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4
    b.box([1.56 * sin(a), 7.17, domeZ + 1.56 * cos(a)], [.54, .93, .081], iron, 'metal', [0, a, 0])
    for (const s of sides) {
      const t = a + s * .25
      b.cylinder([1.62 * sin(t), 7.17, domeZ + 1.62 * cos(t)], .06, .07, 1.24, stone)
    }
    const meridian: T.Vector3[] = []
    for (let j = 0; j <= 10; j++) {
      const angle = PI * j / 20
      meridian.push(new T.Vector3(1.69 * sin(a) * cos(angle), 8.1 + 1.77 * sin(angle),
        domeZ + 1.69 * cos(a) * cos(angle)))
    }
    b.add(new T.TubeGeometry(new T.CatmullRomCurve3(meridian), 10, .042, 6),
      [0, 0, 0], [1, 1, 1], brass, 'metal')
  }
  b.add(new T.SphereGeometry(1, 32, 12, 0, TAU, 0, PI / 2), [0, 8.084, domeZ],
    [1.68, 1.756, 1.68], 0x354249, 'metal')
  b.cylinder([0, 9.965, domeZ], .31, .51, .72, iron, 'metal', 8)
  b.cylinder([0, 10.39, domeZ], .08, .45, .29, brass, 'metal', 8)
  b.cylinder([0, 10.933, domeZ], .03, .062, .99, brass, 'metal')
  b.oval([0, 11.37, domeZ], [.128, .128, .128], brass, 'metal')
}

function pave(b: Batch, random: () => number) {
  b.box([0, -.19, 0], [65, .35, 72], white, 'pavement')
  b.box([0, -.044, -4.5], [4.01, .088, 31], white, 'path')
  for (const s of sides) {
    for (let i = -36; i < 23; i++) {
      const z = i * .5
      b.box([s * 2.07, -.031, z], [.155, .058, .493], 0xc8a477, 'stone')
    }
    for (const z of [-5.06, 1.24]) {
      const x = (z < 0 ? 4.48 : 5.61) * s
      const width = z < 0 ? 4.46 : 5.31
      b.box([x, -.04, z], [width, .076, 4.5], 0xffecda, 'path')
      for (const d of sides) {
        b.box([x + d * width / 2, -.044, z], [.09, .069, 4.6], stone, 'stone')
        b.box([x, -.044, z + d * 2.282], [width + .09, .069, .09], stone, 'stone')
      }
    }
  }
  // Bronze inlay flush with the paving stones at the crossroads.
  for (const z of [5, -1.44]) {
    for (const radius of [1.34, 1.43])
      b.add(new T.RingGeometry(radius, radius + .022, 72), [0, .004, z],
        [1, 1, 1], brass, 'metal', [-PI / 2, 0, 0])
    for (let i = 0; i < 16; i++) {
      const a = i * PI / 8
      if (i % 2) {
        b.oval([1.366 * sin(a), .007, z + 1.366 * cos(a)], [.052, .014, .052], brass, 'metal')
      } else {
        const r = i % 4 ? .92 : 1.32
        for (const sign of sides) {
          const g = new T.Shape()
          g.moveTo(0, 0)
          g.lineTo(.145 * sign, .32)
          g.lineTo(0, r)
          g.closePath()
          b.add(new T.ShapeGeometry(g), [0, .005, z], [1, 1, 1], sign > 0 ? brass : 0x98652f,
            'metal', [-PI / 2, 0, a])
        }
      }
    }
  }
  for (let i = 0; i < 390; i++) {
    const x = (2 * random() - 1) * 12, z = random() * 20 - 11
    if (Math.abs(x) < 2.05 && random() < .9) continue
    const s = .02 + random() * .047
    b.oval([x, .004, z], [s, .008, s * .43], [0xb37327, 0x876122, 0x91613e, 0xcf9949][i % 4], 'matte',
      [0, random() * TAU, 0])
  }
}

function tree(b: Batch, random: () => number, x: number, z: number, h: number) {
  const trunk = 0x815e49, f = h / 8
  const color = [0x93a530, 0xa38f25, 0x6c963f, 0xd99a1c][Math.floor(random() * 4)]
  b.pole([x, 0, z], [x + .1, .64 * h, z], .368 * f, trunk, 'wood', .17 * f)
  for (let j = 0; j < 10; j++) {
    const a = j * 2.4
    const r = (j < 7 ? .225 : .09) * h
    const u = r * cos(a), v = r * sin(a), y = (random() * .17 + .59 + (j < 7 ? 0 : .19)) * h
    b.pole([x, h * (.255 + j * .039), z], [x + u, y, z + v], .182 * f, trunk, 'wood', .049 * f)
    for (let i = 0; i < 13; i++) {
      const t = random() * TAU
      const point: Point = [x + u + .93 * f * cos(t), y + (random() - .5) * 1.64 * f,
        z + v + .93 * f * sin(t)]
      b.plane(point, 2.68 * f, 2.45 * f, color, 'leaves',
        [random() * PI, random() * PI, random() * PI])
    }
  }
  b.shade(x, z, 1.48 * h, 1.38 * h)
}

export function planter(b: Batch, x: number, z: number, random: () => number, y = 0, r = .352) {
  b.cylinder([x, y + .584 * r, z], r, .65 * r, r * 1.2, 0xb65633)
  b.cylinder([x, y + 1.17 * r, z], 1.08 * r, 1.05 * r, .2 * r, 0xe49356)
  b.cylinder([x, y + 1.271 * r, z], .95 * r, .95 * r, .02 * r, 0x513726)
  for (let i = 0; i < 20; i++) {
    const a = i * 2.4, u = .86 * r * sin(a), v = .86 * r * cos(a)
    const h = y + r * (1.38 + .58 * random())
    b.plane([x + u * .73, h, z + v * .73], 1.64 * r, 1.55 * r, 0x86ac39, 'leaves',
      [-.75, a, 0])
    for (let j = 0; j < 3; j++) {
      const radius = r * (.055 + .069 * random())
      b.oval([x + u + j * .1 * r, h + (i % 3) * .19 * r, z + v + random() * .17 * r],
        [radius, radius, radius], [0xffda56, 0xffebe1, 0xf67053, 0xeb86b9][i % 4])
    }
  }
  b.shade(x, z, 5.3 * r, 5.1 * r)
  b.shade(x, z, 2.75 * r, 2.6 * r)
}

function gardens(b: Batch, random: () => number) {
  for (const s of sides) {
    const x = s * 10.21
    b.box([x + s * 1.1, .225, 0], [2.4, .45, 30], white, 'brick')
    b.box([x + s * 1.1, .468, 0], [2.65, .121, 30], stone)
    for (let i = 0; i < 40; i++) {
      const y = .64 + random() * .33
      b.plane([x + s * .64, y, .69 * i - 13], 2.6, 2.23, 0x6f982e, 'leaves', [-.64, i, 0])
      b.plane([x + s * .44, y, .69 * i - 13], 1.98, 1.78, 0x839332, 'leaves', [-.71, i + 2, 0])
    }
    for (const z of [-9, -2.85, 3.45, 8.78]) {
      const u = s * 10.43
      b.cylinder([u, 1.51, z], .045, .104, 3.08, iron, 'metal')
      for (const [y, r, h] of [[.206, .23, .42], [.471, .19, .12], [.61, .131, .16], [2.87, .125, .11]])
        b.cylinder([u, y, z], r * .85, r, h, iron, 'metal')
      lantern(b, u, 3.32, z, .289)
      planter(b, s * 9.58, z + .71, random)
    }
    for (const z of [-5.85, .45, 6.24]) {
      const u = s * 9.663
      for (const t of sides) {
        b.box([u, .21, z + t * .8], [.53, .43, .072], iron, 'metal')
        b.box([u + .227 * s, .602, z + t * .8], [.096, .89, .072], iron, 'metal')
      }
      for (let j = 0; j < 4; j++) {
        b.box([u - .24 + j * .15, .473, z], [.127, .063, 2.3], 0xd38c54, 'wood')
        b.box([u + s * .184, .586 + j * .136, z], [.055, .124, 2.3], 0xcb8851, 'wood')
      }
      b.shade(u, z, 1.7, 3.68)
    }
    for (let i = 0; i < 6; i++) tree(b, random, s * (11.48 + random()), i * 5.47 - 12.8, 6.9 + random() * 3.65)
    for (const x of [3.3, 6.39, 9.83]) {
      tree(b, random, s * x, -20 - random() * 6, 7 + random() * 5)
      tree(b, random, s * (x - 2), -28 - random() * 3, 7 + random() * 4)
    }
  }
  // Receding bands of woodland beyond the archway. The trail bends up the
  // hillside, with raised banks on either side to keep its edges irregular.
  b.box([0, -.21, -24], [54, .427, 13], 0x95b73c, 'path')
  const ground = new T.PlaneGeometry(72, 26, 72, 24)
  const path = new T.PlaneGeometry(1, 26, 3, 24)
  const hill = (x: number, d: number) =>
    Math.max(0, d - 2.23) * .148 + sin(x * .69 + d * .74) * .115 + sin(d * .32) * .12
  for (let j = 0; j <= 24; j++) {
    const d = 26 * j / 24
    for (let i = 0; i <= 72; i++) {
      const x = i - 36
      ground.attributes.position.setXYZ(i + j * 73, x, hill(x, d) - .082, -17.4 - d)
      ground.attributes.uv.setXY(i + j * 73, i / 5, j / 4)
    }
    for (let i = 0; i <= 3; i++) {
      const x = (i - 1.5) * (1.096 - d * .03) + sin(.463 * d) * .79 + d * .052
      path.attributes.position.setXYZ(i + j * 4, x, Math.max(.017, hill(x, d)), -17.4 - d)
      path.attributes.uv.setXY(i + j * 4, i / 3, j / 4)
    }
  }
  // Rows run away from the player, opposite to PlaneGeometry's default winding.
  for (const geo of [ground, path]) {
    const index = geo.index!
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i)
      index.setX(i, index.getX(i + 1))
      index.setX(i + 1, a)
    }
    geo.computeVertexNormals()
  }
  b.add(ground, [0, 0, 0], [1, 1, 1], 0x8bc548, 'path')
  b.add(path, [0, 0, 0], [1, 1, 1], 0xe6c67b, 'path')
  for (let j = 0; j < 240; j++) {
    const z = -19 - random() * 18
    const x = (1.93 + random() * 11) * (j % 2 ? -1 : 1)
    const y = hill(x, -z - 17.4) + random() * .445
    b.plane([x, y, z], 1.82, 1.67, 0x709530, 'leaves', [-random(), random() * 2, 0])
  }
  for (let j = 0; j < 13; j++) {
    const x = (j - 6) * 3.46
    tree(b, random, x, -38 + sin(x) * 2, 9.51 + random() * 3.51)
    b.oval([x, 2.87, -38], [2.66, 2.314, 2.3], j % 2 ? 0x597525 : 0x556130)
  }
  for (const s of sides) {
    b.box([s * 17, 2.9, -18.21], [13, 5.9, 3], 0xdfc5b1, 'brick')
    b.box([s * 17, 6, -18.21], [13.11, .24, 3.35], stone)
  }
}

export function square(surfaces: Materials) {
  const b = new Batch(), random = randomSequence()
  pave(b, random)
  courthouse(b)
  gardens(b, random)
  const root = b.build(surfaces)
  for (const side of sides) {
    // Recessed streets, glimpsed between the foreground trees.
    for (let i = -3; i < 3; i++) {
      const h = 5.82 + random() * 4.3
      const x = i * 6.38
      b.box([x, h / 2, 0], [6.35, h, 6], i % 2 ? white : 0xdcbaba, 'brick')
      b.box([x, h, 0], [6.413, .283, 6.778], stone)
      b.box([x, h - .366, 3.05], [6.379, .125, .42], cream)
      for (const u of [-2, 0, 2]) {
        sash(b, x + u, 1.562, 3)
        sash(b, x + u, h - 1.93, 3)
      }
    }
    const buildings = b.build(surfaces)
    buildings.position.x = side * 18
    buildings.rotation.y = -side * PI / 2
    root.add(buildings)
    for (const x of [3.21, 8.25]) {
      tree(b, random, side * x, 16.8, 7.65 + random() * 1.233)
      planter(b, side * x, 11.22, random)
      lantern(b, side * (x - .66), 2.703, 13.334, .267)
      b.cylinder([side * (x - .66), 1.28, 13.334], .072, .15, 2.545, iron, 'metal')
    }
    b.box([side * 6.73, .365, 12.182], [10.46, .73, .48], white, 'brick')
    b.box([side * 6.73, .786, 12.182], [10.56, .116, .61], limestone)
    root.add(b.build(surfaces))
    if (side === 1) {
      const south = buildings.clone()
      south.position.set(0, 0, 21)
      south.rotation.y = PI
      root.add(south)
    }
  }
  return root
}
