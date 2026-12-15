import * as T from 'three'
import { Batch, PI, TAU, brass, cos, cream, iron, lantern, sides, sin } from './craft'
import type { Materials, Point } from './craft'
import { planter } from './square'

export const shops = {
  forge:      { color: 0xc23e21, seam: 0x751d1d, hair: 0x4e3125, skin: 0xd79563, coat: 0x8f6039 },
  apothecary: { color: 0x138864, seam: 0x195846, hair: 0x873b22, skin: 0xffba88, coat: 0x528774 },
  outfitter:  { color: 0xc94f83, seam: 0x822f63, hair: 0xdfd2b1, skin: 0xb1704c, coat: 0x4a7396 },
  curios:     { color: 0x555bb5, seam: 0x37376e, hair: 0xe9dfc8, skin: 0xe8ad84, coat: 0x7a5290 },
}
export type Shop = keyof typeof shops
const chestnut = 0xc47d40, walnut = 0x875333

function canopy(b: Batch, id: Shop) {
  const { color, seam } = shops[id]
  const ridge = (x: number) => 3.22 + .11 * (1 - x * x)
  // Sewn canvas descends from a high ridge in folds. Each stripe shares
  // vertices with its neighbour at the scallops, without coplanar decals.
  const drape = (stripe: number, u: number, v: number): Point => {
    const t = (stripe + u) / 11 * 2 - 1
    const sag = .11 * sin(PI * v)
    const fold = .057 * sin(PI * u)
    return [t * (1.85 + .216 * v), ridge(t) - .537 * v - sag + fold, -.44 + 1.88 * v]
  }
  for (let stripe = 0; stripe < 11; stripe++) {
    const c = stripe % 2 ? 0xffedc4 : color
    const g = new T.PlaneGeometry(1, 1, 6, 8)
    const valance = new T.PlaneGeometry(1, 1, 6, 2)
    for (let i = 0; i <= 6; i++) {
      const u = i / 6
      for (let j = 0; j <= 8; j++) g.attributes.position.setXYZ(i + 7 * j, ...drape(stripe, u, j / 8))
      const [x, y, z] = drape(stripe, u, 1)
      const h = .154 + .164 * Math.sqrt(1 - (2 * u - 1) ** 2)
      valance.attributes.position.setXYZ(i, x, y, z)
      valance.attributes.position.setXYZ(i + 7, x, y - .116, z - .02)
      valance.attributes.position.setXYZ(i + 14, x, y - h, z + .029)
      if (i > 0) {
        const a = drape(stripe, (i - 1) / 6, 1)
        b.pole(a, [x, y, z], .013, brass, 'metal')
      }
      if (i === 3) b.oval([x, y - h, z + .037], [.029, .045, .029], brass, 'metal')
    }
    g.computeVertexNormals()
    valance.computeVertexNormals()
    b.add(g, [0, 0, 0], [1, 1, 1], c, 'cloth')
    b.add(valance, [0, 0, 0], [1, 1, 1], c, 'cloth')
    const mid = drape(stripe, .5, 0)
    b.box([mid[0], mid[1] - .245, -.896], [.348, .058, 1.075], c, 'cloth', [-.578, 0, 0])
  }
  b.box([0, 2.773, -1.328], [3.785, .191, .099], seam, 'cloth')
  // Brass finials and a turned support rail anchor the canopy.
  b.pole([-1.95, 3.222, -.44], [1.95, 3.222, -.44], .069, chestnut, 'wood')
  for (const s of sides) {
    b.oval([s * 1.888, 3.244, -.44], [.099, .112, .099], brass, 'metal')
    b.pole([s * 1.848, 3.208, -.44], [s * 2.055, 2.678, 1.433], .043, chestnut, 'wood')
    b.pole([s * 1.661, 2.234, .87], [s * 1.926, 2.7, 1.327], .049, chestnut, 'wood')
    b.pole([s * 1.888, 2.694, 1.353], [s * 1.888, 2.187, 1.353], .014, iron, 'metal')
    lantern(b, s * 1.888, 1.976, 1.353, .163)
  }
}

