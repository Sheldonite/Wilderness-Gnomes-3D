import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { touch } from './data'
import { flora } from './flora'
import { bridgeX, ground, makeWorld, path, randomAt, river, riverZ, size, waterLevel } from './world'
export { bridgeX, foot, ground, river, wet } from './world'

const {sin,cos,abs,max,min,PI}=Math, TAU=2*PI
const V=T.Vector3, smooth=T.MathUtils.smoothstep
const maps=new Map<string,T.Texture>()
function texture(id:string, channel='Diffuse', flip=true){
  const path='./forest/'+id+'_'+channel+'.jpg'
  if(!maps.has(path)){
    const m=new T.TextureLoader().load(path)
    m.flipY=flip
    if(channel==='Diffuse'||channel.endsWith('diff'))m.colorSpace=T.SRGBColorSpace
    m.wrapS=m.wrapT=T.RepeatWrapping
    m.anisotropy=touch?2:4
    maps.set(path,m)
  }
  return maps.get(path)!
}

const segments=32,step=size/segments,stride=segments+3
const heights=new Float32Array(stride*stride)
// At maximum zoom the corners of an ultrawide view reach past the streamed
// ground. Fade to the background by camera distance, including at those angles.
function horizon(source:string){
  return source.replace('#include <fog_fragment>',`
    #include <fog_fragment>
    #ifdef USE_FOG
      float haze=smoothstep(30.*30.,38.*38.,dot(vViewPosition,vViewPosition));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,haze);
    #endif
  `)
}
function terrain(mat:T.Material){
  const geo=new T.PlaneGeometry(size,size,segments,segments).rotateX(-PI/2)
  const count=geo.attributes.position.count
  geo.setAttribute('color',new T.BufferAttribute(new Float32Array(count*3),3))
  geo.setAttribute('grass',new T.BufferAttribute(new Float32Array(count),1))
  for(const a of Object.values(geo.attributes))if(a instanceof T.BufferAttribute)a.setUsage(T.DynamicDrawUsage)
  const mesh=new T.Mesh(geo,mat)
  mesh.name='terrain'
  mesh.frustumCulled=false // The streaming pass tests a tighter, flat box.
  mesh.receiveShadow=true
  return mesh
}

function sculpt(geo:T.PlaneGeometry,x0:number,z0:number){
  // Sample one extra vertex on all sides for identical normals on shared edges.
  for(let j=0;j<stride;j++)for(let i=0;i<stride;i++){
    heights[j*stride+i]=ground(x0-size/2+(i-1)*step,z0-size/2+(j-1)*step)
  }
  const {position,normal,color,grass,uv}=geo.attributes
  for(let j=0,k=0;j<=segments;j++)for(let i=0;i<=segments;i++,k++){
    const x=x0+position.getX(k),z=z0+position.getZ(k)
    const h=(j+1)*stride+i+1,y=heights[h]
    position.setY(k,y)
    const nx=heights[h-1]-heights[h+1],nz=heights[h-stride]-heights[h+stride]
    const inv=1/Math.sqrt(nx*nx+4*step*step+nz*nz)
    normal.setXYZ(k,nx*inv,2*step*inv,nz*inv)
    uv.setXY(k,(x+76)/152,(76-z)/152)
    const blotch=sin(x*.42+cos(z*.41))*cos(z*.76+x*.18)
    const p=path(x,z)+.35*blotch+.16*sin(x*2+z*4)
    grass.setX(k,smooth(p,.65,2.35)*smooth(y,-.52,-.36))
    const shade=(.74+.13*blotch+.09*sin(x*1.03)*cos(z*1.6))*(.56+.44*smooth(y,-.51,0))
    color.setXYZ(k,shade*1.14,shade*1.09,shade*.88)
  }
  for(const a of Object.values(geo.attributes))a.needsUpdate=true
}

