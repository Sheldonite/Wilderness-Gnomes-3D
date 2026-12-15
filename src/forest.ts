import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { flora } from './flora'

const {sin,cos,abs,hypot,max,min,PI}=Math, TAU=2*PI
const V=T.Vector3, smooth=T.MathUtils.smoothstep
const maps=new Map<string,T.Texture>()
function texture(id:string, channel='Diffuse', flip=true){
  const path='./forest/'+id+'_'+channel+'.jpg'
  if(!maps.has(path)){
    const m=new T.TextureLoader().load(path)
    m.flipY=flip
    if(channel==='Diffuse'||channel.endsWith('diff'))m.colorSpace=T.SRGBColorSpace
    m.wrapS=m.wrapT=T.RepeatWrapping
    m.anisotropy=4
    maps.set(path,m)
  }
  return maps.get(path)!
}
export const river=(x:number)=> -13+sin(x*PI/12)*1.55
export const bridgeX=(x:number)=>Math.round(x/24)*24
export const wet=(x:number,z:number)=>abs(z-river(x))<1.58 && abs(x-bridgeX(x))>1.5
function path(x:number,z:number){
  return min(abs(x-1.4*sin(z*.23)*sin((z+13)*.09)-.45), abs(z-4*sin(x*.12)-5)*1.16,
    abs(abs(x)-24+sin((z+13)*.26)*1.2)*1.45,abs(z+29-2.4*cos(.2*x))*1.3)
}
export function ground(x:number,z:number){
  const d=abs(z-river(x)), l=hypot(x,z)
  const h=(.45*sin(.19*x)*sin(.25*z)+.32*sin(x*.36+z*.15)+.14*sin(z*.5-x*.11)
    +.042*sin(x*1.2+z*.8)*cos(z*1.8))*smooth(l,1.5,9)
  return h*smooth(d,2.3,6) - .87*(1-smooth(d,.84,2.45))
    + smooth(l+sin(x*.4)*1.5+sin(z*.3)*1.8,45,66)*(7+2*sin(z*.3+x*.14))
}
export function foot(x:number,z:number){
  const h=ground(x,z)
  if(abs(z+13)<3.12 && abs(x-bridgeX(x))<1.57)return max(h,.095+.19*cos((z+13)*.5))
  return max(h,-.62)
}

