import * as T from 'three'

export type Point = [x: number, y: number, z: number]
export const { sin, cos, PI } = Math
export const TAU = PI * 2
export const sides = [-1, 1]
export const brass = 0xe0ac54, cream = 0xffe7b2, iron = 0x374048

export function randomSequence() {
  let n = 1867
  return () => ((n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296)
}

export function paint(size: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function materials() {
  const loader = new T.TextureLoader()
  function masonry(name: string, gain: number, warmth: number, bump = .75) {
    const texture = (channel: string) => {
      const tex = loader.load(`./market/${name}_${channel}_1k.jpg`)
      tex.wrapS = tex.wrapT = T.RepeatWrapping
      tex.anisotropy = 8
      if (channel === 'diff') tex.colorSpace = T.SRGBColorSpace
      return tex
    }
    return new T.MeshStandardMaterial({
      vertexColors: true, color: new T.Color(warmth).multiplyScalar(gain),
      map: texture('diff'), normalMap: texture('nor_gl'),
      normalScale: new T.Vector2(bump, bump), roughness: .85,
    })
  }
  function softDisk(center: string, mid: string) {
    return paint(64, ctx => {
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
      grad.addColorStop(0, center)
      grad.addColorStop(.42, mid)
      grad.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 64, 64)
    })
  }
  const random = randomSequence()
  const branches = paint(256, ctx => {
    // Natural gaps at the edge of a branch cluster break up the tree silhouette.
    for (let branch = 0; branch < 48; branch++) {
      const angle = random() * TAU, r = Math.sqrt(random()) * 95
      const x = 128 + cos(angle) * r, y = 128 + sin(angle) * r
      for (let leaf = 0; leaf < 19; leaf++) {
        const a = random() * TAU, d = random() * 25
        const l = Math.floor(135 + random() * 90 + (128 - y) * .3)
        ctx.fillStyle = `rgb(${l},${l},${l})`
        ctx.beginPath()
        ctx.ellipse(x + d * cos(a), y + d * sin(a), 5 + random() * 4, 3 + random() * 2, a, 0, TAU)
        ctx.fill()
      }
    }
  })
  const cloth = paint(128, ctx => {
    const im = ctx.createImageData(128, 128)
    for (let i = 0; i < im.data.length; i += 4) {
      const l = 255 - (i & 4 ? 8 : 0) - (i & 512 ? 8 : 0) - 25 * random()
      im.data.set([l, l, l, 255], i)
    }
    ctx.putImageData(im, 0, 0)
  })
  cloth.wrapS = cloth.wrapT = T.RepeatWrapping
  cloth.repeat.set(3, 2)
  const weathering = paint(256, ctx => {
    // Layer a coarse patina with fine pitting on the courthouse stonework.
    ctx.fillStyle = '#faf9f7'
    ctx.fillRect(0, 0, 256, 256)
    for (const size of [16, 8, 4, 2, 1]) {
      const n = 256 / size
      const layer = document.createElement('canvas')
      layer.width = layer.height = n
      const c = layer.getContext('2d')!
      const pixels = c.createImageData(n, n)
      for (let i = 0; i < pixels.data.length; i += 4) {
        const l = 255 - (size < 2 ? 110 : 67) * random()
        pixels.data.set([l, l, l, 255], i)
      }
      c.putImageData(pixels, 0, 0)
      ctx.globalAlpha = size === 1 ? .29 : .34
      ctx.drawImage(layer, 0, 0, 256, 256)
    }
  })
  weathering.wrapS = weathering.wrapT = T.RepeatWrapping
  const windows = paint(192, ctx => {
    const reflection = ctx.createLinearGradient(8, 0, 36, 192)
    reflection.addColorStop(0, '#131e21')
    reflection.addColorStop(.31, '#485859')
    reflection.addColorStop(.65, '#253938')
    reflection.addColorStop(1, '#1d171a')
    ctx.fillStyle = reflection
    ctx.fillRect(0, 0, 192, 192)
    for (let i = 0; i < 46; i++) {
      ctx.fillStyle = 'rgba(213,235,255,.03)'
      ctx.fillRect(random() * 192, 0, 1 + 6 * random(), 192)
    }
    ctx.globalAlpha = .14
    ctx.drawImage(branches.image, -95, 71, 192, 166)
    ctx.drawImage(branches.image, 32, 115, 196, 154)
  })
  return {
    brick: masonry('red_bricks_04', 1.7, 0xffe8cd),
    wood: masonry('rough_wood', 3, 0xffeddb, .52),
    path: masonry('patterned_cobblestone', 2.45, 0xffdfa8),
    pavement: masonry('worn_brick_floor', 1.75, 0xffeddf),
    matte: new T.MeshStandardMaterial({ vertexColors: true, roughness: .82 }),
    stone: new T.MeshStandardMaterial({ vertexColors: true, map: weathering,
      roughness: .81, bumpMap: weathering, bumpScale: .028 }),
    windows: new T.MeshStandardMaterial({ vertexColors: true, map: windows, roughness: .23, metalness: .14 }),
    cloth: new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: T.DoubleSide, map: cloth }),
    metal: new T.MeshStandardMaterial({ vertexColors: true, roughness: .37, metalness: .39 }),
    light: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    leaves: new T.MeshLambertMaterial({ vertexColors: true, map: branches, side: T.DoubleSide, alphaTest: .47 }),
    shadow: new T.MeshBasicMaterial({
      vertexColors: true, map: softDisk('#ffffffed', '#ffffff97'),
      transparent: true, depthWrite: false, opacity: .7,
    }),
    glow: new T.MeshBasicMaterial({
      vertexColors: true, map: softDisk('#fffbcfdf', '#ff963232'), transparent: true,
      blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false,
    }),
  }
}
export type Materials = ReturnType<typeof materials>
export type Surface = keyof Materials