function terrainMaterial(){
  const soil=texture('forest_floor'), normal=texture('forest_floor','nor_gl')
  soil.repeat.set(42,42);normal.repeat.set(42,42)
  const mat=new T.MeshStandardMaterial({map:soil,normalMap:normal,normalScale:new T.Vector2(.75,.75),roughness:.95,vertexColors:true})
  // On mobile, share the soil's surface relief across all ground cover.
  const meadow=texture('leafy_grass'),meadowN=touch?null:texture('leafy_grass','nor_gl')
  const loam=texture('forest_ground_04'),loamN=touch?null:texture('forest_ground_04','nor_gl')
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{meadow:{value:meadow},meadowN:{value:meadowN},loam:{value:loam},loamN:{value:loamN}})
    s.vertexShader='attribute float grass; varying float g;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n g=grass;')
    // Fade the shadow at the moving shadow camera's border.
    s.fragmentShader='uniform sampler2D meadow,meadowN,loam,loamN; varying float g;\n'+horizon(s.fragmentShader)
      .replace('#include <shadowmap_pars_fragment>',T.ShaderChunk.shadowmap_pars_fragment.replace(
        'return mix( 1.0, shadow, shadowIntensity );',`
          vec2 border=abs(shadowCoord.xy-.5);
          return mix(1.,shadow,shadowIntensity*(1.-smoothstep(.39,.50,max(border.x,border.y))));
        `))
      .replace('#include <map_fragment>',`
       vec2 t = vMapUv*1.37;
       float f=clamp(g*1.55+texture2D(loam,vMapUv*.63).r*.84-.57,0.,1.);
       float a=.36+.23*cos(t.x*1.33)*sin(t.y*2.);
       diffuseColor*=mix(texture2D(map,vMapUv)*vec4(1.13,1.04,.94,1.), mix(texture2D(meadow,t)*vec4(.78,1.25,.44,1.),texture2D(loam,vMapUv*.72),a)*vec4(.65,1.,.6,1.),f);
      `)
    if(!touch)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace(
        'texture2D( normalMap, vNormalMapUv )','mix(texture2D(normalMap,vNormalMapUv),mix(texture2D(meadowN,t),texture2D(loamN,vMapUv*.72),a),f)'))
  }
  return mat
}
function naturalModel(id:string){
  const [p,n,uv,idx]=flora[id].map(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3))
  geo.setAttribute('normal',new T.BufferAttribute(new Float32Array(n),3))
  geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2))
  geo.setIndex(new T.BufferAttribute(new Uint16Array(idx),1))
  const stone=id.startsWith('rock')
  const mat=new T.MeshStandardMaterial({map:texture(id,'Diffuse',false),roughness:.93,
    normalMap:stone&&!touch?texture(id,'nor_gl',false):null,
    side:stone?T.FrontSide:T.DoubleSide,alphaTest:stone?0:.44,alphaMap:stone?null:texture(id,'Alpha',false)})
  if(!stone)mat.color.setRGB(1.32,1.45,.98)
  mat.onBeforeCompile=s=>{s.fragmentShader=horizon(s.fragmentShader)}
  return {geo,mat}
}

