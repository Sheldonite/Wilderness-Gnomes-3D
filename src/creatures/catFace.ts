import * as T from 'three'
import { guardHairs } from './catFur'
import { Part, type Point } from '../wanderers/model'

const { PI, cos, sin, sqrt, exp, abs, max } = Math

// The fur atlases are in 512 design units. A ring starts at the back seam.
// The top strip is the face, with the eyes at v=60 and the bridge at u=256.
export function surface(cols: number, rows: number, point: (a: number, row: number) => number[]) {
  const positions: number[] = [], uv: number[] = [], index: number[] = []
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const [x, y, z, u, v] = point(PI*(2*i/cols-1), j)
      positions.push(x,y,z)
      uv.push(u/512, 1-v/512)
      if (j < rows && i < cols) {
        const a = j*(cols+1)+i, b = a+cols+1
        index.push(a,a+1,b, a+1,b+1,b)
      }
    }
  }
  // Close the two end rings, including the tiny ear and tail tips.
  const end = rows*(cols+1)
  for (let i=1; i<cols-1; i++) index.push(0,i+1,i, end,end+i,end+i+1)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const normal = geo.attributes.normal
  for (let j=0; j<=rows; j++) {
    const i = j*(cols+1), k = i+cols
    const n = new T.Vector3().fromBufferAttribute(normal,i).add(new T.Vector3().fromBufferAttribute(normal,k)).normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
    normal.setXYZ(k,n.x,n.y,n.z)
  }
  return geo
}

function skull(midnight: boolean) {
  // Height, cheek width, depth and forward offset. The lower jaw tucks
  // behind the whisker pads, with the entire muzzle on the same skin.
  const rows = [
    [-68,.2,.2,32],[-67.5,13,16,31],[-66,24,25,30],[-63,34,35,27],[-59,42,43,23],
    [-55,46,48,20],[-51,52,52,16],[-48,56,54,13],[-45,59,56,11],[-42,62,58,9],
    [-39,64,59,7],[-36,66,60,6],[-33,68,61,5],[-30,70,62,4],[-26,72,63,3],
    [-22,73,63,2],[-18,74,64,1],[-14,74,64,1],[-10,74,64,1],[-6,73,64,1],
    [-2,72,64,1],[2,71,64,1],[6,70,64,1],[10,69,64,1],[14,68,63,1],
    [18,67,62,1],[22,65,61,0],[26,63,59,0],[30,60,56,0],[34,56,52,0],
    [38,51,47,0],[42,45,40,0],[46,37,32,0],[49,28,23,0],[51,17,15,0],[52,.2,.2,0],
  ]
  const spot = (x: number,y: number) => exp(-x*x-y*y)
  const face=surface(112,rows.length-1,(a,j)=>{
    const [y,w,d,offset] = rows[j]
    const jaw=midnight?1-.128*spot(0,(y+47)/16):1+.134*spot(0,(y+53)/19)
    const x = sin(a)*w*jaw, r=abs(x)
    let z = offset + d*cos(a)
    if (z>15) {
      z += 2*spot((r-31)/21,(y-15)/9) - 5*spot((r-30)/15,(y+3)/12)
        + 16*spot(r/12,(y+26)/18) + 14*spot((r-14)/16,(y+39)/12)
        + 5.2*spot((r-38)/18,(y+23)/12) + 3*spot(0,(y+58)/7)*spot(r/20,0)
    }
    if(midnight&&z>18){
      // Narrow bridge between the brows, with a dip above the nose leather.
      z+=3.4*spot(r/9,(y+12)/27)+2.5*spot((r-17)/13,(y+42)/10)
        -2.9*spot(r/4,(y+42)/8)-1.4*spot((r-35)/16,(y+30)/15)
        -3.9*spot(r/8,(y+31)/6.5)
    }
    if (!midnight && z>18) {
      // Round out the two dark pads above Mystery's honey chin.
      z += 5.2*spot((r-16)/13,(y+37)/11) - 3*spot(r/5,(y+42)/9)
        + 3.1*spot((r-45)/21,(y+28)/14)
    }
    // At the crown, sample by radius to preserve the spacing of the hairs.
    const v=y>=30?1.5+w*.504:60-y
    return [x,midnight?y+.17*max(0,y)+3.5*spot(0,(y+68)/11):y,z,256+80*a,v]
  })
  return guardHairs(face,112,rows.length-1,'cheek')
}

function pinna(side: number, midnight: boolean) {
  // Rolled edge around a concave ear cup. Coordinates are relative to the hinge.
  const rows = [
    [-21,-10,25,13],[0,-4,27,16],[9,-1,26.5,16],[18,2,25,15],[30,7,21,14],
    [42,13,16,11],[51,16,12,8],[57,18,8,6],[60,19,5,4],[61.5,19,1,1],
  ]
  return surface(44,rows.length-1,(a,j)=>{
    const [y,lean,w,d]=rows[j]
    const x=w*sin(a), front=max(0,cos(a))
    const z=d*(cos(a)-1.06*front**4) - .23*side*x - .12*y
    return [x+side*lean*(midnight?1.67:1.05),y,z,(side<0?128:384)+38*a,386-y]
  })
}

