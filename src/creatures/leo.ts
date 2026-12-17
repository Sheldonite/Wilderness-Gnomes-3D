import { Color, MathUtils, type Mesh } from 'three'
import { black, eye, gold, ivory, Rig, sides, type Bone } from './rig'

const { cos, sin, min, max, PI } = Math
const cream = 0xffe2ac, honey = 0xebb972, caramel = 0xc78241, berry = 0xca245e
const beat = 26
const lunge = (attack: number) => sin(PI*attack)**2

// Blend the cream blaze and honey saddle into the coat when baking the rig.
const tan = new Color(honey), base = new Color(cream), white = new Color(ivory), tint = new Color()
function coat(tawny: number, light: number) {
  return tint.lerpColors(base,tan,tawny).lerp(white,light).getHex()
}

function legs(rig: Rig, body: Bone) {
  for (const side of sides) for (const end of sides) {
    const front = end > 0, x = side*(front ? .084 : .096), z = front ? .164 : -.182
    // Opposite paws trot together. Aim the leg at the ankle, keeping the
    // sole level on the ground while the shoulders bob above it.
    function step(p: Mesh, t: number, speed: number, attack: number, paw: boolean) {
      const leap = lunge(attack), run = min(1,speed)*(1-leap)
      const phase = beat*t + (side === end ? 0 : PI) + (front ? 0 : .24)
      // Shorten the inward half of the stride so the paws pass cleanly.
      const swing = sin(phase)
      const stride = (-.194*swing + end*.098*max(0,end*swing)**2)*run + end*.155*leap
      const lift = .098*max(0,-cos(phase))*run + (front ? .153 : .112)*leap
      const drop = p.parent!.position.y - .042 - lift
      if (paw) {
        p.position.set(x,-drop,z+stride)
        p.rotation.x = 1.9*lift - (front ? .54 : -.41)*leap
      } else {
        p.rotation.x = -Math.atan2(stride,drop)
        p.scale.y = Math.hypot(drop,stride)/.234
      }
    }
    const leg = rig.joint([x,.276,z],body,(p,t,v,a)=>step(p,t,v,a,false))
    leg.sweep(cream,[
      [x,.042,z,.038],[x,.1,z-.019,.041],[x,.154,z-end*.015,.051],
      [x,.222,z,front ? .065 : .085],[x,.281,z,front ? .059 : .072],
      [x*.88,.315,z,.05],[x*.74,.336,z,.002]
    ],12,front ? 1.05 : 1.19)
    const paw = rig.joint([x,.042,z],body,(p,t,v,a)=>step(p,t,v,a,true))
    paw.ell(ivory,x,.044,z+.014,.055,.043,.067)
    for (let j=-1;j<=1;j++) paw.ell(ivory,x+j*.029,.03,z+.057-j*j*.009,.023,.029,.034,0,0,8)
  }
}

