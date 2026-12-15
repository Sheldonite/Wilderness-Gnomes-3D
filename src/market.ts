import * as T from 'three'
import { Batch, PI, TAU, brass, cream, materials, randomSequence, sides, sin, cos } from './market/craft'
import type { Materials, Point } from './market/craft'
import { booth, shops, type Shop } from './market/booths'
import { square } from './market/square'

type Obstacle = { x: number; z: number; r: number }
type Stall = { id: Shop; x: number; z: number; occluded: boolean }

function bunting(surfaces: Materials, s: number, z: number) {
  const b = new Batch()
  const shapes = new T.Shape()
  shapes.moveTo(-.187, 0)
  shapes.lineTo(0, -.467)
  shapes.lineTo(.187, 0)
  shapes.closePath()
  const triangle = new T.ShapeGeometry(shapes)
  const anchor = z < 0 ? 6.193 : 7.493
  const at = (u: number): Point => [s * T.MathUtils.lerp(anchor, 10.43, u),
    3.208 + .525 * u - .36 * sin(PI * u), z + 2.22 * u]
  for (let j = 0; j < 9; j++) {
    b.pole(at(j / 9), at((j + 1) / 9), .011, 0x73472b)
    const [x, y, v] = at((j + .5) / 9)
    const c = j % 2 ? cream : j % 4 ? brass : z > 0 ? 0x93374d : 0x247772
    b.add(triangle, [x, y, v], [1, 1, 1], c, 'cloth', [.23, -.688 * s, .08 * sin(j)])
    b.oval([x, y + .015, v], [.042, .046, .042], 0xffec95, 'light')
  }
  const group = b.build(surfaces)
  const flags = Array.from({length:9}, (_, i) => new T.Vector3(...at((i + .5) / 9)))
  const ray = new T.Line3(), nearest = new T.Vector3()
  function blocksView(camera: T.Camera, player: T.Vector3) {
    ray.start.copy(player)
    ray.start.y += 1.45
    ray.end.copy(camera.position)
    for (const flag of flags) {
      ray.closestPointToPoint(flag, true, nearest)
      if (nearest.distanceToSquared(flag) < .655) return true
    }
    return false
  }
  return { group, blocksView }
}

function autumn(random: () => number) {
  const leaf = new T.Shape()
  leaf.moveTo(0, 0)
  leaf.bezierCurveTo(.09, -.049, .038, -.095, 0, -.139)
  leaf.bezierCurveTo(-.096, -.053, -.021, -.03, 0, 0)
  const leaves = new T.InstancedMesh(new T.ShapeGeometry(leaf),
    new T.MeshLambertMaterial({ side: T.DoubleSide }), 88)
  const matrix = new T.Matrix4(), euler = new T.Euler(), point = new T.Vector3()
  const particles = Array.from({ length: leaves.count }, (_, i) => {
    leaves.setColorAt(i, new T.Color([0xc69327, 0xb45619, 0xd4af35, 0xdca127][i % 4]))
    return { x: random() * 22 - 11, z: random() * 24 - 12, t: random() * 15, speed: .39 + .52 * random() }
  })
  leaves.frustumCulled = false
  leaves.instanceMatrix.setUsage(T.DynamicDrawUsage)
  function animate(t: number, camera?: T.Camera) {
    particles.forEach((p, i) => {
      const phase = t * p.speed + p.t, y = 8 - phase % 8
      point.set(p.x + sin(phase * 1.7) + .45 * (4 - y), y - .13, p.z + .52 * cos(phase * 2))
      matrix.makeRotationFromEuler(euler.set(.9 * cos(phase * 2), phase * 2.35, .81 * sin(phase)))
      matrix.setPosition(point)
      if (camera) {
        const near = T.MathUtils.smoothstep(point.distanceTo(camera.position), .96, 3.61)
        if (near < 1) matrix.scale(point.setScalar(Math.max(.001, near)))
      }
      leaves.setMatrixAt(i, matrix)
    })
    leaves.instanceMatrix.needsUpdate = true
  }
  return { leaves, animate }
}

// The camera follows a shortened boom near the square's enclosing walls.
function confineCamera(camera: T.Camera, player: T.Vector3) {
  const dx = camera.position.x - player.x, dz = camera.position.z - player.z
  const tx = dx ? ((dx > 0 ? 9.88 : -9.88) - player.x) / dx : 1
  const tz = dz ? ((dz > 0 ? 12.79 : -11.54) - player.z) / dz : 1
  let fraction = Math.min(1, tx, tz)
  // Keep both the near plane and the view of the player clear of columns.
  if (Math.min(player.z, player.z + dz * fraction) < -9.73) {
    const start = dz < 0 ? Math.max(0, (-9.73 - player.z) / dz) : 0
    const end = dz > 0 ? Math.min(fraction, (-9.73 - player.z) / dz) : fraction
    const endX = player.x + dx * end
    if (Math.abs(player.x + dx * start) > 1.91) fraction = start
    else if (Math.abs(endX) > 1.91) fraction = (Math.sign(endX) * 1.91 - player.x) / dx
  }
  fraction = Math.max(.035, fraction)
  const maxY = 4.31 + Math.max(0, player.z + dz * fraction + 9.92)
  if (fraction < 1 || camera.position.y > maxY) {
    camera.position.x = player.x + dx * fraction
    camera.position.z = player.z + dz * fraction
    camera.position.y = Math.min(maxY, T.MathUtils.lerp(3.78, camera.position.y, fraction))
    camera.lookAt(player.x, player.y + 1.02 + .9 * fraction, player.z)
    camera.updateMatrixWorld()
  }
}

