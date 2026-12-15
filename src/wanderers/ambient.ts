import * as T from 'three'

// Bake near-field crevice shading into the rig at rest. The two occupancy
// grids estimate how much of the hemisphere over each vertex sees cloth,
// hair or skin nearby. The result follows the joint with no per-frame work.
export function shadeCreases(root: T.Group) {
  root.updateMatrixWorld()
  const detail = new Uint8Array(128*128*128)
  const broad = new Uint8Array(64*64*64)
  const p = new T.Vector3(), n = new T.Vector3()
  const matrices = new T.Matrix3()
  const layers: { positions:Float32Array, normals:Float32Array, colors:T.BufferAttribute, index:T.BufferAttribute }[] = []
  root.traverse(object => {
    if (!(object instanceof T.Mesh && object.castShadow)) return
    const mesh:T.BufferGeometry = object.geometry
    const {position,normal,color} = mesh.attributes
    const positions = new Float32Array(position.count*3)
    const normals = new Float32Array(position.count*3)
    matrices.getNormalMatrix(object.matrixWorld)
    for(let i=0;i<position.count;i++) {
      p.fromBufferAttribute(position,i).applyMatrix4(object.matrixWorld).multiplyScalar(55)
      p.set(p.x+64,p.y+5,p.z+64)
      p.toArray(positions,3*i)
      n.fromBufferAttribute(normal,i).applyMatrix3(matrices).normalize().toArray(normals,3*i)
      detail[(p.x|0)+((p.y|0)<<7)+((p.z|0)<<14)] = 1
      broad[(p.x>>1)+((p.y>>1)<<6)+((p.z>>1)<<12)] = 1
    }
    layers.push({positions,normals,colors:color as T.BufferAttribute,index:mesh.index!})
  })
  function density(grid:Uint8Array,size:number,x:number,y:number,z:number) {
    const start = (x|0) + size*((y|0)+size*(z|0)) - size*size-size
    let count = 0
    for(let i=0;i<3;i++) for(let j=0;j<3;j++) {
      const a = start+i*size*size+j*size
      count += grid[a-1]+grid[a]+grid[a+1]
    }
    return count
  }
  for(const {positions:v,normals:q,colors,index} of layers) {
    const dark = new Float32Array(colors.count)
    const smooth = new Float32Array(colors.count)
    const count = new Uint8Array(colors.count)
    for(let i=0;i<v.length;i+=3) {
      const x=v[i],y=v[i+1],z=v[i+2],dx=q[i],dy=q[i+1],dz=q[i+2]
      const small=density(detail,128,x+dx*2,y+dy*2,z+dz*2)
      const large=density(broad,64,x*.5+dx*2,y*.5+dy*2,z*.5+dz*2)
      dark[i/3]=Math.min(.61,small*.045+large*.037)
    }
    // Averaging across incident triangles removes speckle on skin without
    // bleeding across garment edges.
    for(let i=0;i<index.count;i+=3) {
      const a=index.array[i], b=index.array[i+1], c=index.array[i+2]
      const mean=(dark[a]+dark[b]+dark[c])/3
      smooth[a]+=mean; smooth[b]+=mean; smooth[c]+=mean
      count[a]++; count[b]++; count[c]++
    }
    for(let i=0;i<colors.count;i++) {
      const occlusion=smooth[i]/count[i]
      colors.array[i*3] *= 1-occlusion*.92
      colors.array[i*3+1] *= 1-occlusion
      colors.array[i*3+2] *= 1-occlusion
    }
  }
}
