import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import mysteryCoat from './mystery.webp'
import midnightCoat from './midnight.webp'
import { guardHairs } from './catFur'
import { catHead, surface } from './catFace'

const { PI, sin, cos, max, min, abs } = Math
const { lerp } = T.MathUtils
const unit=.00255
export const catPace=5.5
const textureLoader=new T.TextureLoader()
const coats=[mysteryCoat,midnightCoat].map(url=>{
  const map=textureLoader.load(url)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return new T.MeshStandardMaterial({map,roughness:.94})
})

// The skin runs from the rump along the spine and up the front of the neck.
// Each row has a fixed pigment coordinate, then standing and seated profiles.
// v, width, depth, y, z, pitch, seated width, depth, y, z
const spine = [
  [307,.2,.2,124,-137,1.57, .2,.2,3,-53],
  [299,30,34,124,-127,1.57, 44,55,6,-53],
  [287,51,55,123,-106,1.57, 61,70,19,-50],
  [274,59,64,121,-78,1.57, 70,80,44,-44],
  [262,57,62,120,-46,1.57, 73,86,73,-34],
  [248,52,56,120,-12,1.54, 74,85,109,-22],
  [235,54,57,123,23,1.37, 73,80,140,-9],
  [224,57,62,128,54,1.025, 71,75,166,3],
  [211,58,64,137,74,.78, 68,68,189,13],
  [197,55,58,150,87,.61, 65,64,211,24],
  [183,48,49,166,97,.445, 61,57,231,35],
  [171,44,43,182,106,.32, 53,48,251,45],
  [157,41,40,207,114,.3, 31,31,275,59],
]

// Mystery sits tall, with full shoulders rising into the ruff and close-set
// forelegs. These widths, depths and centers follow her seated silhouette.
const mysterySeat = [
  [.2,.2,2,-52], [49,52,4,-51], [68,72,18,-47], [77,86,44,-41],
  [80,89,76,-32], [77,87,112,-21], [73,82,144,-8], [72,78,171,3],
  [70,72,195,13], [65,64,217,24], [58,58,239,32], [50,50,255,44],
  [31,30,278,60],
]

// Cross sections from toes to shoulder or haunch. A flexible wrist separates
// the swing of the lower leg from the flat contact patch of the paw.
const leg = [
  [503,1,2,0,8],[500,15,20,2,9],[497,18,25,8,10],[494,17,23,14,7],
  [491,15,17,20,1],[486,13.5,14,29,-3],[479,14,15,42,-6],
  [472,15,17,54,-9],[463,17,19,68,-10],[453,20,23,84,-6],
  [442,23,27,101,-1],[432,24,27,117,0],[425,18,20,132,0],[419,1,1,142,0],
]
// Folded rear legs tuck under the flank in the seated pose.
const seatedHaunch = [
  [1,2,0,4],[16,24,2,4],[20,28,8,3],[21,31,14,0],
  [22,38,20,-12],[26,51,27,-28],[30,61,37,-36],[33,66,48,-41],
  [34,67,61,-43],[33,63,74,-45],[29,54,87,-45],[23,43,99,-44],
  [15,30,109,-42],[2,3,117,-42],
]
const tailSteps=36
const tail = Array.from({length:tailSteps+1},(_,i)=>{
  const t=i/tailSteps
  const w=(19-5*t)*Math.sqrt(max(0,1-max(0,(t-.936)/.064)**2))
  return [422+80*t,w,w]
})

