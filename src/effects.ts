import * as T from 'three'
import { profile, asset } from './data'
const music=new Audio()
music.loop=true
music.volume=.29
let tune='',ac:AudioContext|undefined
export function unlockAudio(){
  if(!profile.sound)return
  // A browser can interrupt audio during a call, or deny it entirely.
  // Keep menu actions usable even if audio cannot be started.
  try{
    ac??=new AudioContext()
    if(ac.state!=='running')void ac.resume().catch(()=>{})
  }catch{return}
  if(music.paused&&tune)music.play().catch(()=>{})
}
export function track(name:string){
  if(tune!==name){
    tune=name;music.pause()
    if(name)music.src=asset('./music/'+name+'.mp3')
  }
  if(profile.sound&&name&&ac){music.play().catch(()=>{})}else music.pause()
}
const sounds={
  cast:[725,340,.15,.025],pop:[175,52,.11,.056],hit:[142,27,.29,.087],coin:[1030,1570,.19,.04],
  buy:[510,1020,.43,.073],select:[418,524,.11,.04],dash:[420,89,.19,.04],bank:[620,328,.66,.055]
}
export function tone(sound:keyof typeof sounds){
  if(!profile.sound||!ac)return
  const [a,b,d,v]=sounds[sound],osc=ac.createOscillator(),gain=ac.createGain(),now=ac.currentTime
  osc.type=sound==='hit'||sound==='dash'?'triangle':'sine'
  osc.frequency.setValueAtTime(a,now);osc.frequency.exponentialRampToValueAtTime(b,now+d)
  gain.gain.setValueAtTime(.00001,now);gain.gain.exponentialRampToValueAtTime(v,now+.006)
  gain.gain.exponentialRampToValueAtTime(.00001,now+d)
  osc.connect(gain);gain.connect(ac.destination);osc.start(now);osc.stop(now+d+.01)
}
function halo(shadow=false){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96
 const ctx=canvas.getContext('2d')!,g=ctx.createRadialGradient(48,48,0,48,48,48)
 for(const [at,a] of (shadow?[[0,.99],[.27,.72],[.57,.44],[1,0]]:[[0,1],[.18,.62],[.42,.24],[1,0]])){
   g.addColorStop(at,'rgba(255,255,255,'+a+')')
 }
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
 return new T.CanvasTexture(canvas)
}
const glowMap=halo(), shadowMat=new T.MeshBasicMaterial({map:halo(true),color:0x170c05,transparent:true,opacity:.78,depthWrite:false})
const plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
export function shadow(size:number){
 const m=new T.Mesh(plane,shadowMat);m.scale.setScalar(size);m.position.y=.029;return m
}
const spriteMats=new Map<number,T.SpriteMaterial>()
export function glow(color:number,size:number){
 if(!spriteMats.has(color))spriteMats.set(color,new T.SpriteMaterial({map:glowMap,color,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}))
 const m=new T.Sprite(spriteMats.get(color));m.scale.setScalar(size);return m
}
const geo={
  crystal:new T.OctahedronGeometry(.16),orb:new T.SphereGeometry(.118,10,8),
  coin:new T.CylinderGeometry(.166,.166,.05,16).rotateX(Math.PI/2),
  ring:new T.RingGeometry(.944,1,56).rotateX(-Math.PI/2),dot:new T.IcosahedronGeometry(.044),
  warning:new T.RingGeometry(.932,1,56).rotateX(-Math.PI/2),
  disk:new T.CircleGeometry(1,48).rotateX(-Math.PI/2),
  box:new T.BoxGeometry(.65,.46,.49),band:new T.BoxGeometry(.079,.497,.508),
  robe:new T.CylinderGeometry(.091,.232,.345,14),head:new T.SphereGeometry(.213,16,12),shoe:new T.SphereGeometry(.068,10,7),
  lock:new T.BoxGeometry(.18,.18,.09),briar:new T.ConeGeometry(.079,.64,6),
  arc:new T.TorusGeometry(.33,.055,6,12,Math.PI*1.06).rotateX(-Math.PI/2),
  cap:new T.SphereGeometry(.185,10,8,0,Math.PI*2,0,Math.PI*.54),
  stem:new T.CylinderGeometry(.042,.07,.26,7)
}
const mats=new Map<string,T.Material>()
export function part(key:keyof typeof geo,color:number,lit=false){
 const k=key+color+lit
 if(!mats.has(k))mats.set(k,lit?
   new T.MeshStandardMaterial({color,roughness:.48,metalness:key==='coin'?.6:.19,emissive:color,emissiveIntensity:.13}):
   new T.MeshBasicMaterial({color,side:T.DoubleSide,toneMapped:false,transparent:key==='disk'||key==='warning',opacity:key==='disk'?.17:key==='warning'?.75:1,depthWrite:key!=='disk'&&key!=='warning',depthTest:key!=='warning'}))
 return new T.Mesh(geo[key],mats.get(k))
}
// Use short segments so a rise in the path cannot hide an entire charge.
const laneMaterial=new T.MeshBasicMaterial({color:0xff3424,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide,toneMapped:false})
const chevron=new T.BufferGeometry()
chevron.setAttribute('position',new T.Float32BufferAttribute([
  -.48,0,-.21,0,0,.05,0,0,.22, -.48,0,-.21,0,0,.22,-.48,0,-.04,
  .48,0,-.21,0,0,.22,0,0,.05, .48,0,-.21,.48,0,-.04,0,0,.22
],3))
const laneArrow=new T.MeshBasicMaterial({color:0xffcc80,side:T.DoubleSide,toneMapped:false})
export function chargeLane(e:{x:number;z:number;dx:number;dz:number;radius:number},length:number,floor:(x:number,z:number)=>number){
  const group=new T.Group(),n=Math.ceil(length/1.5),step=length/n
  group.position.set(e.x,0,e.z)
  group.rotation.y=Math.atan2(e.dx,e.dz)
  const height=(t:number)=>floor(e.x+e.dx*t,e.z+e.dz*t)
  for(let i=0;i<n;i++){
    const start=height(i*step),end=height((i+1)*step)
    const m=new T.Mesh(plane,laneMaterial)
    m.position.set(0,(start+end)*.5+.16,(i+.5)*step)
    m.rotation.x=Math.atan2(start-end,step)
    m.scale.set(2*(e.radius+.47),1,Math.hypot(step,start-end))
    const arrow=new T.Mesh(chevron,laneArrow)
    arrow.position.copy(m.position)
    arrow.position.y+=.02
    arrow.rotation.x=m.rotation.x
    group.add(m,arrow)
  }
  return group
}
export function chest(){
 const box=part('box',0x854221,true)
 for(const x of [-.21,.21]){const trim=part('band',0xf9bb48,true);trim.position.x=x;box.add(trim)}
 const lock=part('lock',0xffc55c,true);lock.position.z=.254
 const shine=glow(0xffbb22,1.9)
 box.add(lock,shine);box.castShadow=true
 return box
}
export function relicGem(){
 const relic=new T.Group()
 const gem=part('crystal',0xba56ff,true)
 gem.scale.set(1.36,2.12,1.36)
 const halo=part('ring',0xffce68)
 halo.scale.setScalar(.43)
 halo.rotation.x=Math.PI/2
 relic.add(gem,halo,glow(0xb143ff,2.36))
 return relic
}
export function tinyFriend(which:string){
 const root=new T.Group(),body=new T.Group()
 if(which==='parcel'){
   const box=part('box',0xd29752,true),tape=part('band',0xffda8f,true)
   const tag=part('lock',0xfff7db,true)
   tag.position.set(.144,.027,.231)
   body.add(box,tape,tag);body.scale.setScalar(.73);body.position.y=.291
   for(const x of [-.106,.106]){
     const eye=part('dot',0x211a13);eye.position.set(x,.06,.247);eye.scale.setScalar(.53);body.add(eye)
   }
 }else{
   const robe=part('robe',0x243870,true),hood=part('head',0x2b417d,true),inside=part('head',0x0c0a1a,true)
   hood.position.y=.211;inside.position.set(0,.207,.091);inside.scale.set(.86,.81,.71)
   body.add(robe,hood,inside);body.position.y=.256
   for(const x of [-.064,.064]){
     const eye=part('dot',0xffcf62);eye.position.set(x,.195,.236);eye.scale.set(.59,.83,.63)
     eye.add(glow(0xffad49,.25));body.add(eye)
   }
 }
 const shoes=[-1,1].map(k=>{
   const shoe=part('shoe',0x41251e,true);shoe.position.set(k*.096,.069,.034)
   shoe.scale.z=1.51;root.add(shoe);return shoe
 })
 body.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=true})
 root.add(body,shadow(.64))
 return {root,step:(t:number,s:number)=>{
   body.rotation.z=.098*Math.sin(t*12)*s
   for(let i=0;i<2;i++)shoes[i].position.y=.069+Math.max(0,Math.sin(t*12+Math.PI*i))*.061*s
 }}
}
type Burst={obj:T.Object3D;v:T.Vector3;life:number;total:number;size:number;ring:boolean}
export class Effects{
  root=new T.Group()
  bursts:Burst[]=[]
  burst(x:number,y:number,z:number,color:number,n=7){
    if(this.bursts.length>215)return
    for(let j=0;j<n;j++){
      const m=part('dot',color),a=Math.random()*Math.PI*2,r=Math.random()*3.6
      m.position.set(x,y,z);this.root.add(m)
      const v=new T.Vector3(Math.sin(a)*r,Math.random()*4,Math.cos(a)*r),life=.23+Math.random()*.34
      this.bursts.push({obj:m,v,life,total:life,size:.6+1.21*Math.random(),ring:false})
    }
  }
  ring(x:number,y:number,z:number,color:number,size:number,time=.34){
    const obj=part('ring',color)
    obj.position.set(x,y,z);this.root.add(obj)
    this.bursts.push({obj,v:new T.Vector3(),life:time,total:time,size,ring:true})
  }
  tick(dt:number){
    this.bursts=this.bursts.filter(b=>{
      b.life-=dt
      if(b.life<=0){b.obj.removeFromParent();return false}
      const k=b.life/b.total
      if(!b.ring){b.v.y-=9*dt;b.obj.position.addScaledVector(b.v,dt)}
      b.obj.scale.setScalar(b.size*(b.ring?1-k*k:k))
      return true
    })
  }
  clear(){this.root.clear();this.bursts=[]}
}