function bottle(b: Batch, p: Point, r: number, tint: number) {
  const [x, y, z] = p
  b.shade(x, z, r * 3.91, r * 3.21, y + .005)
  b.cylinder([x, y + r * .21, z], r * .81, r * .68, r * .37, tint, 'metal')
  b.oval([x, y + r * .97, z], [r, r * 1.043, r], tint, 'metal')
  b.cylinder([x, y + r * 2, z], .359 * r, .514 * r, .95 * r, tint, 'metal')
  b.cylinder([x, y + r * 2.456, z], .464 * r, .488 * r, .295 * r, brass, 'metal')
  b.cylinder([x, y + r * 2.717, z], .322 * r, .271 * r, .292 * r, chestnut)
  b.oval([x - r * .27, y + r * 1.341, z + r * .864], [.117 * r, .26 * r, .07 * r],
    0xfff9d3, 'light', [0, 0, -.37])
}

function book(b: Batch, x: number, y: number, z: number, tint: number, yaw: number) {
  b.box([x, y + .069, z], [.556, .098, .362], cream, 'matte', [0, yaw, 0])
  for (const h of [.011, .126]) b.box([x, y + h, z], [.58, .022, .38], tint, 'matte', [0, yaw, 0])
  b.box([x + sin(yaw) * .186, y + .068, z + cos(yaw) * .186], [.58, .133, .039], tint, 'matte',
    [0, yaw, 0])
}

function hat(b: Batch, x: number, y: number, z: number, r: number, color: number) {
  b.oval([x, y + r * .135, z], [r, .128 * r, .89 * r], color, 'cloth')
  b.cylinder([x, y + .564 * r, z], .287 * r, r * .667, r * .876, color, 'cloth', 18)
  b.cylinder([x - .192 * r, y + 1.164 * r, z], 0, .332 * r, .783 * r, color, 'cloth', 16, [0, 0, .81])
  b.cylinder([x, y + .313 * r, z], .596 * r, .671 * r, .157 * r, brass, 'metal', 16)
  b.oval([x - .438 * r, y + 1.391 * r, z], [.083 * r, .129 * r, .084 * r], brass, 'metal')
}

/** Raised guild badges on the four front panels. */
function badge(b: Batch, id: Shop) {
  const { seam } = shops[id]
  const tilt: Point = [PI / 2, 0, 0]
  b.cylinder([0, .49, 1.181], .286, .286, .046, brass, 'metal', 32, tilt)
  b.cylinder([0, .49, 1.209], .256, .256, .027, seam, 'matte', 32, tilt)
  switch (id) {
    case 'forge':
      b.pole([.119, .38, 1.236], [-.065, .612, 1.236], .024, cream, 'metal')
      b.box([-.064, .59, 1.244], [.238, .082, .038], brass, 'metal', [0, 0, .642])
      break
    case 'outfitter':
      b.oval([0, .407, 1.234], [.165, .037, .022], cream)
      b.cylinder([0, .514, 1.234], .035, .115, .218, brass, 'metal', 12)
      b.pole([0, .611, 1.234], [-.115, .656, 1.234], .046, brass, 'metal', .006)
      b.box([0, .454, 1.334], [.191, .027, .022], cream)
      break
    case 'apothecary':
      b.oval([0, .448, 1.238], [.112, .103, .033], cream)
      b.box([0, .573, 1.239], [.081, .111, .055], cream)
      b.box([0, .633, 1.239], [.115, .035, .055], brass, 'metal')
      b.oval([0, .427, 1.258], [.091, .063, .021], 0x4db379)
      break
    case 'curios':
      b.oval([-.028, .495, 1.231], [.161, .161, .018], cream)
      b.oval([.039, .526, 1.247], [.149, .149, .017], seam)
      for (const z of [0, PI / 2]) b.oval([.077, .511, 1.269], [.013, .086, .016], brass, 'metal', [0, 0, z])
  }
}

