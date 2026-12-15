import {
  BufferGeometry, Color, DataTexture, Float32BufferAttribute, Group, LinearFilter,
  LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, RepeatWrapping, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

type Point = [number, number, number]
type Ring = [number, number, number, number]
type Paint = number | ((x: number, y: number, z: number) => number)
type Pose = (joint: Mesh, time: number, speed: number, attack: number) => void
const { sin, cos, PI } = Math
const surface = new MeshStandardMaterial({ vertexColors: true, roughness: 0.79 })
const bronze = new MeshStandardMaterial({ vertexColors: true, metalness: .42, roughness: .47 })
const color = new Color()

// One mipmapped coat for all the mammals. Slanted, tapered fibers break up
// the long color gradients on the flank without needing a mesh per hair.
function brushedCoat() {
  const size = 256, pixels = new Uint8ClampedArray(size * size * 4)
  let seed = 4477
  const noise = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  pixels.fill(186)
  for (let i = 0; i < 24000; i++) {
    const x = noise()*size, y = noise()*size, len = 2+Math.floor(noise()*11)
    const tint = (noise()-.495)*121, dir = .33*sin(y*PI/32) + .23*cos(x*PI/64) + noise()*.36-.18
    for (let j=0; j<len; j++) {
      const u = (Math.floor(x + j*dir) + size) % size, v = Math.floor(y+j) % size
      const idx = 4*(v*size+u)
      pixels[idx] += tint*(1-j/len)
    }
  }
  for (let i=0; i<pixels.length; i+=4) {
    pixels[i+1] = pixels[i+2] = pixels[i]
    pixels[i+3] = 255
  }
  const map = new DataTexture(new Uint8Array(pixels.buffer), size, size)
  map.wrapS = map.wrapT = RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.needsUpdate = true
  return new MeshStandardMaterial({ vertexColors:true, map, roughness:.82, color:new Color(1.34,1.34,1.34) })
}
const coat = brushedCoat()

// All sculpting coordinates are in the model's rest pose. Subtract a joint's
// pivot once when baking so a running rig only needs local rotations.
class Part {
  private xyz: number[] = []
  private rgb: number[] = []
  private ids: number[] = []

  constructor(
    readonly origin: Vector3,
    readonly parent: number,
    readonly pose?: Pose,
    readonly metal = false,
  ) {}

  private vertex(x: number, y: number, z: number, paint: Paint, shade = 1) {
    this.xyz.push(x - this.origin.x, y - this.origin.y, z - this.origin.z)
    color.setHex(typeof paint === 'function' ? paint(x, y, z) : paint)
    this.rgb.push(color.r * shade, color.g * shade, color.b * shade)
  }

  private stitch(start: number, n: number) {
    for (let i = 0; i < n; i++) {
      const a = start + i, b = start + (i + 1) % n
      this.ids.push(a, b, a + n, b, b + n, a + n)
    }
  }

  // Apply a one-time rest-pose turn to a group of details such as an eye,
  // including its iris and catchlight. The baked geometry still draws once.
  yaw(x: number, z: number, angle: number, add: () => void) {
    const first = this.xyz.length, c = cos(angle), s = sin(angle)
    const ox = x-this.origin.x, oz = z-this.origin.z
    add()
    for(let i=first;i<this.xyz.length;i+=3) {
      const u=this.xyz[i]-ox, w=this.xyz[i+2]-oz
      this.xyz[i] = ox+c*u+s*w
      this.xyz[i+2] = oz-s*u+c*w
    }
  }

  ell(c: Paint, x: number, y: number, z: number, rx: number, ry = rx, rz = rx, pitch = 0, tilt = 0, n = 10, light = 1) {
    const cp = cos(pitch), sp = sin(pitch), ct = cos(tilt), st = sin(tilt)
    const rows = Math.ceil(n * .62)
    for (let j = 0; j <= rows; j++) {
      const lat = (j / rows - .5) * PI
      const start = this.xyz.length / 3
      const pole = j === 0 || j === rows
      for (let i = 0; i < (pole ? 1 : n); i++) {
        const a = 2 * PI * i / n, u = rx * cos(a) * cos(lat), v = ry * sin(lat), w = -rz * sin(a) * cos(lat)
        const h = v * cp - w * sp
        this.vertex(x + u * ct - h * st, y + u * st + h * ct, z + v * sp + w * cp,
          c, light * (.91 + sin(lat) * .15))
      }
      if (j === 1) {
        for (let i=0;i<n;i++) this.ids.push(start+(i+1)%n, start+i, start-1)
      } else if (j === rows) {
        for (let i=0;i<n;i++) this.ids.push(start-n+i, start-n+(i+1)%n, start)
      } else if (j) this.stitch(start - n, n)
    }
  }

  // Parallel-transport a flattened cross section through a curve. Works for
  // reverse bends in the Chief's plume-like tail and Siltbeak's neck.
  sweep(c: Paint, points: Ring[], n = 8, thickness = 1, light = 1, axis: Point = [1, 0, 0]) {
    const path = points.map(p => new Vector3(p[0], p[1], p[2]))
    const u = new Vector3(...axis), v = new Vector3(), d = new Vector3()
    for (let j = 0; j < points.length; j++) {
      const p = path[j], radius = Math.max(.00001, points[j][3])
      d.subVectors(path[Math.min(j + 1, path.length - 1)], path[Math.max(j - 1, 0)]).normalize()
      if (Math.abs(u.dot(d)) > .995) u.set(0, 1, 0)
      if (Math.abs(u.dot(d)) > .995) u.set(0, 0, 1)
      u.addScaledVector(d, -u.dot(d)).normalize()
      v.crossVectors(d, u)
      const start = this.xyz.length / 3
      for (let i = 0; i < n; i++) {
        const a = i * PI * 2 / n, du = radius * cos(a), dv = radius * sin(a) * thickness
        this.vertex(p.x + u.x * du + v.x * dv, p.y + u.y * du + v.y * dv, p.z + u.z * du + v.z * dv, c, light)
      }
      if (j) this.stitch(start - n, n)
      if (j === 0 || j === points.length - 1) {
        for (let i = 1; i < n - 1; i++) this.ids.push(start, start + i + (j ? 0 : 1), start + i + (j ? 1 : 0))
      }
    }
  }

  box(c: number, center: Point, size: Point, radius = .025, light = 1) {
    const geo = new RoundedBoxGeometry(...size, 1, radius)
    const p = geo.getAttribute('position')
    for (let v = 0; v < p.count; v++) {
      this.ids.push(this.xyz.length / 3)
      this.vertex(center[0] + p.getX(v), center[1] + p.getY(v), center[2] + p.getZ(v), c, light)
    }
    geo.dispose()
  }

  bake(furred: boolean) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.xyz, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(this.rgb, 3))
    if (furred) {
      const uv: number[] = []
      for (let i=0; i<this.xyz.length; i+=3) {
        const x=this.xyz[i]+this.origin.x, y=this.xyz[i+1]+this.origin.y, z=this.xyz[i+2]+this.origin.z
        uv.push((x + y*.67 + z*.17)*1.27,(y*.84 - z + x*.28)*1.27)
      }
      geometry.setAttribute('uv', new Float32BufferAttribute(uv,2))
    }
    geometry.setIndex(this.ids)
    geometry.computeVertexNormals()
    return geometry
  }
}