// Iris fibres, dark limbal ring and two small reflections on each cornea.
// Keep the eyes readable even when the whole cat is in canopy shadow.
function iris(midnight: boolean) {
  const size=256, data=new Uint8ClampedArray(size*size*4)
  const clamp = (x: number) => Math.min(1,max(0,x))
  for (let j=0; j<size; j++) for (let i=0; i<size; i++) {
    const x=i/128-1,y=j/128-1,r=Math.hypot(x,y),a=Math.atan2(y,x)
    const fiber = .06*sin(69*a+5*r)+.045*sin(135*a-3*r)+.03*cos(208*a)
    if (!midnight) {
      // Pale yellow-green irises with an olive upper rim and daylight pupils.
      const slit=((x+.008)/.199)**2+abs((y-.059)/.542)**1.32
      const pigment=clamp((slit-1)*16)*clamp((.962-r)*12)
      const ray=.055*sin(89*a+3*r)+.035*cos(153*a-7*r)+.028*cos(231*a+.7*sin(93*r))
      const light=clamp(.90-.15*y-.84*max(0,y)**2+ray+.019*sin(14*r+fiber))
      const gleam=clamp(2.1-14*Math.hypot((x-.07)*1.65,y-.338))
        +.87*clamp(2.2-30*Math.hypot(x-.228,y-.293))
        +.25*clamp(1-6*Math.hypot(x-.06,y-.33))
      const glass=22*clamp(y*2)*clamp((1-r)*3)
      const glint=glass+gleam*244
      data.set([14+pigment*(36+185*light)+glint,12+pigment*(43+177*light)+glint,
        16+pigment*(24+89*light)+glint,255],4*(j*size+i))
      continue
    }
    // Midnight's round, dilated pupils leave an olive ring with a pale
    // sage crescent below. Keep the upper iris shaded by her brow.
    const pupil=Math.hypot(x/.56,(y-.068)/.609)
    const pigment=clamp((pupil-1)*17)*clamp((.962-r)*15)
    const outer=clamp((r-.56)/.36)
    const light=clamp(.59-.39*y-.34*max(0,y)**2+fiber+.075*sin(22*r))
    const rim=clamp((-y-.2)*1.8)*exp(-75*(r-.821)**2)
    const shine=clamp(2.92-24*Math.hypot((x-.33)*1.2,y-.328))
      +.67*clamp(2.55-42*Math.hypot(x-.47,y-.201))
      +.31*clamp(1.4-8*Math.hypot(x+.12,y-.48))
    const glint=208*shine+15*clamp(y*2.7)*clamp((1-r)*3)
    data.set([11+glint+pigment*(33+130*light-12*outer+28*rim),
      12+glint+pigment*(33+129*light+4*outer+25*rim),
      16+glint+pigment*(12+71*light+28*outer+29*rim),255],4*(j*size+i))
  }
  const tex=new T.DataTexture(new Uint8Array(data.buffer),size,size)
  tex.colorSpace=T.SRGBColorSpace
  tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.needsUpdate=true
  return new T.MeshBasicMaterial({map:tex,toneMapped:false})
}

function eyes(head: T.Group,midnight: boolean, coat:T.MeshStandardMaterial) {
  const irisMaterial=iris(midnight)
  const velvet=new T.MeshStandardMaterial({map:coat.map,roughness:1,vertexColors:true})
  for(const s of [-1,1]) {
    const eye = new T.Group()
    eye.position.set(29.6*s,0,58.2)
    eye.rotation.set(0,s*.448,s*(midnight?.096:.08))
    head.add(eye)
    const h = midnight ? 11.28 : 11.86
    const width=midnight?14.2:15
    const dome=(x:number,y:number)=>5.4*(1-x*x-y*y)
    const cornea=new T.PlaneGeometry(2,2,40,20)
    const p=cornea.attributes.position
    for(let i=0; i<p.count; i++){
      const x=p.getX(i), y=p.getY(i)*sqrt(max(0,1-x*x))
      p.setXYZ(i,x*width,y*h,dome(x,y))
      // Compensate for lid tilt and the outward-facing dome. Both slits
      // stay parallel when Mystery inclines her head.
      const u=.5+.574*x+s*(midnight?.097-.052*y-.068*y*y:.092-.041*y-.09*y*y)
      cornea.attributes.uv.setXY(i,u,.5+y*(midnight?.469:.453))
    }
    eye.add(new T.Mesh(cornea,irisMaterial))
    // Each lid sweeps over the convex eye. The iris and pupil never squash.
    for(const upper of [-1,1]){
      const lid=new T.PlaneGeometry(2,2,40,12)
      const pos=lid.attributes.position, colors:number[]=[]
      lid.morphAttributes.position=[.5,1].map(()=>pos.clone())
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i), t=(1-upper*pos.getY(i))*.5
        const shade=t>.96?.026:t>.88?.42:midnight?.62:1
        colors.push(shade,shade,shade)
        // Sample the surrounding orbital fur, outside the dark socket.
        // When the lids meet, only their fine margins form a dark crease.
        lid.attributes.uv.setXY(i,(256+s*39+18*x)/512,1-(60-upper*(21-11*t))/512)
        for (const [j,closed] of [0,.5,1].entries()) {
          const edge=upper*(1.27-.3*t)-closed*(upper+.035+.19*x*x)*t
          const arch=midnight&&upper>0?.102*(1-closed)*t*(1-x*x):0
          const y=(edge-arch)*sqrt(max(0,1-x*x))
          const attr=j===0?pos:lid.morphAttributes.position[j-1]
          attr.setXYZ(i,x*(width+.15),y*h,dome(x,y)+.84-(midnight?4.5*max(0,(abs(edge)-1.01)/.26)**2:0))
        }
      }
      lid.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      lid.morphAttributes.normal=lid.morphAttributes.position.map(target=>{
        lid.setAttribute('position',target)
        lid.computeVertexNormals()
        return lid.attributes.normal.clone()
      })
      lid.setAttribute('position',pos)
      lid.computeVertexNormals()
      const mesh = new T.Mesh(lid,velvet)
      mesh.name='eyelid'
      eye.add(mesh)
    }
  }
}