function stock(b: Batch, id: Shop) {
  for (const s of sides) {
    b.box([s * 1.014, 1.396, -.632], [1.093, .089, .54], chestnut, 'wood')
    b.box([s * 1.014, 1.334, -.79], [1.075, .102, .25], walnut, 'wood')
  }
  if (id !== 'apothecary') {
    for (const s of sides) {
      b.shade(.953 * s, .819, 1.18, .665, .997)
      b.shade(1.035 * s, -.645, 1.03, .553, 1.447)
    }
  }
  switch (id) {
    case 'apothecary':
      for (let i = 0; i < 6; i++) {
        const potions = [0x9e3c60, 0x4ac5b5, 0xa2af46, 0x5081de, 0xe67243, 0xb874c1]
        const x = (i % 3) * .327 + .681, s = i < 3 ? -1 : 1
        bottle(b, [s * x, 1.441, -.595], .118 + .016 * (i % 3), potions[i])
        bottle(b, [s * x, .993, .79 + .08 * (i % 2)], .145 - .023 * (i % 2), potions[5 - i])
      }
      break
    case 'outfitter':
      hat(b, -.951, 1.435, -.581, .42, 0x94558f)
      hat(b, .965, 1.435, -.581, .4, 0x7ead8c)
      hat(b, -.93, .995, .773, .393, 0x3c5893)
      for (let i = 0; i < 4; i++) {
        const tint = [0x6b9774, 0xe6d18a, 0xcd7e88, 0x638da9][i]
        b.box([.965, 1.04 + i * .085, .827], [.69 - i * .061, .084, .464], tint, 'cloth')
        b.cylinder([.965, 1.043 + i * .085, 1.05], .044, .044, .69 - i * .061, tint, 'cloth', 9,
          [0, 0, PI / 2])
      }
      break
    case 'curios':
      for (const s of sides) {
        for (let i = 0; i < 5; i++) {
          const h = .421 + .095 * (i % 3)
          const x = (.651 + i * .171) * s
          b.box([x, 1.44 + h / 2, -.658], [.161, h, .42], [0x395479, 0x9a4c36, 0x566641][i % 3])
          for (const offset of [.066, h - .073]) b.box([x, 1.44 + offset, -.429], [.152, .034, .042], brass, 'metal')
        }
      }
      book(b, -.921, .995, .791, 0x914027, -.12)
      book(b, -.916, 1.132, .781, 0x2e6b62, .112)
      book(b, -.94, 1.269, .779, 0x77589e, -.031)
      b.cylinder([.973, 1.066, .839], .14, .26, .142, brass, 'metal')
      b.oval([.973, 1.314, .839], [.231, .231, .231], 0x9485ed, 'metal')
      b.plane([.973, 1.314, 1.089], 1.265, 1.265, 0xa799ff, 'glow')
      break
    case 'forge':
      // Polished anvil, burnished shields, and fresh ingots.
      b.box([-.925, 1.036, .788], [.47, .09, .367], iron, 'metal')
      b.cylinder([-.925, 1.169, .788], .157, .218, .222, 0x586574, 'metal')
      b.box([-.919, 1.314, .788], [.56, .165, .279], 0x637585, 'metal')
      b.cylinder([-1.331, 1.319, .788], .014, .104, .302, 0x7e9196, 'metal', 12, [0, 0, PI / 2])
      for (const s of sides) {
        b.cylinder([s * 1.05, 1.868, -.684], .435, .435, .139, brass, 'metal', 22, [PI / 2, 0, 0])
        b.cylinder([s * 1.05, 1.868, -.602], .383, .383, .068, s < 0 ? 0x8d3625 : 0x475e6a,
          'metal', 22, [PI / 2, 0, 0])
        b.oval([s * 1.05, 1.868, -.561], [.157, .157, .119], brass, 'metal')
      }
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) {
        b.box([.772 + i * .119 + j * .238, 1.058 + i * .128, .791], [.222, .121, .36],
          [0x898e8a, 0xc57c51, brass][i], 'metal')
      }
  }
}