// Share a single skinned draw for trunk, legs and tail. The rings are baked
// on a straight axis for shading, then placed by their individual joints.
function bodyGeometry() {
  const pieces:T.BufferGeometry[]=[]
  let count=0
  function tube(rows:number[][],cols:number,u:number,du:number,pitch:number,legIndex=-1) {
    const paw=legIndex>=0
    const first=count
    const geo=surface(cols,rows.length-1,(a,j)=>{
      const [v,w,d]=rows[j]
      if (paw && j===0) return [0,0,0,u+du*a,v]
      const toes=paw&&j<5 ? max(0,cos(a))**4*(.65-1.46*cos(a*11)) : 0
      return [w*sin(a),j*pitch,(d-toes)*cos(a),u+du*a,v]
    })
    const pos=geo.attributes.position, ids:number[]=[], weights:number[]=[]
    const normal=geo.attributes.normal, n=new T.Vector3(), shoulder=new T.Vector3()
    for(let i=0;i<pos.count;i++){
      const j=Math.floor(i/(cols+1))
      if(paw){
        // Match the light on the overlapping upper limb to the surrounding
        // flank, while preserving a separate silhouette below the elbow.
        const side=legIndex%2?1:-1
        const fore=legIndex<2
        const x=side*(fore?26:49)+pos.getX(i)
        const z=(fore?58:-16)+pos.getZ(i)
        shoulder.set(x,-.15*z,z).normalize()
        n.fromBufferAttribute(normal,i)
        const blend=T.MathUtils.smoothstep(j,fore?7:6,fore?10:12)
        n.lerp(shoulder,blend*(fore?.89:.67)).normalize()
        normal.setXYZ(i,n.x,n.y,n.z)
      }
      pos.setY(i,0)
      ids.push(count+j,0,0,0)
      weights.push(1,0,0,0)
    }
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
    geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    guardHairs(geo,cols,rows.length-1,paw?'leg':rows===spine?'ruff':'tail')
    pieces.push(geo)
    count+=rows.length
    return first
  }
  const back=tube(spine,48,256,80,19)
  const legs=[0,1,2,3].map(i=>tube(leg,28,51+i*102,15.9,10,i))
  const plume=tube(tail,20,460,15.9,9)
  return {geometry:mergeGeometries(pieces),count,back,legs,plume}
}