// Reuse the same GPU buffers as tiles leave the neighborhood. A small margin
// keeps direction changes cheap and lets us prefetch one new tile per frame.
function stream<Tile extends {root:T.Object3D}>(parent:T.Group,radius:number,
    create:()=>Tile,fill:(tile:Tile,cx:number,cz:number)=>void){
  const active=new Map<string,Tile>(),pool:Tile[]=[]
  const pending:{key:string;cx:number;cz:number;d2:number}[]=[]
  let lastX=Infinity,lastZ=Infinity
  function move(p:T.Vector3){
    if((p.x-lastX)**2+(p.z-lastZ)**2>=4){
      lastX=p.x;lastZ=p.z
      pending.length=0
      for(const [key,tile] of active){
        const {x,z}=tile.root.position
        if((x-p.x)**2+(z-p.z)**2>(radius+10)**2){
          tile.root.removeFromParent()
          active.delete(key);pool.push(tile)
        }
      }
      const reach=radius+7
      for(let cz=Math.ceil((p.z-reach)/size);cz*size<=p.z+reach;cz++){
        for(let cx=Math.ceil((p.x-reach)/size);cx*size<=p.x+reach;cx++){
          const d2=(p.x-cx*size)**2+(p.z-cz*size)**2
          if(d2>reach*reach)continue
          const key=cx+','+cz
          if(!active.has(key))pending.push({key,cx,cz,d2})
        }
      }
      pending.sort((a,b)=>b.d2-a.d2)
    }
    // Immediately cover the visible area on startup, resets or large jumps.
    while(pending.length){
      const {key,cx,cz,d2}=pending.pop()!
      const tile=pool.pop()??create()
      tile.root.position.set(cx*size,0,cz*size)
      fill(tile,cx,cz)
      parent.add(tile.root);active.set(key,tile)
      if(d2>(radius+2)**2)break
    }
  }
  return {move,active}
}