function shopkeeper(b: Batch, id: Shop, surfaces: Materials) {
  const { hair, skin, color, coat } = shops[id]
  const beard = id === 'forge' || id === 'curios'
  b.oval([0, .982, .178], [.343, .482, .256], coat, 'cloth')
  b.cylinder([0, 1.293, .181], .221, .314, .165, cream, 'cloth')
  b.oval([0, 1.203, .432], [.045, .051, .025], brass, 'metal')
  b.oval([0, 1.037, .386], [.192, .152, .054], id === 'forge' ? 0x593a24 : shops[id].seam, 'cloth')
  for (const s of sides) {
    b.pole([.128 * s, 1.099, .423], [.174 * s, 1.30, .34], .022, shops[id].seam)
    b.oval([.143 * s, 1.131, .424], [.019, .019, .015], brass, 'metal')
    b.oval([.299 * s, 1.113, .19], [.12, .224, .144], coat, 'cloth', [0, 0, s * .21])
    b.pole([.335 * s, .981, .202], [.321 * s, 1.031, .513], .105, coat)
    b.pole([.321 * s, 1.031, .486], [.321 * s, 1.043, .554], .104, cream)
    b.oval([.31 * s, 1.031, .61], [.096, .069, .119], skin)
  }
  const body = b.build(surfaces)
  b.oval([0, 0, 0], [.259, .273, .246], skin)
  b.oval([0, .059, -.067], [.286, .284, .248], hair)
  for (const s of sides) {
    b.oval([s * .255, -.039, -.022], [.059, .078, .058], skin)
    b.oval([s * .097, .017, .22], [.054, .037, .018], 0xfff5e9)
    b.oval([s * .096, .018, .237], [.03, .034, .011], 0x35221d)
    b.oval([s * .096 - .011, .029, .248], [.007, .009, .004], 0xfffbed)
    b.oval([s * .102, .083, .22], [.067, beard ? .019 : .012, .018], hair, 'matte', [0, 0, -s * .137])
    b.oval([s * .155, -.062, .183], [.067, .047, .018], beard ? skin : 0xda816e, 'matte', [0, .6 * s, 0])
    for (let j = 0; j < 4; j++) {
      b.oval([s * (.177 + .027 * j), .16 - j * .045, .101 - j * .05], [.076, .114, .104],
        hair, 'matte', [0, 0, s * .31])
    }
    b.oval([s * .101, .213, .142], [.135, .082, .083], hair, 'matte', [0, 0, s * -.27])
    b.pole([0, -.137, .207], [.068 * s, -.115, .211], .009, 0x772f22, 'matte', .005)
    if (beard) {
      b.oval([s * .072, -.099, .24], [.104, .043, .056], hair, 'matte', [0, 0, -.21 * s])
      for (let j = 0; j < 5; j++) {
        const a = .313 * j
        b.oval([.215 * s * sin(a), -.216 + .029 * j, .184 * cos(a)],
          [.073, .169 - .014 * j, .071], hair, 'matte', [0, 0, -.218 * s])
      }
    }
    if (id === 'apothecary') {
      for (let j = 0; j < 6; j++) {
        b.oval([s * (.244 + .022 * (j % 2)), -.041 - j * .059, .055 + .019 * j],
          [.051 - j * .004, .069, .051], hair)
      }
    }
  }
  b.oval([0, -.044, .247], [beard ? .068 : .05, .052, .059], skin)
  if (id === 'curios') {
    hat(b, 0, .135, -.014, .399, coat)
    for (const s of sides) {
      b.add(new T.TorusGeometry(.064, .007, 6, 18), [s * .101, -.002, .254], [1, 1, 1], brass, 'metal')
      b.pole([s * .162, -.011, .254], [s * .257, -.016, 0], .006, brass, 'metal')
    }
    b.pole([-.042, .004, .26], [.042, .004, .26], .007, brass, 'metal')
  }
  if (id === 'forge') {
    for (const s of sides) {
      b.cylinder([.092 * s, .215, .232], .084, .083, .088, brass, 'metal', 16, [PI / 2, 0, 0])
      b.cylinder([.092 * s, .215, .284], .065, .065, .019, iron, 'metal', 16, [PI / 2, 0, 0])
      b.pole([.165 * s, .209, .222], [.26 * s, .141, -.023], .023, 0x674332)
    }
    b.pole([-.034, .21, .236], [.034, .21, .236], .018, 0x674332)
  }
  if (id === 'outfitter') {
    b.oval([.068, .268, -.013], [.332, .154, .309], color, 'cloth', [0, 0, .185])
    b.oval([.127, .422, -.028], [.049, .037, .044], brass)
  }
  if (id === 'apothecary') {
    b.oval([0, .147, -.144], [.308, .241, .265], cream, 'cloth')
    b.oval([0, .247, -.026], [.342, .063, .362], cream, 'cloth', [.115, 0, 0])
    for (let i = 0; i < 6; i++) b.oval([.216 + .046 * sin(i * TAU / 6), .22 + .046 * cos(i * TAU / 6),
      .238], [.033, .037, .025], 0xeb8199)
    b.oval([.216, .22, .256], [.026, .029, .023], brass)
  }
  const head = b.build(surfaces)
  head.position.set(0, 1.617, .21)
  body.add(head)
  return { body, head }
}