export function makeMarket() {
  const surfaces = materials(), random = randomSequence()
  const root = new T.Group()
  root.name = 'Newnan Market Square'
  const wind = autumn(random)
  root.add(square(surfaces), wind.leaves)
  const stalls: Stall[] = [], obstacles: Obstacle[] = []
  for (const s of sides) {
    for (let j = 0; j < 10; j++) obstacles.push({ x: s * (2.44 + j * .74), z: -10.84, r: .942 })
  }
  const vendors = (Object.keys(shops) as Shop[]).map((id, i) => {
    const s = i % 2 ? 1 : -1
    const angle = -s * .48, x = s * (i < 2 ? 4.31 : 5.61), z = i < 2 ? -5.55 : .75
    const c = cos(angle), d = sin(angle)
    const local = (a: number, b: number) => ({ x: x + a * c + b * d, z: z + b * c - a * d })
    const marker = { id, ...local(0, 2.224), occluded: false }
    stalls.push(marker)
    for (const v of [-1.32, -.66, 0, .66, 1.32]) {
      for (const u of [-.565, .045, .62]) obstacles.push({ ...local(v, u), r: .53 })
    }
    for (const side of sides) obstacles.push({ ...local(2.041 * side, .424), r: .401 })
    const { root: stall, head } = booth(id, surfaces, random)
    const flags = bunting(surfaces, s, z + .48)
    stall.position.set(x, 0, z)
    stall.rotation.y = angle
    stall.name = id
    root.add(stall, flags.group)
    // Fade only the obstructing booth. Each finish stays batched, even during
    // a cutaway. Depth-tested stippling avoids transparency sorting artifacts.
    const finishes = new Map<T.Material, T.Material>()
    stall.traverse(node => {
      if (!(node instanceof T.Mesh)) return
      const mat: T.Material = node.material
      if (!finishes.has(mat)) {
        const copy = mat.clone()
        copy.alphaHash = !copy.transparent
        finishes.set(mat, copy)
      }
      node.material = finishes.get(mat)
    })
    let visibility = 1
    function animate(time: number, dt: number, camera?: T.Camera, player?: T.Vector3) {
      const phase = time + i * 2.7
      let look = .188 * sin(1.24 * phase), obstructed = false
      if (player && camera) {
        const u = (player.x - x) * c - (player.z - z) * d
        const v = (player.x - x) * d + (player.z - z) * c
        if (v > .5 && Math.hypot(u, v) < 4.5) look = T.MathUtils.clamp(Math.atan2(u, v), -.91, .91)
        const dx = camera.position.x - player.x, dz = camera.position.z - player.z
        const du = dx * c - dz * d, dv = dx * d + dz * c
        for (let f = .06; f <= 1; f += .045) {
          const h = T.MathUtils.lerp(.41, camera.position.y, f)
          const top = T.MathUtils.lerp(1.96, camera.position.y, f)
          if (h > 3.37) break
          const across = Math.abs(u + du * f), front = v + dv * f
          const lantern = across > 1.58 && across < 2.23 && Math.abs(front - 1.35) < .364 && h < 2.43
          if (lantern || (across < (top > 2.21 ? 2.19 : 1.913) && Math.abs(front) < (top > 2.21 ? 1.477 : 1.164))) {
            obstructed = true
            break
          }
        }
      }
      flags.group.visible = !obstructed && !(camera && player && flags.blocksView(camera, player))
      const next = T.MathUtils.clamp(visibility + (obstructed ? -1 : 1) * dt * 8, 0, 1)
      marker.occluded = obstructed
      if (visibility !== next) {
        visibility = next
        stall.visible = next > 0
        finishes.forEach((copy, original) => { copy.opacity = next * original.opacity })
      }
      head.rotation.y = T.MathUtils.damp(head.rotation.y, look, 5, dt)
      head.rotation.z = .052 * sin(phase * 1.086)
      head.rotation.x = .055 * sin(phase * 1.9) + .17 * Math.max(0, sin(phase * .87)) ** 6
      head.position.y = 1.617 + .011 * sin(phase * 1.9)
    }
    return animate
  })
  let previous = -1
  function update(time: number, camera?: T.Camera, player?: T.Vector3) {
    const dt = T.MathUtils.clamp(time - previous, 0, .25)
    previous = time
    if (camera && player) confineCamera(camera, player)
    for (const animate of vendors) animate(time, dt, camera, player)
    wind.animate(time, camera)
  }
  return { root, stalls, obstacles, update }
}