function terrain(){
  const mesh=new T.PlaneGeometry(152,152,400,400).rotateX(-PI/2)
  const pos=mesh.attributes.position, tint=[], blend=[]
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),y=ground(x,z)
    pos.setY(i,y)
    const blotch=sin(x*.42+cos(z*.41))*cos(z*.76+x*.18)
    const p=path(x,z)+.35*blotch+.16*sin(x*2+z*4)
    blend.push(smooth(p,.65,2.35)*smooth(y,-.52,-.36))
    const shade=(.74+.13*blotch+.09*sin(x*1.03)*cos(z*1.6))*(.56+.44*smooth(y,-.51,0))
    tint.push(shade*1.14,shade*1.09,shade*.88)
  }
  mesh.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  mesh.setAttribute('grass',new T.Float32BufferAttribute(blend,1))
  mesh.computeVertexNormals()
  const soil=texture('forest_floor'), normal=texture('forest_floor','nor_gl')
  soil.repeat.set(42,42);normal.repeat.set(42,42)
  const mat=new T.MeshStandardMaterial({map:soil,normalMap:normal,normalScale:new T.Vector2(.75,.75),roughness:.95,vertexColors:true})
  const meadow=texture('leafy_grass'),meadowN=texture('leafy_grass','nor_gl')
  const loam=texture('forest_ground_04'),loamN=texture('forest_ground_04','nor_gl')
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{meadow:{value:meadow},meadowN:{value:meadowN},loam:{value:loam},loamN:{value:loamN}})
    s.vertexShader='attribute float grass; varying float g;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n g=grass;')
    s.fragmentShader='uniform sampler2D meadow,meadowN,loam,loamN; varying float g;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
       vec2 t = vMapUv*1.37;
       float f=clamp(g*1.55+texture2D(loam,vMapUv*.63).r*.84-.57,0.,1.);
       float a=.36+.23*cos(t.x*1.33)*sin(t.y*2.);
       diffuseColor*=mix(texture2D(map,vMapUv)*vec4(1.13,1.04,.94,1.), mix(texture2D(meadow,t)*vec4(.78,1.25,.44,1.),texture2D(loam,vMapUv*.72),a)*vec4(.65,1.,.6,1.),f);
      `).replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace(
        'texture2D( normalMap, vNormalMapUv )','mix(texture2D(normalMap,vNormalMapUv),mix(texture2D(meadowN,t),texture2D(loamN,vMapUv*.72),a),f)'))
  }
  const floor=new T.Mesh(mesh,mat)
  floor.receiveShadow=true
  return floor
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
    normalMap:stone?texture(id,'nor_gl',false):null,
    side:stone?T.FrontSide:T.DoubleSide,alphaTest:stone?0:.44,alphaMap:stone?null:texture(id,'Alpha',false)})
  if(!stone)mat.color.setRGB(1.32,1.45,.98)
  return {geo,mat}
}

export function makeForest(){
  const root=new T.Group(), obstructions:{x:number;z:number;r:number}[]=[]
  let seed=5831
  function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const range=(a:number,b:number)=>a+(b-a)*rand()
  root.add(terrain())
  const cursor=new T.Object3D()
  const bark=new T.MeshStandardMaterial({map:texture('bark_brown_02'),normalMap:texture('bark_brown_02','nor_gl'),vertexColors:true,roughness:.96})
  const leaf=new T.MeshStandardMaterial({map:texture('tree_small_02','leaves_diff'),
    alphaMap:texture('tree_small_02','leaves_alpha'),alphaTest:.42,vertexColors:true,
    side:T.DoubleSide, roughness:.86,emissive:0x182006})
  const treeSet:{x:number;z:number;r:number;obj:T.Group}[]=[]
  const frame={value:0}, playing={value:0}
  bark.onBeforeCompile=s=>{
    s.uniforms.playing=playing
    s.fragmentShader='uniform float playing;\n'+s.fragmentShader.replace('void main() {','void main() { if(playing>.5 && length(vViewPosition)<5.2) discard;')
  }
  function sway(material:T.Material,amount:number){
    material.onBeforeCompile=s=>{
      s.uniforms.frame=frame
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
    limb(trunk,[1.26,.87,.68,.53,.49,.38,.24,.08],14)
    for(let k=0;k<8;k++){
      const a=k*.785+rand()*.32,dx=cos(a),dz=sin(a),d=range(1.5,2.42)
      limb([new V(.33*dx,1.3,.33*dz),new V(.69*dx,.38,.69*dz),new V(dx*1.19,.06,1.19*dz),new V(dx*d,-.13,dz*d+.3),new V(dx*(d+.5),-.35,dz*d+.36)],[.27,.41,.27,.15,.03],7)
    }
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
    return [buffer(pt,uv,col,ix),buffer(lp,lu,lc,li)]
  }
  const oaks=[oak(0),oak(1),oak(2)]
  function tree(x:number,z:number,scale:number){
    const obj=new T.Group(), [trunk,leaves]=oaks[Math.floor(rand()*3)]
    const wood=new T.Mesh(trunk,bark), crown=new T.Mesh(leaves,leaf)
    wood.castShadow=wood.receiveShadow=crown.receiveShadow=true
    crown.castShadow=treeSet.length%4===1
    obj.add(wood,crown);obj.position.set(x,ground(x,z)-.09,z)
    obj.rotation.y=TAU*rand();obj.scale.set(scale,scale*range(.8,1.25),scale)
    obj.updateMatrix();obj.matrixAutoUpdate=false
    root.add(obj)
    const o={x,z,r:.77*scale}
    treeSet.push({...o,obj});obstructions.push(o)
  }
  tree(3.05,-1.48,1.29);tree(-2.94,-.97,.83)
  tree(4.25,-5,.77);tree(-3.7,-6.8,1.1);tree(6.2,2,.71)
  for(let n=0;n<1440;n++){
    const x=range(-68,68),z=range(-68,68),d=hypot(x,z)
    if(d<7||d>68||abs(z-river(x))<2.76||path(x,z)<2.85)continue
    const s=range(.52,1.32)
    if(treeSet.some(t=>hypot(t.x-x,t.z-z)<(d<46?4.8:2.95)+s))continue
    tree(x,z,s)
  }

  // Terrain detail is batched in cells so distant and hidden undergrowth costs no draws.
  const rock=naturalModel('rock_moss_set_01'),fern=naturalModel('fern_02'),flower=naturalModel('flower_gazania'),tuft=naturalModel('grass_medium_02')
  type Model={geo:T.BufferGeometry;mat:T.Material}
  type Placement={matrix:T.Matrix4;color:T.Color}
  const cells=new Map<Model,Map<string,Placement[]>>()
  const detail:{x:number;z:number;far:number;mesh:T.InstancedMesh}[]=[]
  function place(model:Model,x:number,z:number,s:number,y=ground(x,z)-.025,tint=0xffffff,ys=1){
    if(!cells.has(model))cells.set(model,new Map())
    const cell=cells.get(model)!, key=[Math.floor(x/10),Math.floor(z/10)].join(',')
    if(!cell.has(key))cell.set(key,[])
    cursor.position.set(x,y,z);cursor.rotation.set(0,TAU*rand(),0);cursor.scale.set(s,s*ys,s);cursor.updateMatrix()
    cell.get(key)!.push({matrix:cursor.matrix.clone(),color:new T.Color(tint)})
  }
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
  for(let n=0;n<79000;n++){
    const x=range(-52,52),z=range(-52,52),p=path(x,z)
    if(p<range(.64,2.4)||ground(x,z)<-.34&&abs(z-river(x))<2.7)continue
    const s=range(.64,1.4)*(.87+.22*cos(z*.86+x)*sin(z))
    place(grass,x,z,s,ground(x,z)-.045,rand()<.6?0xc5d697:0xf3e697)
    if(n%79===0)place(fern,x,z,range(1,2.8))
    if(n%58===0)place(tuft,x,z,range(.94,2.26))
    if(n%210===0)for(let j=0;j<5;j++)place(flower,x+range(-.57,.57),z+range(-.57,.57),range(.32,.88))
    if(n%398===0)for(let j=0;j<3;j++)place(mushroom,x+range(-.32,.32),z+range(-.32,.32),range(.42,1.18))
    if(n%560===0){
      const r=range(.32,1.37)
      place(rock,x,z,r)
      if(r>.67)obstructions.push({x,z,r:r*.8})
    }
  }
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
  for(let n=0;n<290;n++){
    const x=range(-54,54),z=river(x)+(rand()<.5?-1:1)*range(1.22,2.3)
    if(abs(x-bridgeX(x))>1.62)place(rock,x,z,range(.09,.59))
  }
  for(const [model,batches] of cells){
    for(const [k,items] of batches){
      const mesh=new T.InstancedMesh(model.geo,model.mat,items.length)
      mesh.receiveShadow=true;mesh.castShadow=model===rock||model===fern||model===mushroom
      items.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
      const [cx,cz]=k.split(',').map(Number)
      root.add(mesh);detail.push({x:cx*10+5,z:cz*10+5,far:model===tuft?14:model===rock?28:model===grass?26:20,mesh})
    }
  }

  const waterMat=new T.MeshStandardMaterial({color:0x338c8c,roughness:.24,transparent:true,opacity:.74,emissive:0x123833})
  waterMat.onBeforeCompile=s=>{
    s.uniforms.frame=frame
    s.uniforms.ripples={value:texture('forest_floor','nor_gl')}
    s.vertexShader='varying vec2 at;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n at=position.xz;')
    s.fragmentShader='uniform float frame; uniform sampler2D ripples; varying vec2 at;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
      vec2 p=at*vec2(.039,.15);
      vec2 a=texture2D(ripples,p+vec2(-.039,.012)*frame).xy-.5;
      vec2 b=texture2D(ripples,p*2.4-vec2(.043,.014)*frame+.052*a).xy-.5;
      vec2 n=a+.61*b;
      normal=normalize(normal+vec3(n.x*.55,n.y*.76,0.));
      float sheen=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
      float edge=abs(at.y-1.55*sin(at.x*.261799));
      float ripple=smoothstep(.31,.49,n.y)*.63+smoothstep(1.43,1.86,edge+n.x*.6)*.34;
      diffuseColor.rgb+=vec3(.44,.58,.74)*sheen+.42*ripple+n.y*.11;
    `)
  }
  const water=new T.Mesh(new T.PlaneGeometry(126,9).rotateX(-PI/2),waterMat)
  water.position.set(0,-.338,-13);water.receiveShadow=true;root.add(water)
  const boards=new T.TextureLoader().load('./market/rough_wood_diff_1k.jpg')
  boards.colorSpace=T.SRGBColorSpace;boards.anisotropy=4
  const timber=new T.MeshStandardMaterial({color:0xe4b786,map:boards,roughness:.88})
  const bridgeParts:T.BufferGeometry[]=[]
  for(const cx of [-24,0,24]){
    const boxes=(x:number,y:number,z:number,w:number,h:number,d:number,rx=0)=>{
      const g=new T.BoxGeometry(w,h,d).rotateX(rx).translate(cx+x,y,z-13)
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
  const bridges=new T.Mesh(mergeGeometries(bridgeParts),timber)
  bridges.receiveShadow=bridges.castShadow=true;root.add(bridges)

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
  const line=new V()
  function update(t:number,camera:T.Camera,p:T.Vector3,title:boolean){
    frame.value=t;playing.value=title?0:1;dust.position.set(p.x+sin(t*.43),.28*sin(t*.32),p.z+.74*sin(t*.19))
    dust.rotation.y=t*.031
    const c=camera.position;line.subVectors(c,p)
    const dd=line.x**2+line.z**2
    for(const item of detail){
      item.mesh.visible=(item.x-p.x)**2+(item.z-p.z)**2<item.far**2
    }
    for(const {x,z,r,obj} of treeSet){
      const dx=x-p.x,dz=z-p.z,d2=dx*dx+dz*dz
      const u=(dx*line.x+dz*line.z)/dd
      const blocks=!title&&u>.01&&u<1.24&&hypot(dx-line.x*u,dz-line.z*u)<r+1.03
      obj.visible=!blocks&&d2<(title?42:35)**2
      obj.children[1].visible=(title||d2>4**2)&&d2<(title?33:27)**2
    }
  }
  return {root,obstructions,update}
}