export function booth(id: Shop, surfaces: Materials, random: () => number) {
  const { color, seam } = shops[id]
  const b = new Batch()
  const { body, head } = shopkeeper(b, id, surfaces)
  b.shade(0, 0, 6.62, 4.91)
  b.shade(0, .822, 5.68, 1.44)
  for (let j = 0; j < 15; j++) {
    const x = (j - 7) * .217
    b.box([x, 1.321, -.956], [.21, 2.64, .085], j % 2 ? chestnut : 0xb77a51, 'wood')
    b.box([x, .456, .97], [.21, .913, .158], j % 2 ? chestnut : 0xaa6f47, 'wood')
  }
  b.box([0, .913, .818], [3.528, .159, .65], 0xe2b476, 'wood')
  b.box([0, .223, 1.056], [3.328, .325, .117], walnut, 'wood')
  for (const s of sides) {
    for (const z of [-.917, .962]) {
      b.box([s * 1.652, 1.334, z], [.129, 2.668, .143], chestnut, 'wood')
      b.box([s * 1.652, .163, z], [.168, .326, .178], walnut, 'wood')
      b.box([s * 1.652, .321, z], [.183, .055, .193], brass, 'metal')
    }
    b.box([s * 1.659, .49, 0], [.079, .854, 1.82], 0xab7245, 'wood')
    b.box([s * 1.657, .967, 0], [.182, .122, 1.884], chestnut, 'wood')
    b.box([s * 1.653, 2.611, 0], [.148, .142, 2.42], chestnut, 'wood')
    b.pole([s * 1.661, 2.088, .965], [s * 1.661, 2.611, .374], .065, walnut, 'wood')
    b.box([s * 1.286, 2.357, .966], [.921, .092, .118], chestnut, 'wood', [0, 0, s * -.741])
  }
  b.box([0, .513, 1.133], [2.67, .689, .045], color, 'cloth')
  b.box([0, .496, 1.156], [2.51, .523, .021], seam, 'cloth')
  for (const s of sides) {
    b.box([0, .49 + s * .255, 1.171], [2.487, .024, .017], brass, 'metal')
    b.box([1.236 * s, .494, 1.171], [.023, .51, .017], brass, 'metal')
    for (let j = 0; j < 3; j++) {
      const r = .053 + j * .034
      b.box([(.858 - j * .314) * s, .494, 1.185], [r, r, .026], cream, 'cloth', [0, 0, PI / 4])
    }
  }
  badge(b, id)
  for (const side of sides) {
    b.box([0, .011, 2.198 + side * .544], [2.285, .014, .033], cream, 'cloth')
    b.box([side * 1.128, .011, 2.198], [.034, .014, 1.103], cream, 'cloth')
    for (let i = -11; i <= 11; i++) {
      b.box([i * .1, .012, 2.198 + side * .606], [.044, .015, .084], cream, 'cloth')
    }
  }
  b.box([0, -.004, 2.198], [2.344, .022, 1.18], seam, 'cloth')
  b.box([0, 0, 2.198], [2.124, .023, .951], color, 'cloth')
  planter(b, -2.044, .458, random)
  if (id === 'forge' || id === 'curios') {
    b.cylinder([2.062, .43, .372], .374, .354, .86, chestnut, 'wood')
    b.cylinder([2.062, .886, .372], .354, .352, .042, walnut, 'wood')
    for (const h of [.141, .661, .851]) b.cylinder([2.062, h, .372], .387, .39, .056, iron, 'metal')
    b.shade(2.062, .372, 1.551, 1.56)
  } else planter(b, 2.073, .419, random)
  canopy(b, id)
  stock(b, id)
  const root = b.build(surfaces)
  root.add(body)
  return { root, head }
}