const cube = new T.BoxGeometry()
const square = new T.PlaneGeometry()
const sphere = new T.SphereGeometry(1, 12, 8)
const bud = new T.SphereGeometry(1, 6, 4)
const up = new T.Vector3(0, 1, 0)
const direction = new T.Vector3(), rotation = new T.Quaternion()
const matrix = new T.Matrix4(), normalMatrix = new T.Matrix3()
const point = new T.Vector3(), scale = new T.Vector3(), color = new T.Color()
const euler = new T.Euler()
const identity: Point = [0, 0, 0]
type Buffer = { pos: number[]; normals: number[]; uv: number[]; rgb: number[]; indices: number[] }

/** Accumulate static parts directly into one indexed buffer per finish. */
export class Batch {
  private readonly buffers = new Map<Surface, Buffer>()

  add(shape: T.BufferGeometry, p: Point, size: Point, tint: number,
      kind: Surface = 'matte', angles: Point | T.Quaternion = identity, tile = 0) {
    let data = this.buffers.get(kind)
    if (!data) {
      data = { pos: [], normals: [], uv: [], rgb: [], indices: [] }
      this.buffers.set(kind, data)
    }
    const { pos, normals, uv, rgb, indices } = data
    const { position: coords, normal, uv: tex } = shape.attributes
    matrix.compose(point.set(...p), angles instanceof T.Quaternion ? angles
      : rotation.setFromEuler(euler.set(...angles)), scale.set(...size))
    normalMatrix.getNormalMatrix(matrix)
    color.setHex(tint)
    const first = pos.length / 3
    for (let i = 0; i < coords.count; i++) {
      point.fromBufferAttribute(coords, i).applyMatrix4(matrix)
      pos.push(point.x, point.y, point.z)
      point.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix)
      normals.push(point.x, point.y, point.z)
      const occlusion = kind === 'wood' || kind === 'brick'
        ? .58 + .42 * T.MathUtils.smoothstep(pos[pos.length - 2], 0, .95) : 1
      rgb.push(color.r * occlusion, color.g * occlusion, color.b * occlusion)
      if (tile) {
        // Project each face locally to keep stone and grain scale consistent.
        const w = Math.abs(normal.getX(i)) > .5 ? size[2] : size[0]
        const h = Math.abs(normal.getY(i)) > .5 ? size[2] : size[1]
        const u = (tex.getX(i) - .5) * w, v = (tex.getY(i) - .5) * h
        if (kind === 'wood' && w > h) uv.push((v + p[1]) / tile, (u + p[0]) / tile)
        else uv.push((u + p[0]) / tile, (v + p[1]) / tile)
      } else uv.push(tex.getX(i), tex.getY(i))
    }
    const index = shape.index
    if (index) for (let i = 0; i < index.count; i++) indices.push(first + index.getX(i))
    else for (let i = 0; i < coords.count; i++) indices.push(first + i)
  }

  box(p: Point, size: Point, tint: number, kind: Surface = 'matte', angles?: Point) {
    const tile = kind === 'wood' ? 1.25 : kind === 'brick' ? 4.3 : kind === 'stone' ? 1.32 :
      kind === 'path' ? 5 : kind === 'pavement' ? 5.3 : 0
    this.add(cube, p, size, tint, kind, angles, tile)
  }

  plane(p: Point, width: number, height: number, tint: number, kind: Surface, angles?: Point) {
    this.add(square, p, [width, height, 1], tint, kind, angles)
  }

  shade(x: number, z: number, width: number, depth: number, y = .009) {
    this.plane([x, y, z], width, depth, 0x342119, 'shadow', [-PI / 2, 0, 0])
  }

  oval(p: Point, size: Point, tint: number, kind: Surface = 'matte', angles?: Point) {
    this.add(size[0] < .08 ? bud : sphere, p, size, tint, kind, angles)
  }

  cylinder(p: Point, top: number, bottom: number, h: number, tint: number,
      kind: Surface = 'matte', segments = 12, angles?: Point) {
    const shape = new T.CylinderGeometry(top, bottom, h, segments)
    this.add(shape, p, [1, 1, 1], tint, kind, angles)
  }

  pole(a: Point, b: Point, r: number, tint: number, kind: Surface = 'matte', end = r) {
    direction.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const shape = new T.CylinderGeometry(end, r, direction.length(), 7)
    rotation.setFromUnitVectors(up, direction.normalize())
    this.add(shape, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      [1, 1, 1], tint, kind, rotation)
  }

  build(surfaces: Materials) {
    const group = new T.Group()
    for (const [name, { pos, normals, uv, rgb, indices }] of this.buffers) {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
      geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
      geometry.setIndex(indices)
      const mesh = new T.Mesh(geometry, surfaces[name])
      mesh.name = name
      const lit = !surfaces[name].transparent && name !== 'light'
      mesh.castShadow = lit && name !== 'path' && name !== 'pavement'
      mesh.receiveShadow = lit
      group.add(mesh)
    }
    this.buffers.clear()
    return group
  }
}

export function lantern(b: Batch, x: number, y: number, z: number, s: number) {
  b.cylinder([x, y, z], s * .82, .64 * s, 1.44 * s, 0xffea9a, 'light', 6)
  b.cylinder([x, y + .93 * s, z], .22 * s, s, s * .5, iron, 'metal', 6)
  b.cylinder([x, y - .81 * s, z], .77 * s, .56 * s, s * .23, brass, 'metal', 6)
  b.oval([x, y + 1.24 * s, z], [.23 * s, .26 * s, .23 * s], brass, 'metal')
  for (let i = 0; i < 6; i++) {
    const u = sin(i * PI / 3) * s, v = cos(i * PI / 3) * s
    b.pole([x + .65 * u, y - .72 * s, z + .65 * v],
      [x + .83 * u, y + .72 * s, z + .83 * v], .056 * s, iron, 'metal')
  }
  b.plane([x, y, z + .93 * s], 7 * s, 7 * s, 0xffc25d, 'glow', [-.4, 0, 0])
}
