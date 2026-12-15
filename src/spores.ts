import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {paint} from './market/craft'
import {randomAt,surface} from './world'

const {sin,cos,PI}=Math, smooth=T.MathUtils.smoothstep

// One continuous silhouette from the foot through the gills to the crown.
function toadstool(){
  const profile=[
    [.09,-.07,0x694879],[.112,.06,0xbf8fa9],[.094,.16,0xffeaba],
    [.062,.31,0xffedcc],[.081,.39,0xde99bc],[.18,.38,0xffbdce],
    [.29,.398,0xffdeb0],[.316,.416,0xffadbd],[.319,.439,0x541288],
    [.294,.503,0x6a0cb1],[.243,.564,0x9511db],[.166,.611,0xc632ee],
    [.085,.637,0xf367ef],[0,.645,0xff92f1]
  ]
  const body=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),20)
  const colors:number[]=[]
  for(let i=0;i<body.attributes.position.count;i++){
    const c=new T.Color(profile[i%profile.length][2])
    colors.push(c.r,c.g,c.b)
  }
  body.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const parts=[body.toNonIndexed()]
  // Raised flecks follow the curve of the cap. Keep the larger ones legible
  // even when the entire mushroom is only a few pixels across.
  for(let i=0;i<15;i++){
    const a=i*2.4,r=.296*Math.sqrt((i+.36)/15),h=Math.sqrt(1-(r/.32)**2)
    const fleck=new T.IcosahedronGeometry(.035+.013*cos(i*1.7))
    fleck.scale(1,.46,1).rotateZ(-Math.atan2(.22*r,.32**2*h))
      .translate(r,.425+.22*h,0).rotateY(a)
    const tint=new T.Color(i%3?0xfff7ce:0x99ffdc).multiplyScalar(1.65)
    const rgb=new T.BufferAttribute(new Float32Array(fleck.attributes.position.count*3),3)
    for(let j=0;j<rgb.count;j++)rgb.setXYZ(j,tint.r,tint.g,tint.b)
    fleck.setAttribute('color',rgb)
    parts.push(fleck)
  }
  return mergeGeometries(parts)
}
const mushroom=toadstool(),skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.48,emissive:0x250641})

// Overlapping wisps and scattered pollen mark the reach without a solid rim.
const haze=paint(256,ctx=>{
  const rand=randomAt(0,0,8)
  function puff(x:number,y:number,r:number,color:string){
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,'transparent')
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
  }
  puff(128,128,128,'#6206d5cf')
  for(let i=0;i<64;i++){
    const a=i*2.4,d=48+rand()*58
    puff(128+d*cos(a),128+d*sin(a),Math.min(128-d,20+rand()*35),i%3?'#b443fc44':'#ed94ff58')
  }
  for(let i=0;i<105;i++){
    const a=i*2.4,d=74+rand()*50
    puff(128+d*cos(a),128+d*sin(a),1+rand()*3,'#ffd8ffdb')
  }
  puff(128,128,42,'#170424fc')
})
const pollen=paint(48,ctx=>{
  const g=ctx.createRadialGradient(24,24,0,24,24,24)
  g.addColorStop(0,'white');g.addColorStop(.21,'white')
  g.addColorStop(.32,'#ffffff77');g.addColorStop(1,'#ffffff00')
  ctx.fillStyle=g;ctx.fillRect(0,0,48,48)
})
const count=22
const dust=new T.PointsMaterial({size:.31,map:pollen,vertexColors:true,transparent:true,depthWrite:false,toneMapped:false})

export class SporePatch extends T.Group{
  private mist=new T.Mesh(new T.PlaneGeometry(2,2,10,10).rotateX(-PI/2),
    new T.MeshBasicMaterial({map:haze,transparent:true,depthWrite:false,toneMapped:false}))
  private caps=new T.InstancedMesh(mushroom,skin,3)
  private stems=[new T.Object3D(),new T.Object3D(),new T.Object3D()]
  private positions=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  private colors=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
  private radius=0
  private lifetime=0
  private phase=0

  constructor(){
    super()
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',this.positions)
    geo.setAttribute('color',this.colors)
    for(let i=0;i<count;i++){
      const c=new T.Color(i%3?0xffcaff:0xbbffbd)
      this.colors.setXYZ(i,c.r,c.g,c.b)
    }
    // Fixed bounds cover the full growth and drift, including the first frame.
    geo.boundingSphere=new T.Sphere(new T.Vector3(0,.5,0),2.6)
    this.caps.boundingSphere=new T.Sphere(new T.Vector3(),1.5)
    this.caps.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.caps.castShadow=true
    this.add(this.mist,this.caps,new T.Points(geo,dust))
  }

  plant(x:number,z:number,radius:number,lifetime:number){
    this.position.set(x,surface(x,z),z)
    this.radius=radius
    this.lifetime=lifetime
    this.phase=randomAt(Math.round(x*10),Math.round(z*10),9)()*2*PI
    // Sample once at planting time, so the haze follows slopes and bridges.
    const p=this.mist.geometry.attributes.position
    this.mist.scale.set(radius,1,radius)
    for(let i=0;i<p.count;i++){
      p.setY(i,surface(x+p.getX(i)*radius,z+p.getZ(i)*radius)-this.position.y+.053)
    }
    p.needsUpdate=true
    this.mist.geometry.computeBoundingSphere()
    this.stems.forEach((stem,i)=>{
      const a=this.phase+i*2.1,d=i===0?0:i===1?.43:.39
      const dx=d*cos(a),dz=d*sin(a)
      stem.position.set(dx,surface(x+dx,z+dz)-this.position.y,dz)
      stem.rotation.set(0,-a,i?-.21:.13,'YXZ')
    })
  }

  animate(remaining:number){
    const age=this.lifetime-remaining,fade=smooth(remaining,0,.45)
    const visible=smooth(age,0,.18)*fade
    this.mist.material.opacity=visible*(.8+.08*sin(age*4+this.phase))
    this.stems.forEach((stem,i)=>{
      const growth=smooth(age-i*.055,0,.2),s=(i===0?1:i===1?.65:.46)*growth*fade
      stem.scale.set(s,s*(1.1+.09*cos(this.phase+i)+.19*sin(growth*PI)),s)
      stem.updateMatrix()
      this.caps.setMatrixAt(i,stem.matrix)
    })
    this.caps.instanceMatrix.needsUpdate=true
    for(let i=0;i<count;i++){
      const t=(age*(.65+.15*cos(i))+i*.618)%1
      const a=this.phase+i*2.4+.28*sin(t*4+i),r=this.radius*(.4+.37*t+.2*sin(i*7))
      this.positions.setXYZ(i,r*cos(a),.14+t*(.67+.32*sin(i*3)),r*sin(a))
      this.colors.setW(i,visible*sin(PI*t))
    }
    this.positions.needsUpdate=this.colors.needsUpdate=true
  }
}