export class Rig {
  private parts: Part[] = []
  constructor(private scale = 1, private furred = false) {}

  joint(pivot: Point, parent?: Part, pose?: Pose, metal = false) {
    const part = new Part(new Vector3(...pivot), parent ? this.parts.indexOf(parent) : -1, pose, metal)
    this.parts.push(part)
    return part
  }

  // Construct one shared indexed mesh per moving part, once per species.
  // Instances own transforms only. No GPU allocations during a gait cycle.
  bake() {
    const scale = this.scale
    const bindings = this.parts.map(p => ({
      geometry: p.bake(this.furred), parent: p.parent,
      material: p.metal ? bronze : this.furred ? coat : surface, pose: p.pose,
      offset: p.parent < 0 ? p.origin : p.origin.clone().sub(this.parts[p.parent].origin),
    }))
    this.parts = []
    return () => {
      const root = new Group()
      root.scale.setScalar(scale)
      const bones: Mesh[] = []
      for (const b of bindings) {
        const bone = new Mesh(b.geometry, b.material)
        bone.position.copy(b.offset)
        bone.castShadow = bone.receiveShadow = true
        ;(b.parent < 0 ? root : bones[b.parent]).add(bone)
        bones.push(bone)
      }
      function animate(time: number, speed: number, attack: number) {
        for (let i = 0; i < bindings.length; i++) bindings[i].pose?.(bones[i], time, speed, attack)
      }
      return { root, animate }
    }
  }
}

export type Bone = Part
export const sides = [-1, 1]
export const ivory = 0xffefce, black = 0x19121b, gold = 0xffba44

export function eye(part: Part, x: number, y: number, z: number, r: number, iris = 0x9c4a1c, cat = false, tilt = .38) {
  const s = Math.sign(x), n = cat ? 16 : 10
  part.yaw(x,z,s*tilt,()=>{
    part.ell(black, x, y, z, r*1.17, r*1.04, r*.71, 0, 0, n)
    part.ell(iris, x, y, z + .27*r, r, r*.93, r*.61, 0, 0, n, cat ? 1.6 : 1.26)
    part.ell(0x100e17, x-s*r*.07, y + r*.054, z + r*.61, (cat ? .48 : .73)*r, r*.76, .36*r, 0, 0, n)
    part.ell(0xfff8f0, x-r*.28, y+r*.4, z+r*.88, r*.19, r*.2, r*.12, 0, 0, 7, 3)
  })
}

export function crown(body: Part, y: number, z: number, r: number) {
  body.sweep(0xd58821, [[0,y,z,r], [0,y+r*.4,z,r*1.06]], 18)
  for (const v of [0, .33]) body.sweep(gold, [[0,y+v*r,z,r*1.09],[0,y+(v+.1)*r,z,r*1.09]], 18)
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7, x = sin(a)*r, w = cos(a)*r
    body.sweep(gold, [[x*.91,y+r*.39,z+w*.91,r*.34],[x*1.1,y+r*1.05,z+w*1.1,r*.03]], 6)
    body.ell(0xffdb63, x*1.1, y+r*1.05, z+w*1.1, r*.12)
    body.ell(i%2 ? 0x218da1 : 0xc32130, x*1.06, y+r*.22, z+w*1.06, r*.128)
  }
}