export function cat(midnight:boolean) {
  const coat=coats[Number(midnight)]
  const portrait=catHead(midnight,coat)
  const {geometry,count,back,legs,plume}=bodyGeometry()

  return ()=>{
    const root=new T.Group()
    const skin=new T.SkinnedMesh(geometry,coat)
    const bones=Array.from({length:count},()=>new T.Bone())
    skin.add(...bones)
    skin.bind(new T.Skeleton(bones))
    skin.boundingSphere=new T.Sphere(new T.Vector3(0,145,-64),440)
    skin.castShadow=skin.receiveShadow=true
    const head=portrait.clone()
    const lids:T.Mesh[]=[]
    head.traverse(o=>{if(o.name==='eyelid')lids.push(o as T.Mesh)})
    const left=head.getObjectByName('left ear')!,right=head.getObjectByName('right ear')!
    root.add(skin,head)
    root.scale.setScalar(unit)
    const curve=new T.CatmullRomCurve3(Array.from({length:7},()=>new T.Vector3()),false,'catmullrom')
    const axis=new T.Vector3(0,1,0), tangent=new T.Vector3()
    // Change the bearing around the haunch, keeping the tail outside the legs
    // even when moving between a high running tail and a curled sitting tail.
    function wrap(i:number,x:number,y:number,z:number,sit:number) {
      const p=curve.points[i]
      const angle=Math.atan2(p.x,-p.z)
      let end=Math.atan2(x,-z)
      if(!midnight&&end<0)end+=2*PI
      const theta=lerp(angle,end,sit)
      const radius=lerp(Math.hypot(p.x,p.z),Math.hypot(x,z),sit)
      p.set(radius*sin(theta),lerp(p.y,y,sit),-radius*cos(theta))
    }
    let previous=0, phase=0, run=0, lastYaw=0, steer=0

    function animate(time:number,speed:number,attack:number,sit=0) {
      const t=time+(midnight?1.32:0), dt=min(.08,max(0,time-previous))
      previous=time
      run=T.MathUtils.damp(run,speed,27,dt)
      // A rapid change of bearing also needs steps even before the cat
      // accelerates forward. Measure yaw on the model, independent of camera.
      const yaw=root.rotation.y-lastYaw
      lastYaw=root.rotation.y
      const angular=dt>0?Math.atan2(sin(yaw),cos(yaw))/dt:0
      steer=T.MathUtils.damp(steer,T.MathUtils.clamp(angular/14,-1,1),40,dt)
      const pace=max(run,.81*abs(steer))
      const rate=10+16*min(1.25,pace)
      const sprint=T.MathUtils.smoothstep(run,1.25,2.55)
      phase+=dt*rate
      const effort=min(1,pace)
      const beat=sin(phase), breath=sin(2.87*t)
      // The game counts attack down from 1 over 350ms.
      const strike=sin(PI*attack)**2
      // Leave time on either side of the airborne arc to load the hind
      // legs and absorb contact. Front paws extend first on the descent.
      const airTime=T.MathUtils.clamp((attack-.105)/.776,0,1)
      const leap=midnight?0:sin(PI*airTime)**1.24
      const load=sin(PI*min(1,(1-attack)/.24))**2
      const land=sin(PI*min(1,attack/.24))**2
      const compress=midnight?6*land:13*load+15*land
      const swat=midnight?strike:0
      const stretch=sin(2*PI*attack)
      const gait=effort*(1-sit)*(1-max(leap,swat))
      const idle=(1-gait)*(1-max(leap,swat))
      const lift=leap*81
      const bounce=gait*(4-5.5*cos(phase*2)+sprint*(5-8*cos(phase*2)))
      const hips=gait*(2.5-3.5*cos(phase*2+.5))*(1+.65*sprint)-compress*.64
      const nod=breath*1.6*idle+bounce-leap*stretch*20+swat*8-compress
      const sway=2.8*beat*gait-10*swat

      for(let i=0;i<spine.length;i++){
        const [,w,d,y,z,pitch]=spine[i], b=bones[back+i]
        const pose=midnight?spine[i]:mysterySeat[i], j=midnight?6:0
        const sw=pose[j], sd=pose[j+1], sy=pose[j+2], sz=pose[j+3]
        const f=i/(spine.length-1)
        b.position.set(-sway*f,lerp(y,sy,sit)+lift+lerp(hips,nod,f),lerp(z,sz,sit)+swat*12*f-14*leap*f*f)
        // Midnight settles on one hip, with her head just right of her paws.
        if(midnight)b.position.x+=sit*(18*f-10)
        b.scale.set(lerp(w,sw,sit)/w,1,lerp(d,sd,sit)/d)
        b.rotation.x=pitch*(1-sit)
      }

      head.position.set(-sway,207+(midnight?79:82)*sit+lift+nod,117-52*sit+swat*6+gait*9-17*leap)
      head.rotation.set(-.046-.044*sit+.026*idle*sin(2.05*t)+.08*swat+.16*leap*stretch,
        (.145*sin(t*1.47)+.084*sin(t*2.24))*idle-.23*swat+.23*steer*gait,
        .058*cos(t*1.79)*idle+.036*gait*beat+.12*swat)
      if(midnight){
        const size=.86-.022*sit
        head.position.x+=8*sit
        head.scale.set(size,1.075*size,size)
        head.rotation.x+=.133*sit
        head.rotation.y=lerp(head.rotation.y,.045+.068*sin(t*1.53-.96),sit)
        head.rotation.z=lerp(head.rotation.z,.055+.022*cos(t*1.68),sit)
      }else{
        // Her resting head cant relaxes as she follows the player.
        head.scale.setScalar(.83-.085*sit)
        head.rotation.y=lerp(head.rotation.y,-.12+.064*sin(t*1.38),sit)
        head.rotation.z=lerp(head.rotation.z,-.169+.032*sin(t*1.8),sit)
        head.rotation.x+=sit*.032
      }
      left.rotation.y=-.29*max(0,sin(t*1.63))**42-.32*gait
      right.rotation.z=-.18*max(0,cos(t*1.83))**46-.15*swat
      const blink=lerp(midnight?.106:.078,1,max(0,cos(1.52*t-2.69))**265*idle)
      for(const lid of lids){
        const weights=lid.morphTargetInfluences!
        weights[0]=1-abs(2*blink-1)
        weights[1]=max(0,2*blink-1)
      }

      for(let k=0;k<4;k++){
        const fore=k<2, side=k%2?1:-1, swipe=k===0?swat:0
        const step=phase+(side>0?PI:0)+(fore?0:PI+.28)
        // While planted, dz/dt exactly cancels forward travel. Shorten
        // contact as cadence rises and recover on a curved arc off the ground.
        const angle=Math.atan2(sin(step),cos(step))
        const strideRate=run*catPace/(unit*rate)
        const turnRate=14*steer/rate
        const contact=min(PI*.51,54/max(1,strideRate+34*abs(turnRate)))
        const air=max(0,abs(angle)-contact)/(PI-contact)
        // A swat frees one front paw. Let the other three keep taking
        // braking steps until the cat has actually stopped moving.
        const stepping=(1-sit)*(1-max(leap,swipe))
        const swing=sin(air*PI*.5)*effort*stepping
        const support=(air?Math.sign(angle)*contact*cos(air*PI*.5):angle)
          *stepping
        const reach=(side*34*turnRate-strideRate)*support
        const cross=(fore?-1:1)*23*Math.tanh(3.7*turnRate*support)
        const up=swing*(34+14*sprint)+swipe*112
          +leap*(fore?43-85*max(0,stretch):17+18*stretch)
        const stride=reach+swipe*155+leap*(fore?127:-87)
        const shoulder=fore?81:-85
        const pitch=Math.atan2(-stride,128-up)
        const paw=swipe*(-.48+.23*stretch)+leap*(fore?.09:.83)+swing*.54
        for(let j=0;j<leg.length;j++){
          const [,w,d,h,offset]=leg[j], b=bones[legs[k]+j]
          const f=max(0,(h-14)/128), free=1-f, fold=sin(PI*f)
          const haunch=fore?0:min(1,f*2)
          const scale=1+haunch*.44
          const flex=fore?-9*swing:12*swing+16*haunch
          // Plant the whole foot on its sole. Above the ankle, turn the
          // cross section with the reach so it stays round at full extension.
          const bend=lerp(paw,pitch,min(1,f*5)) + flex*cos(PI*f)*.019
          const ankle=min(0,h-14)
          const x=side*(fore?31:39)-sway*f+(swipe*55*stretch+cross)*free
          const y=14+128*f+up*free+(fore?nod:lerp(hips,nod,.28))*f+ankle*cos(paw)-offset*sin(bend)
          const z=shoulder+swat*12*f+stride*free+fold*flex+ankle*sin(paw)+offset*cos(bend)
          const [sw,sd,sy,sz]=seatedHaunch[j]
          const tuck=fore?f*f:0
          const seatX=fore?(midnight?48-19*f:17+15*f*f):(midnight?44:54)
          const seatZ=fore?(midnight?78-8*side+offset-73*tuck:72+offset-64*tuck):sz
          b.position.set(lerp(x,side*seatX+(midnight?(fore?3*f:-8):fore?-10*free:0),sit),
            lift+lerp(y,fore?h*(midnight?1.27:1.32):sy*(midnight?1.23:1.29),sit),
            lerp(z,seatZ,sit))
          const width=fore?(midnight?1.035+.08*f:.98+.10*f):sw/w
          b.scale.set(lerp(scale,width,sit),1,lerp(scale+.16*haunch,fore?1:sd/d,sit))
          b.rotation.x=lerp(bend,-.42*tuck,sit)
        }
      }

      // The tip follows the base with a delay. In the portrait the tail
      // wraps around the haunch, leaving the face and ear silhouettes clear.
      const pts=curve.points
      const wave=sin(2.39*t), trail=sin(2.39*t-.68), flick=sin(3.15*t-1.4)
      const down=min(1,run)*95+leap*45
      pts[0].set(0,138+hips,-109)
      pts[1].set(10*wave,147+.72*hips,-156)
      pts[2].set(28*wave,175+.32*hips-down*.27,-190)
      pts[3].set(44*trail,211-down*.58,-205-down*.25)
      pts[4].set(56*trail,252-down*.83,-205-down*.59)
      pts[5].set(64*trail+12*flick,278-down,-189-down)
      // Lift the hook through vertical as it straightens during acceleration.
      const uncurl=30*sin(PI*min(1,down/95))
      pts[6].set(64*trail+23*flick,276+12*flick+uncurl-down,-159-down*1.5)
      for(let j=1;j<pts.length;j++)pts[j].x+=steer*gait*j*j*1.67
      if(sit>0){
        if(midnight){
          // The curl rests behind her left haunch, clear of the wide stance.
          wrap(0,-5,56,-110,sit)
          wrap(1,35,36,-147,sit)
          wrap(2,40,20,-193,sit)
          wrap(3,-2,17,-222,sit)
          wrap(4,-49-2*wave,17,-212,sit)
          wrap(5,-70-3*trail,16,-177,sit)
          wrap(6,-68-5*trail,15+3*(1+flick),-133+4*wave,sit)
        }else{
          // Sweep around the right hip before curling over the front paws.
          wrap(0,48,44,-92,sit)
          wrap(1,80,24,-68,sit)
          wrap(2,95,16,-14,sit)
          wrap(3,86,15,49,sit)
          wrap(4,56,14,98,sit)
          wrap(5,8,13,116+1.6*wave,sit)
          wrap(6,-39+3*trail,12+1.5*(1+flick),110+2*wave,sit)
        }
      }
      for(let j=0;j<=tailSteps;j++){
        const b=bones[plume+j]
        const u=j/tailSteps
        curve.getPoint(u,b.position)
        b.position.y+=lift
        b.scale.setScalar(1-(midnight?.09:.16)*sit)
      }
      for(let j=0;j<=tailSteps;j++){
        tangent.subVectors(bones[plume+min(tailSteps,j+1)].position,bones[plume+max(0,j-1)].position)
        bones[plume+j].quaternion.setFromUnitVectors(axis,tangent.normalize())
      }
    }
    animate(0,0,0)
    return {root,animate,dispose:()=>skin.skeleton.dispose()}
  }
}
