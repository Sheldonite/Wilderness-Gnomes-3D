import * as T from 'three'

export type HeroId = 'wizard' | 'hailey' | 'sheldon' | 'ron' | 'jared'
export type Point = [x: number, y: number, z: number]
export type Ring = [height: number, width: number, depth: number, z?: number, x?: number, shade?: number]
export type Sculpt = (p: T.Vector3, color: T.Color, angle: number, row: number) => void
export const { sin, cos, PI, abs, pow } = Math
export const tau = 2 * PI
export const gold = 0xeeb454
export const bronze = 0x8e4e27
export const ivory = 0xffeed1
export const festival = [0xdc293c, 0xfda832, 0x1dabc0, 0x4d63be, 0xf05095, 0x279c79]
export const skin = { wizard: 0xe6a56d, sheldon: 0xe6a271, ron: 0xf5b17f, hailey: 0xffbf91, jared: 0xf1af8a }
export const hair = { wizard: 0x95401a, sheldon: 0x56301f, ron: 0x261c1a, hailey: 0x6c341b, jared: 0xb4864b }

// A fine, interlaced cloth grain, mipmapped away at gameplay distance.
function weave() {
  const size = 128, data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const x = i % size, y = Math.floor(i / size)
    const thread = sin(x * PI / 2) * cos(y * PI / 2) + .5 * sin((x + y) * PI / 4)
    const tone = 232 + 10 * thread + 7 * sin(i * 74.468)
    data.set([tone, tone, tone, 255], i * 4)
  }
  const texture = new T.DataTexture(data, size, size)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}

const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: .76, map: weave(), side: T.DoubleSide })
const gloss = new T.MeshStandardMaterial({ vertexColors: true, roughness: .22 })
const light = new T.MeshBasicMaterial({ vertexColors: true })

// Geometry is written straight into one batch per moving joint. A cylinder,
// a lock of hair and a stitch share the same indexed surface generator.
export class Part extends T.Group {
  private verts: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private uvs: number[] = []

  constructor(parent: T.Object3D, x = 0, y = 0, z = 0, private finishType: 'cloth' | 'gloss' | 'light' = 'cloth') {
    super()
    this.position.set(x, y, z)
    parent.add(this)
  }

  finish() {
    for (const child of this.children) if (child instanceof Part) child.finish()
    if (!this.verts.length) return
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.verts, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(this.uvs, 2))
    geometry.setIndex(this.indices)
    geometry.computeVertexNormals()
    const material = this.finishType === 'cloth' ? cloth : this.finishType === 'light' ? light : gloss
    const mesh = new T.Mesh(geometry, material)
    mesh.receiveShadow = mesh.castShadow = material === cloth
    this.add(mesh)
    this.verts = []
    this.colors = []
    this.indices = []
    this.uvs = []
  }

  surface(color: number, cols: number, rows: number, sculpt: Sculpt, open = false) {
    const base = this.verts.length / 3
    const width = cols + (open ? 1 : 0)
    const p = new T.Vector3(), c = new T.Color(), tint = new T.Color(color)
    for (let r = 0; r <= rows; r++) {
      for (let i = 0; i < width; i++) {
        sculpt(p.set(0, 0, 0), c.copy(tint), i / cols * tau, r)
        this.verts.push(p.x, p.y, p.z)
        this.colors.push(c.r, c.g, c.b)
        this.uvs.push(6 * (p.x - p.z * .77), 6 * (p.y + p.z * .35))
        if (r < rows) {
          const a = base + r * width + i, b = i + 1 === width ? a - i : a + 1
          if (!open || i < cols) this.indices.push(a, b, a + width, b, b + width, a + width)
        }
      }
    }
  }

  // Loft between elliptical cross sections. The optional sculpt callback
  // adds creases, changes the cut of the garment or paints occlusion.
  loft(color: number, rings: Ring[], steps = 20, sculpt?: Sculpt, power = 1, gap = 0) {
    const shape = (x: number) => Math.sign(x) * pow(abs(x), power)
    this.surface(color, steps, rings.length - 1, (p, c, a, r) => {
      const [y, w, d, z = 0, x = 0, shade = 1] = rings[r]
      const angle = gap + a * (1 - gap / PI)
      p.set(x + w * shape(sin(angle)), y, z + d * shape(cos(angle)))
      c.multiplyScalar(shade)
      sculpt?.(p, c, angle, r)
    }, !!gap)
  }

  ball(color: number, x: number, y: number, z: number, w: number, h = w, d = w, tilt = 0, steps = 12) {
    const rows = Math.max(5, Math.floor(steps * .65))
    this.surface(color, steps, rows, (p, c, a, r) => {
      const t = (r / rows - .5) * PI
      const u = w * cos(t) * sin(a), v = h * sin(t)
      p.set(x + u * cos(tilt) - v * sin(tilt), y + u * sin(tilt) + v * cos(tilt), z + d * cos(t) * cos(a))
      c.multiplyScalar(.92 + sin(t) * .13)
    })
  }

  // Parallel transport keeps tapered curves smooth through a change of bend.
  path(color: number, nodes: Point[], radius: number | number[], sides = 6, steps = (nodes.length - 1) * 3, flat = 1) {
    const curve = new T.CatmullRomCurve3(nodes.map(p => new T.Vector3(...p)), false, 'catmullrom', .5)
    const centers = curve.getPoints(steps)
    const normals: T.Vector3[] = [], binormals: T.Vector3[] = []
    const tangent = new T.Vector3(), axis = new T.Vector3(0, 0, 1)
    for (let r = 0; r <= steps; r++) {
      tangent.subVectors(centers[Math.min(r + 1, steps)], centers[Math.max(r - 1, 0)]).normalize()
      if (!r && abs(tangent.z) > .93) axis.set(1, 0, 0)
      const n = axis.clone().cross(tangent).normalize()
      normals.push(n)
      binormals.push(axis.crossVectors(tangent, n).normalize().clone())
    }
    const widths = typeof radius === 'number' ? [radius, radius] : radius
    this.surface(color, sides, steps, (p, c, a, r) => {
      const t = r / steps * (widths.length - 1)
      const i = Math.floor(t), v = t - i
      const w = widths[i] * (1 - v) + (widths[i + 1] ?? widths[i]) * v
      p.copy(centers[r]).addScaledVector(normals[r], cos(a) * w).addScaledVector(binormals[r], sin(a) * w * flat)
      c.multiplyScalar(.92 + .11 * cos(a * 3 + t * .3))
    })
  }

  // Rounded cord, welt or necklace. Normal lies in the horizontal plane.
  band(color: number, y: number, w: number, d: number, radius: number, z = 0, x = 0, tilt = 0, steps = 24) {
    this.surface(color, steps, 6, (p, _c, a, r) => {
      const t = r * tau / 6, edge = radius * cos(t)
      p.set(x + (w + edge) * sin(a), y + radius * sin(t) + tilt * sin(a), z + (d + edge) * cos(a))
    })
  }
}