function face(rig: Rig, body: Bone) {
  const head = rig.joint([0,.46,.212],body,(p,t,v,a)=>{
    const bite = lunge(a), run = min(1,v), idle = (1-run)*(1-bite)
    p.position.y = .184 - .113*bite
    p.position.z = .212 + .032*bite
    p.rotation.x = -.135*idle + .037*sin(t*3) + .049*run*cos(beat*t*2) + .31*bite
    p.rotation.y = .19*idle*sin(t*1.55)
    p.rotation.z = idle*(.049*sin(t*2.3) - .27*max(0,cos(t*1.26))**5)
  })
  const fur = (x: number,y: number,z: number) => {
    const stripe = Math.abs(x)-max(0,.56-y)*.57
    const blaze = 1-MathUtils.smoothstep(stripe,.013,.049)
    const cheek = 1-MathUtils.smoothstep(y,.445,.531)
    return coat(MathUtils.smoothstep(y,.477,.623),max(blaze,cheek)*MathUtils.smoothstep(z,.217,.306))
  }
  head.ell(fur,0,.533,.219,.19,.175,.17,0,0,32)
  head.sweep(honey,[[0,.672,.21,.046],[-.011,.699,.214,.033],[.002,.718,.214,.019],[.03,.731,.213,0]],10)
  const eyes = rig.joint([0,.554,.36],head,(p,t)=>{
    p.scale.set(1,1-.94*max(0,cos(1.81*t-2))**210,.86)
  })
  for (const s of sides) {
    eye(eyes,.088*s,.554,.355,.043,0x7d401f,false,.37)
    head.yaw(.093*s,.338,s*.48,()=>head.ell(cream,.093*s,.615,.338,.041,.015,.016,0,-s*.16))
    // Long, folded ears swing back on takeoff and bounce on each step.
    const ear = rig.joint([s*.144,.632,.192],head,(p,t,v,a)=>{
      const run = min(1,v)
      p.rotation.x = .06*sin(t*3+s) + .23*run*sin(beat*t*2-.7) + .54*lunge(a)
      p.rotation.z = s*(.075+.056*sin(3*t)+.11*run*cos(beat*t*2)+.32*lunge(a))
    })
    ear.sweep((x,y,z)=>z>.249 && y>.398 ? 0xe2a35b : caramel,[
      [s*.107,.589,.196,.05],[s*.128,.618,.194,.071],[s*.157,.634,.193,.082],
      [s*.178,.629,.192,.09],[s*.194,.611,.19,.094],
      [s*.206,.583,.187,.098],[s*.213,.519,.184,.105],[s*.212,.445,.19,.098],
      [s*.207,.389,.206,.064],[s*.2,.363,.219,.029],[s*.2,.357,.221,.002]
    ],16,.49,1,[0,0,1])
  }
  // A panting smile closes for the instant the muzzle meets a target.
  const jaw = rig.joint([0,.443,.349],head,(p,t,v,a)=>{
    p.rotation.x = .046*sin(13*t) - .35*lunge(a)
    p.position.z = .137 - .043*lunge(a)
  })
  jaw.ell(ivory,0,.415,.384,.084,.045,.071)
  jaw.ell(0x491f2a,0,.428,.403,.088,.047,.061)
  jaw.sweep(0xf66e80,[[0,.416,.433,.037],[0,.415,.459,.039],[0,.392,.467,.034],
    [0,.378,.468,.027],[0,.37,.467,.013],[0,.369,.466,.001]],12,.41)
  head.ell(ivory,0,.492,.369,.108,.074,.083)
  for (const s of sides) {
    head.ell(ivory,s*.053,.469,.405,.068,.053,.067,0,0,16)
    head.ell(0xab7652,s*.078,.468,.467,.004)
    head.ell(0xab7652,s*.091,.454,.457,.004)
  }
  head.sweep(black,[[0,.46,.465,.009],[0,.478,.465,.04],[0,.498,.464,.054],
    [0,.514,.46,.047],[0,.52,.457,.031]],16,.68)
  head.ell(0x938277,-.012,.509,.491,.016,.005,.004)
  for (const s of sides) head.ell(0x090608,s*.029,.491,.491,.012,.007,.005,0,s*.3)
}

export function leo() {
  const rig = new Rig(1,true)
  const body = rig.joint([0,.276,0],undefined,(p,t,v,a)=>{
    const jump = lunge(a), run = min(1,v)*(1-jump)
    p.position.y = .276 + .005*sin(t*3.1) + run*(.012-.023*cos(beat*t*2)) + .08*jump
  })
  body.sweep((x,y)=>coat(MathUtils.smoothstep(y,.273,.424),1-MathUtils.smoothstep(y,.157,.268)),[
    [0,.27,-.33,.025],[0,.274,-.299,.1],[0,.28,-.231,.142],[0,.281,-.165,.152],
    [0,.283,-.035,.136],[0,.277,.116,.151],[0,.28,.174,.16],[0,.302,.227,.137],
    [0,.332,.264,.085],[0,.351,.278,.01]
  ],20,1.1)
  body.ell(ivory,0,.311,.215,.133,.164,.133)
  body.sweep(berry,[[0,.328,.205,.144],[0,.335,.205,.151],[0,.394,.205,.148],[0,.399,.205,.136]],24)
  const tag = rig.joint([0,.344,.354],body,(p,t,v)=>{
    p.rotation.z = .1*sin(5*t)+.36*min(1,v)*sin(beat*t)
  },true)
  tag.ell(gold,0,.338,.356,.014,.024,.012)
  tag.ell(gold,0,.286,.356,.048,.048,.013,0,0,16)
  tag.ell(berry,0,.278,.369,.017,.014,.002)
  for (let j=-1;j<=1;j++) tag.ell(berry,j*.018,.304-j*j*.008,.369,.007,.008,.002)

  const tail = rig.joint([0,.334,-.258],body,(p,t,v,a)=>{
    const wag = sin(11*t)+.18*sin(18*t)
    p.rotation.x = .09*sin(5*t)-.59*min(1,v)-.28*lunge(a)
    p.rotation.y = -.57*wag
    p.rotation.z = -.38*wag
  })
  tail.sweep((x,y)=>y>.551 ? ivory : honey,[
    [0,.335,-.245,.046],[0,.359,-.34,.058],[0,.424,-.416,.063],[0,.5,-.448,.068],
    [0,.578,-.446,.066],[0,.635,-.422,.054],[0,.665,-.388,.04],
    [0,.676,-.36,.027],[0,.676,-.34,.016],[0,.67,-.321,0]
  ],12)
  legs(rig,body)
  face(rig,body)
  return rig
}