function details(head: T.Group,midnight: boolean) {
  const parts = new Part(head,0,0,0,'gloss')
  if(!midnight) {
    parts.loft(0x29262a,[[-35,1.8,2,83],[-33.5,5,3.5,83],[-30,10,4.8,82],
      [-26,11,5.6,81],[-23,8,4.8,81],[-22,1,2,81]],32)
  } else parts.loft(0x27272f,[[-39,1,1,84],[-37,4.8,3,84],[-34,9.6,5.3,83],
    [-31,10.6,5.6,83],[-28,8,4.3,83],[-26,1,1,83]],32)
  for(const s of [-1,1]){
    if (!midnight) {
      parts.ball(0x0d0b0e,6.3*s,-29.3,85.7,2.8,1.5,.82,.42*s)
      parts.path(0x130e10,[[0,-33,84],[0,-38,81],[3*s,-42,81],[12*s,-47,78],[21*s,-46,74],[30*s,-43,69]],[.9,1.16,1.3,.92,.73,.22])
      for (let j=0;j<7;j++){
        const y=-30-j*2.35, x=s*(13+j%3*3), length=85+12*cos(15*j+s)
        parts.path(j%3?0x382e29:0x877364,[[x,y,76],[s*32,y+2-j*.51,83],
          [s*59,y+5-j*1.5,81],[s*length,y+4-j*3.4,72-j*.48]],[.22,.32,.18,.029],5,12)
      }
      continue
    }
    parts.ball(0x0e0c12,6.3*s,-33.7,87.1,2.44,1.42,.83,.36*s)
    parts.path(0x151014,[[0,-37,84],[0,-41,81],[5*s,-45,80],[14*s,-47,77],[24*s,-45,70]],[.82,.96,1.04,.73,.11])
    for(let j=0;j<7;j++){
      const x=12+(j%3)*2.4, y=-32-j*2.25, l=83+12*cos(7*j+s)
      const whisker: Point[]=[[x*s,y,74],[s*33,y+4-j*.67,82],[s*58,y+7-j*2.47+1.72*sin(15*j),78],
        [s*l,y+10-j*4.72+4*cos(15*j),69-j*.65]]
      parts.path(s>0&&j<4?0xb7afa1:j%3?0x443a33:0x817667,whisker,[.12,.29,.17,.024],5,12)
    }
  }
  parts.finish()
  const muzzle=parts.children[0] as T.Mesh
  muzzle.material=new T.MeshStandardMaterial({vertexColors:true,roughness:midnight?.57:.69})
  // Clone the baked mesh with the rest of the portrait, not its construction buffers.
  head.add(...parts.children)
  parts.removeFromParent()
}

export function catHead(midnight: boolean,coat:T.MeshStandardMaterial) {
  const head=new T.Group()
  head.name='head'
  head.add(new T.Mesh(skull(midnight),coat))
  for (const s of [-1,1]){
    const ear=new T.Mesh(pinna(s,midnight),coat)
    ear.name=s<0?'left ear':'right ear'
    ear.position.set(s*48,30,-5)
    if (midnight)ear.scale.set(1.107,s<0?.84:.82,1.18)
    else ear.scale.set(1.06,s<0?.96:.89,1.13)
    head.add(ear)
  }
  details(head,midnight)
  eyes(head,midnight,coat)
  head.traverse(o=>{o.castShadow=o.receiveShadow=true})
  return head
}