export function makeForest(){
  const root=new T.Group(),world=makeWorld(),floorMat=terrainMaterial()
  let seed=5831
  function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const range=(a:number,b:number)=>a+(b-a)*rand()
  const cursor=new T.Object3D()
  const bark=new T.MeshStandardMaterial({map:texture('bark_brown_02'),normalMap:touch?null:texture('bark_brown_02','nor_gl'),vertexColors:true,roughness:.96})
  const leaf=new T.MeshStandardMaterial({map:texture('tree_small_02','leaves_diff'),
    alphaMap:texture('tree_small_02','leaves_alpha'),alphaTest:.42,vertexColors:true,
    side:T.DoubleSide, roughness:.86,emissive:0x182006})
  const frame={value:0}, playing={value:0}
  bark.onBeforeCompile=s=>{
    s.uniforms.playing=playing
    s.fragmentShader='uniform float playing;\n'+horizon(s.fragmentShader).replace('void main() {','void main() { if(playing>.5 && length(vViewPosition)<5.2) discard;')
  }
  function sway(material:T.Material,amount:number){
    material.onBeforeCompile=s=>{
      s.uniforms.frame=frame
      s.fragmentShader=horizon(s.fragmentShader)
      if(material===leaf){
        s.uniforms.playing=playing
        s.fragmentShader='uniform float playing;\n'+s.fragmentShader.replace('void main() {','void main() { if(playing>.5 && length(vViewPosition)<10.4) discard;')
      }
      s.vertexShader='uniform float frame;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec4 pt=vec4(position,1.);
      #ifdef USE_INSTANCING
        pt=instanceMatrix*pt;
      #endif
      pt=modelMatrix*pt;
      transformed.x+=sin(pt.x*.84+pt.z*.35+frame*1.4)*min(1.,max(0.,position.y))*${amount.toFixed(4)};
      `)
    }
    material.customProgramCacheKey=()=>String(amount)
  }
  sway(leaf,.087)
  function oak(v:number){
    const pt:number[]=[],uv:number[]=[],col:number[]=[],ix:number[]=[]
    const lp:number[]=[],lu:number[]=[],li:number[]=[],lc:number[]=[],ln:number[]=[]
    function limb(nodes:T.Vector3[],sizes:number[],sides:number){
      let len=0,prev=0
      const around=max(1,Math.round(sizes[0]*3.5)),noise=Array.from({length:sides},()=>range(.89,1.14))
      const up=new V(0,1,0)
      for(let k=0;k<nodes.length;k++){
        const base=pt.length/3, mid=nodes[k], rad=sizes[k]
        const tangent=nodes[min(k+1,nodes.length-1)].clone().sub(nodes[max(k-1,0)]).normalize()
        const q=new T.Quaternion().setFromUnitVectors(up,tangent)
        if(k)len+=mid.distanceTo(nodes[k-1])
        for(let i=0;i<=sides;i++){
          const a=i*TAU/sides,r=rad*noise[i%sides]
          const p=new V(cos(a)*r,0,sin(a)*r).applyQuaternion(q).add(mid)
          pt.push(p.x,p.y,p.z);uv.push(i/sides*around,len*.62)
          const b=.53+.6*smooth(p.y,0,.91)
          col.push(b,b*1.04,b*.91)
          if(i&&k) ix.push(prev+i-1,base+i-1,base+i,prev+i-1,base+i,prev+i)
        }
        prev=base
      }
    }
    function sprays(center:T.Vector3,size:number,count:number){
      for(let j=0;j<count;j++){
        const a=TAU*rand(),h=range(-.64,1.04),s=range(.58,1.26)*size,w=.257*s
        const o=center.clone().add(new V(range(-.65,.65),range(-.42,.42),range(-.65,.65)).multiplyScalar(size))
        const dir=new V(sin(a)*cos(h),sin(h),cos(a)*cos(h)).multiplyScalar(s)
        const side=new V(cos(a)*w,range(-w,w),-sin(a)*w)
        const tint=range(.78,1.62), k=lp.length/3
        for(let u=0;u<3;u++){
          const base=o.clone().addScaledVector(dir,u*.52);base.y-=u*u*.075*s
          for(const m of [-1,1]){
            const p=base.clone().addScaledVector(side,m)
            lp.push(p.x,p.y,p.z);lu.push(m<0?.544:.854,.37+u*.305)
            ln.push(sin(a)*.45,.87,cos(a)*.45)
            const l=tint*(.72+.25*u)
            lc.push(l*(v===2?1.85:1.18),l*1.39,l*.74)
          }
        }
        li.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4,k+3,k+5,k+4)
      }
    }
    const tilt=range(-1.2,1.2)
    const trunk=[new V(0,-.6,0),new V(0,.36,0),new V(.1,1.25,-.1),new V(.17,3.3,.1),
      new V(tilt*.5,5.6,.32),new V(tilt,8,0),new V(tilt+.54,10.8,.5),new V(tilt-.2,13,-.2)]
    const sides=14
    limb(trunk,[1.26,.87,.68,.53,.49,.38,.24,.08],sides)
    const rootIndex=ix.length,rootOffset=pt.length
    for(let k=0;k<8;k++){
      const a=k*.785+rand()*.32,dx=cos(a),dz=sin(a),d=range(1.5,2.42)
      limb([new V(.33*dx,1.3,.33*dz),new V(.69*dx,.38,.69*dz),new V(dx*1.19,.06,1.19*dz),new V(dx*d,-.13,dz*d+.3),new V(dx*(d+.5),-.35,dz*d+.36)],[.27,.41,.27,.15,.03],7)
    }
    // When the tree obstructs the camera, show its own roots and the bottom
    // two trunk segments. Give the cut face a separate normal and planar UVs.
    const cut=.5,low=pt.slice()
    for(let i=1;i<low.length;i+=3)low[i]=min(i<rootOffset?cut:.26,low[i])
    const lowUV=uv.slice(),lowCol=col.slice(),lowIx=ix.slice(0,2*sides*6).concat(ix.slice(rootIndex))
    const rim=2*(sides+1),cap=low.length/3
    for(let i=0;i<sides;i++){
      const j=3*(rim+i),x=low[j],z=low[j+2]
      low.push(x,cut,z);lowUV.push(x*.54,z*.54);lowCol.push(2.1,1.68,1.29)
      if(i>1)lowIx.push(cap,cap+i,cap+i-1)
    }
    const stump=buffer(low,lowUV,lowCol,lowIx).scale(.86,1,.86)
    for(let j=0;j<15;j++){
      const a=j*2.4+rand(),k=3+Math.floor(j/4), b=trunk[k].clone().lerp(trunk[k+1],(j%4)/4)
      const d=range(2.25,4.85),dx=cos(a)*d,dz=sin(a)*d,y=range(1.05,3.25)
      const elbow=b.clone().add(new V(.4*dx,.86,.4*dz))
      const end=b.clone().add(new V(dx,y,dz))
      limb([b,elbow,b.clone().add(new V(.75*dx,y*.6,.75*dz)),end],[.225,.161,.083,.017],6)
      const fork=elbow.clone().add(new V((dx-dz)*.37,y*.55,(dz+dx)*.37))
      limb([elbow,fork],[.108,.016],5)
      sprays(end,1.95,29);sprays(fork,1.62,23)
    }
    sprays(trunk[7],2.5,78)
    function buffer(p:number[],u:number[],c:number[],i:number[],n?:number[]){
      const g=new T.BufferGeometry()
      for(const [key,data,sz] of [['position',p,3],['uv',u,2],['color',c,3]] as const)g.setAttribute(key,new T.Float32BufferAttribute(data,sz))
      g.setIndex(i)
      if(n)g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
      else g.computeVertexNormals()
      return g
    }
    return {trunk:buffer(pt,uv,col,ix),leaves:buffer(lp,lu,lc,li),stump}
  }
  const oaks=[oak(0),oak(1),oak(2)]
  const rock=naturalModel('rock_moss_set_01'),fern=naturalModel('fern_02'),flower=naturalModel('flower_gazania'),tuft=naturalModel('grass_medium_02')
  type Model={geo:T.BufferGeometry;mat:T.Material}
  const blades:number[]=[], shades:number[]=[],norms:number[]=[]
  for(let k=0;k<21;k++){
    const a=rand()*TAU,x=range(-.29,.29),z=range(-.29,.29),dx=cos(a),dz=sin(a),w=range(.007,.024),h=range(.11,.34)
    blades.push(x-dx*w,0,z-dz*w,x+dx*w,0,z+dz*w,x+dz*h*.56,h,z-dx*h*.56)
    const r=range(.76,1.43)
    shades.push(.043,.083,.014,.062,.101,.018,.31*r,.44*r,.078*r)
    norms.push(0,1,0,0,1,0,.3*dz,.91,-.3*dx)
  }
  const grass={geo:new T.BufferGeometry(),mat:new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})}
  grass.geo.setAttribute('position',new T.Float32BufferAttribute(blades,3))
  grass.geo.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  grass.geo.setAttribute('normal',new T.Float32BufferAttribute(norms,3))
  sway(grass.mat,.15)
  // Red fly agarics, with cream stems and raised flecks on their caps.
  function mushrooms(){
    const parts:T.BufferGeometry[]=[]
    function part(g:T.BufferGeometry,c:number){
      if(g.index)g=g.toNonIndexed()
      const t=new T.Color(c),arr=[]
      for(let j=0;j<g.attributes.position.count;j++)arr.push(t.r,t.g,t.b)
      g.setAttribute('color',new T.Float32BufferAttribute(arr,3));parts.push(g)
    }
    part(new T.CylinderGeometry(.039,.066,.26,9).translate(0,.13,0),0xffedc7)
    part(new T.SphereGeometry(.17,14,7,0,TAU,0,1.69).scale(1,.86,1).translate(0,.234,0),0xe33b16)
    part(new T.SphereGeometry(.164,14,5).scale(1,.22,1).translate(0,.22,0),0xffcc8c)
    for(let j=0;j<16;j++){
      const a=j*2.4,r=.15*Math.sqrt((j+.5)/16)
      part(new T.IcosahedronGeometry(.011+rand()*.009,0).translate(r*cos(a),.231+.86*Math.sqrt(.17**2-r*r),r*sin(a)),0xfff1c6)
    }
    return {geo:mergeGeometries(parts),mat:new T.MeshStandardMaterial({vertexColors:true})}
  }
  const mushroom=mushrooms()

  // Each species has a fixed upper bound, including the hand-planted camp.
  const specs=[
    [grass,1080,26],[fern,100,20],[tuft,18,14],
    [flower,80,20],[mushroom,12,20],[rock,36,30]
  ] as const
  const tint=new T.Color()
  function makeDetail(){
    const root=new T.Group()
    const batches=new Map<Model,{mesh:T.InstancedMesh;count:number}>()
    for(const [model,capacity] of specs){
      const mesh=new T.InstancedMesh(model.geo,model.mat,capacity)
      mesh.receiveShadow=true;mesh.castShadow=model===rock||model===fern||model===mushroom
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.boundingSphere=new T.Sphere(new V(),11)
      root.add(mesh);batches.set(model,{mesh,count:0})
    }
    return {root,batches,landRocks:0}
  }
  const detail=stream(root,30,makeDetail,(tile,cx,cz)=>{
    const {root,batches}=tile
    const {x:x0,z:z0}=root.position
    const rand=randomAt(cx,cz,3),range=(a:number,b:number)=>a+(b-a)*rand()
    for(const batch of batches.values())batch.count=0
    function place(model:Model,x:number,z:number,s:number,y=ground(x,z)-.025,color=0xffffff){
      const batch=batches.get(model)!
      cursor.position.set(x-x0,y,z-z0);cursor.rotation.set(0,TAU*rand(),0)
      cursor.scale.setScalar(s);cursor.updateMatrix()
      batch.mesh.setMatrixAt(batch.count,cursor.matrix)
      if(model===grass)batch.mesh.setColorAt(batch.count,tint.setHex(color))
      batch.count++
    }
    for(let n=1;n<=850;n++){
      const x=x0+size*(rand()-.5),z=z0+size*(rand()-.5)
      if(path(x,z)<range(.64,2.4))continue
      const y=ground(x,z)
      if(y<-.34&&abs(z-river(x,z))<2.7)continue
      const s=range(.64,1.4)*(.87+.22*cos(z*.86+x)*sin(z))
      place(grass,x,z,s,y-.045,rand()<.6?0xc5d697:0xf3e697)
      if(n%64===0)place(fern,x,z,range(1,2.8))
      if(n%48===0)place(tuft,x,z,range(.94,2.26))
      if(n%170===0)for(let j=0;j<5;j++)place(flower,x+range(-.57,.57),z+range(-.57,.57),range(.32,.88))
      if(n%320===0)for(let j=0;j<3;j++)place(mushroom,x+range(-.32,.32),z+range(-.32,.32),range(.42,1.18))
    }
    for(const o of world.at(cx,cz).rocks)place(rock,o.x,o.z,o.r/.8)
    if(cx===0&&cz===0){
      for(const sign of [-1,1])for(let j=0;j<38;j++){
        const x=sign*range(1.13,3.3),z=range(-4.5,2)
        if(j<12)place(fern,x,z,range(1,2.75))
        else place(flower,x,z,range(.36,.74))
      }
      place(rock,2.13,-.36,1.05);place(rock,-1.92,-1.1,.95)
      place(mushroom,1.19,.35,1.32);place(mushroom,.99,.48,.82);place(mushroom,1.31,.65,.53)
      for(let n=0;n<230;n++){
        const x=range(1.1,3)*(n%2?1:-1),z=range(-2.4,1.7)
        place(grass,x,z,range(.58,1.24))
        if(n%4===0)place(fern,x,z,range(1.18,2.29))
      }
      place(fern,1.49,.18,1.15)
    }
    tile.landRocks=batches.get(rock)!.count
    if(abs(z0-riverZ(z0))<size/2)for(let n=0;n<32;n++){
      const x=x0+size*(rand()-.5),z=river(x,z0)+(rand()<.5?-1:1)*range(1.22,2.3)
      if(abs(x-bridgeX(x))>1.62)place(rock,x,z,range(.09,.59))
    }
    for(const {mesh,count} of batches.values()){
      mesh.count=count
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  })
  const waterMat=new T.MeshStandardMaterial({color:0x338c8c,roughness:.24,transparent:true,opacity:.74,emissive:0x123833})
  waterMat.onBeforeCompile=s=>{
    s.uniforms.frame=frame
    s.uniforms.ripples={value:texture('forest_floor','nor_gl')}
    s.vertexShader='varying vec2 at;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n at=vec2(position.x+modelMatrix[3].x,position.z);')
    s.fragmentShader='uniform float frame; uniform sampler2D ripples; varying vec2 at;\n'+horizon(s.fragmentShader).replace('#include <normal_fragment_maps>',`
      vec2 p=at*vec2(.039,.15);
      vec2 a=texture2D(ripples,p+vec2(-.039,.012)*frame).xy-.5;
      vec2 b=texture2D(ripples,p*2.4-vec2(.043,.014)*frame+.052*a).xy-.5;
      vec2 n=a+.61*b;
      normal=normalize(normal+vec3(n.x*.55,n.y*.76,0.));
      float sheen=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
      float edge=abs(at.y-1.55*sin(at.x*.261799388));
      if(edge>2.25)discard;
      float ripple=smoothstep(.31,.49,n.y)*.63+smoothstep(1.43,1.86,edge+n.x*.6)*.34;
      diffuseColor.rgb+=vec3(.44,.58,.74)*sheen+.42*ripple+n.y*.11;
    `)
  }
  const waterGeo=new T.PlaneGeometry(size,8).rotateX(-PI/2)
  const boards=new T.TextureLoader().load('./market/rough_wood_diff_1k.jpg')
  boards.colorSpace=T.SRGBColorSpace;boards.anisotropy=4
  const timber=new T.MeshStandardMaterial({color:0xe4b786,map:boards,roughness:.88})
  timber.onBeforeCompile=s=>{s.fragmentShader=horizon(s.fragmentShader)}
  const bridgeParts:T.BufferGeometry[]=[]
  {
    const boxes=(x:number,y:number,z:number,w:number,h:number,d:number,rx=0)=>{
      const g=new T.BoxGeometry(w,h,d).rotateX(rx).translate(x,y,z)
      const uv=g.attributes.uv
      const row=.45+.38*sin(z*21.83)
      for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*.94,row+uv.getY(k)*.095)
      bridgeParts.push(g)
    }
    for(let i=-9;i<=9;i++){
      const z=i*.326,y=.095+.19*cos(z*.5)
      boxes(0,y-.066,z,range(3.01,3.15),.135,.31,.095*sin(z*.5))
    }
    for(const i of [-1,1]){
      for(let k=-2;k<=2;k++)boxes(i*1.48,.5,k*1.45,.17,1.23,.17)
      boxes(i*1.48,.98,0,.16,.13,6.02)
      boxes(i*1.48,.58,0,.08,.1,6.02)
    }
  }
  const bridgeGeo=mergeGeometries(bridgeParts)

  type Tree={x:number;z:number;r:number;obj:T.Group;model:typeof oaks[number];wood:T.Mesh;crown:T.Mesh}
  const land=stream(root,46,()=>({root:new T.Group(),floor:terrain(floorMat),trees:[] as Tree[]}),({root,floor,trees},cx,cz)=>{
    const {x:x0,z:z0}=root.position
    root.clear();trees.length=0;root.add(floor)
    sculpt(floor.geometry,x0,z0)
    const dz=riverZ(z0)-z0
    if(abs(dz)<size/2){
      const water=new T.Mesh(waterGeo,waterMat)
      water.position.set(0,waterLevel,dz);water.receiveShadow=true;root.add(water)
      if(x0===bridgeX(x0)){
        const bridge=new T.Mesh(bridgeGeo,timber)
        bridge.position.z=dz;bridge.receiveShadow=bridge.castShadow=true;root.add(bridge)
      }
    }
    const rand=randomAt(cx,cz,4)
    for(const {x,z,r} of world.at(cx,cz).trees){
      const obj=new T.Group(),model=oaks[Math.floor(rand()*oaks.length)]
      const wood=new T.Mesh(model.trunk,bark),crown=new T.Mesh(model.leaves,leaf)
      wood.castShadow=wood.receiveShadow=crown.receiveShadow=true
      crown.castShadow=rand()<.25
      obj.add(wood,crown);obj.position.set(x-x0,ground(x,z)-.09,z-z0)
      const scale=r/.77
      obj.rotation.y=TAU*rand();obj.scale.set(scale,scale*(.8+.45*rand()),scale)
      obj.updateMatrix();obj.matrixAutoUpdate=false
      root.add(obj);trees.push({x,z,r,obj,model,wood,crown})
    }
  })

  // Tiny suspended pollen in the sunlit clearing.
  const particles=[],colors=[]
  for(let i=0;i<1360;i++){
    particles.push(range(-15,15),range(.12,9),range(-15,15))
    const c=range(.19,1)
    colors.push(c,c*.69,c*.24)
  }
  const motes=new T.BufferGeometry()
  motes.setAttribute('position',new T.Float32BufferAttribute(particles,3))
  motes.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const dust=new T.Points(motes,new T.PointsMaterial({size:.019,vertexColors:true,transparent:true,opacity:.84,depthWrite:false,blending:T.AdditiveBlending}))
  root.add(dust)
  const line=new V(),frustum=new T.Frustum(),view=new T.Matrix4(),bounds=new T.Box3()
  function inView({x,z}:T.Vector3,margin:number,height:number){
    const half=size/2+margin
    bounds.min.set(x-half,-1,z-half);bounds.max.set(x+half,height,z+half)
    return frustum.intersectsBox(bounds)
  }
  function update(t:number,camera:T.Camera,p:T.Vector3,title:boolean,high=true){
    frame.value=t;playing.value=title?0:1;dust.position.set(p.x+sin(t*.43),.28*sin(t*.32),p.z+.74*sin(t*.19))
    dust.rotation.y=t*.031
    const c=camera.position;line.subVectors(c,p)
    const dd=line.x**2+line.z**2
    land.move(p);detail.move(p)
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const {root,batches,landRocks} of detail.active.values()){
      const d2=(root.position.x-p.x)**2+(root.position.z-p.z)**2
      root.visible=d2<30**2&&inView(root.position,2.5,3)
      if(root.visible)for(const [model,,far] of specs){
        const {mesh,count}=batches.get(model)!
        // Thin decorative plants and river pebbles only. Obstacles and the
        // hand-planted foreground of the title portrait stay intact.
        if(touch&&!high&&!(title&&d2===0)){
          mesh.count=model===rock?landRocks+Math.ceil((count-landRocks)*.2)
            :Math.ceil(count*.35*(1-smooth(d2,7**2,16**2)))
        }else if(model===grass){
          const density=title?1:high?1-.8*smooth(d2,100,26**2):.5*(1-smooth(d2,64,21**2))
          mesh.count=Math.floor(count*density)
        }else mesh.count=count
        mesh.visible=mesh.count>0&&d2<far**2
      }
    }
    for(const {root,floor,trees} of land.active.values()){
      floor.visible=inView(root.position,0,1)
      for(const {x,z,r,obj,model,wood,crown} of trees){
        const dx=x-p.x,dz=z-p.z,d2=dx*dx+dz*dz
        const u=(dx*line.x+dz*line.z)/dd
        const blocks=!title&&u>.01&&u<1.24&&(dx-line.x*u)**2+(dz-line.z*u)**2<(r+1.03)**2
        obj.visible=d2<(title?42:35)**2
        wood.geometry=blocks?model.stump:model.trunk
        // Keep the cut above the grass but below the player's knees on every oak.
        wood.scale.y=blocks?.73/obj.scale.y:1
        crown.visible=!blocks&&(title||d2>4**2)&&d2<(title?33:27)**2
      }
    }
  }
  return {root,pushOut:world.pushOut,update}
}
