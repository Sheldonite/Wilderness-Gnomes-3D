import { AdditiveBlending, DataTexture, LinearFilter, Quaternion, Sprite, SpriteMaterial } from 'three'
import { Part, type HeroId, type Point, sin, cos, tau, gold, ivory, bronze, festival, skin } from './model'
import { jacket, pants } from './torso'

function shoes(foot: Part, id:HeroId) {
  const ron = id === 'ron', sheldon = id === 'sheldon', hailey = id === 'hailey'
  const heel = ron || sheldon ? 0x211c1e : ivory
  const top = ron ? 0x322222 : sheldon ? 0x302d32 : hailey ? 0x25355c : id === 'jared' ? jacket.jared : 0xc11b27
  const laces = ron ? 0x201815 : sheldon ? 0x75655d : ivory
  foot.loft(heel,[[-.12,.012,.015,.051],[-.118,.087,.151,.048],[-.105,.091,.162,.053],
    [-.078,.092,.164,.054],[-.071,.088,.158,.053]],24,undefined,.73)
  foot.loft(top,[[-.078,.089,.16,.053],[-.045,.091,.161,.054],[-.024,.088,.148,.049],
    [-.012,.083,.134,.036],[.017,.078,.103,.006],[.049,.081,.093,0],[.067,.073,.081,0],
    [.069,.029,.032,0]],24,(p) => { p.y += Math.max(0,p.z-.162)*.34 },.76)
  foot.band(ron ? bronze : top,.062,.079,.085,.01)
  foot.path(laces,[[-.085,-.041,.109],[-.062,-.013,.138],[0,-.01,.143],
    [.062,-.013,.138],[.085,-.041,.109]],.003)
  for(let i=0;i<3;i++) {
    const z = .131 - i*.013, y = -.006+.022*i
    for (const s of [-1,1]) {
      foot.path(laces,[[s*.044,y,z-.022],[0,y+.008,z],[-s*.044,y+.016,z-.028]],.005)
      foot.ball(hailey ? gold : laces,s*.044,y,z-.021,.008,.006,.008,0,7)
    }
  }
}

export function makeLeg(hips: Part, id:HeroId, s:number) {
  const ron = id === 'ron', hailey = id === 'hailey'
  const thigh = new Part(hips, s*(ron ? .121 : .11))
  const shin = new Part(thigh,0,-.25)
  const foot = new Part(shin,0,-.25)
  const leg = pants[id]
  const color = hailey ? 0x1f202e : leg
  thigh.loft(color,[[-.3,.033,.056],[-.274,.084,.094],[-.214,.098,.114],[-.146,.104,.116],
    [-.115,.117,.121],[-.071,.11,.137],[-.037,.119,.133],[.027,.111,.14],[.056,.087,.097]],20,
    (p,c,a,r)=>{
      if (ron) {
        p.x *= 1.1 + .08*sin(4*a+r)
        p.z *= 1.03 + .063*cos(8*a+.4*r)
      }
      c.multiplyScalar(.92+.12*cos(6*a+r*.4))
    })
  if (hailey) {
    thigh.loft(0x444052,[[-.174,.108,.121],[-.169,.113,.127],[-.139,.114,.131],[-.134,.103,.122]])
    thigh.band(0xb59669,-.16,.11,.128,.004)
    thigh.ball(leg,0,-.227,0,.097,.117,.117)
    for (let i=0;i<5;i++) {
      const a = tau*i/5
      thigh.path(gold,[[0,-.228,.118],[.047*sin(a),-.228+.044*cos(a),.112]],[.018,0],5,3)
    }
  }
  shin.loft(leg,[[-.223,.046,.051],[-.206,.091,.098],[-.19,.092,.097],[-.171,.084,.094],
    [-.15,.091,.106],[-.129,.086,.102],[-.098,.093,.104],[-.057,.094,.111],[-.019,.097,.106],
    [.026,.091,.102],[.066,.05,.057]],20,(p,c,a,r)=>{
      if (ron) {
        const billow = Math.min(1,Math.max(0,(p.y+.18)*9))
        p.x*= 1 + billow*(.25+.08*cos(8*a+.61*r))
        p.z*= 1 + billow*(.21+.07*cos(8*a+.61*r))
      } else if (hailey) { p.x*=.83; p.z*=.81 }
      p.y+= .007*sin(3*a+r)
      c.multiplyScalar(.91+.09*sin(7*a+r))
    })
  if (ron) {
    shin.band(0x301e24,-.178,.086,.099,.012)
    for (let i=0;i<4;i++) {
      const a = tau*i/4+.34
      thigh.path(0x914437,[[.126*sin(a),-.111,.128*cos(a)],[.122*sin(a+.071),-.168,.12*cos(a+.071)]],.005)
    }
  }
  shoes(foot,id)
  // Analytic two-bone solve keeps the stance foot planted while the other
  // swings. Both knees bend toward local +Z even when direction reverses.
  return (phase:number, run:number, height:number, dash:number) => {
    const swing = Math.max(0, s*cos(phase))
    const z = run*s*sin(phase)*.249 + .015*s + dash*.09*s
    const y = height-.12-run*.164*swing - dash*.08
    const bend = Math.acos(Math.min(1, Math.hypot(z,y) / .50))
    thigh.rotation.x = -Math.atan2(z,y)-bend
    shin.rotation.x = 2*bend
    foot.rotation.set(-thigh.rotation.x-shin.rotation.x+run*.42*swing,.109*s,0)
  }
}

function firelight() {
  const pixels = new Uint8Array(64*64*4)
  for (let i=0;i<4096;i++) {
    const r = Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
    pixels.set([20,153,255,255*Math.max(0,1-r)**2],i*4)
  }
  const map = new DataTexture(pixels,64,64)
  map.magFilter = LinearFilter
  map.needsUpdate = true
  const halo = new Sprite(new SpriteMaterial({
    map, blending:AdditiveBlending, transparent:true, depthWrite:false
  }))
  halo.scale.setScalar(.62)
  halo.position.set(0,.047,.069)
  return halo
}

function staff(grip: Part, ron:boolean) {
  const stick = new Part(grip,0,-.251,.016)
  const inverseArm = new Quaternion()
  const pose = (pitch:number,yaw:number) => {
    // Keep the tip upright even as a bent elbow swings out to the side.
    inverseArm.multiplyQuaternions(grip.parent!.quaternion,grip.quaternion).invert()
    stick.rotation.set(pitch,yaw,.09)
    stick.quaternion.premultiply(inverseArm)
  }
  const lacquer = ron ? 0x98532f : 0x774327
  stick.loft(lacquer,[[-.739,.009,.009],[-.704,.023,.022],[-.52,.02,.021],
    [-.182,.024,.023],[.244,.023,.021],[.427,.026,.025],[.497,.034,.03],[.527,.025,.024]],12,
    (p,c,a,r)=> {
      c.multiplyScalar(.84+.22*sin(a*5))
      if (!ron) p.x+=.009*sin(r*3.4)
    })
  for (const y of [-.697,-.668,-.117,.115,.334,.361,.41,.507]) stick.band(gold,y,.027,.027,.006)
  stick.ball(bronze,0,-.72,0,.03,.031,.03)
  if (ron) {
    for (let i=0;i<2;i++) {
      const paths: Point[] = []
      for (let j=0;j<=80;j++) {
        const a = tau*j/9+i*Math.PI
        paths.push([.024*sin(a),-.58+.012*j,.024*cos(a)])
      }
      stick.path(i ? 0x1e66ae : gold,paths,.006,5,87)
    }
    stick.loft(gold,[[.409,.029,.029],[.421,.044,.044],[.453,.038,.038],[.521,.037,.037],
      [.54,.056,.056],[.56,.052,.052],[.581,.014,.014]])
    stick.band(bronze,.531,.05,.05,.009)
    stick.ball(0xe6315e,0,.577,0,.032)
    const ribbons = new Part(stick,0,.417,0)
    for(let i=0;i<6;i++) {
      const a = tau*i/6
      const x = sin(a), z = cos(a)
      ribbons.path(festival[i],[[.025*x,0,.027*z],[.088*x,.008,.087*z],[.128*x,-.085,.104*z],
        [.121*x-.041,-.21,.092*z],[.114*x-.022,-.297,.125*z],[.14*x-.051,-.347+.043*x,.132*z]],
        [.014,.027,.022,.025,.02,.011],7,20,.3)
      ribbons.ball(gold,.14*x-.051,-.347+.043*x,.132*z,.012)
    }
    return (time:number, run:number, cast:number, pitch:number) => {
      pose(-pitch+cast*.92-.21*run,.32*sin(time*1.4))
      ribbons.rotation.x = .11*sin(time*3.4) + .82*run + .55*cast
      ribbons.rotation.z = .18*sin(time*4.7)+.3*cast
    }
  }
  stick.ball(0x253043,0,.407,0,.063,.083,.063)
  for(let i=0;i<5;i++) {
    const a=tau*i/5
    const ray = (r:number,h:number,twist=0):Point => [r*sin(a+twist),h,r*cos(a+twist)]
    stick.path(0x3b4154,[ray(.018,.357),ray(.053,.438),ray(.101,.478,.27),ray(.108,.536,.32),
      ray(.086,.587,.51)], [.007,.031,.021,.013,.001],9,14)
    stick.ball(0x5bd3f8, ...ray(.071,.44),.013)
  }
  const flame = new Part(stick,0,.545,0,'light')
  flame.add(firelight())
  flame.path(0x0c9df3,[[0,-.07,0],[.009,.007,0],[-.022,.081,0],[.027,.148,0],[-.012,.203,0]],
    [.029,.08,.048,.024,0],14,19)
  flame.path(0xbefbff,[[0,-.054,.037],[-.008,.007,.055],[.017,.076,.031],[-.026,.137,.011]],
    [.015,.045,.029,0],10,12)
  for (let i=0;i<9;i++) flame.ball(0x9eefff,.102*sin(i*4),.073+.127*cos(i*1.4),.058*cos(i*4),.006)
  return (time:number,run:number,cast:number,pitch:number)=>{
    pose(-pitch+.068+cast*.79-.21*run,.14*sin(time*1.7))
    flame.scale.set(1+.36*cast,.95+.13*sin(10*time)+.58*cast,1+.36*cast)
    flame.rotation.set(-run*.44,.39*sin(time*4.8),.147*sin(time*6.3))
  }
}

export function makeArm(chest: Part,id:HeroId,s:number) {
  const ron = id==='ron', long = ron || id==='sheldon' || id==='jared', holding = s<0 && (ron || id==='wizard')
  const upper = new Part(chest,.235*s,.475)
  const lower = new Part(upper,0,-.23)
  const sleeve = id==='jared' ? 0x292733 : jacket[id], hand = skin[id]
  upper.loft(sleeve,[[-.26,.061,.061],[-.229,.083,.082],[-.171,.086,.092],[-.139,.09,.099],
    [-.061,.099,.106],[.004,.094,.102],[.044,.073,.081],[.073,.039,.046],[.076,.004,.005]],18,
    (p,c,a,r)=>{
      p.y+=.007*cos(a*3+.3*r)
      if (!long && r<3) p.y+=(-p.y-.149)*.87
      c.multiplyScalar(.94+.06*cos(a*7+r))
    })
  if (!long) {
    upper.band(sleeve,-.156,.086,.095,.011)
    upper.ball(hand,0,-.177,0,.067,.112,.068)
  }
  lower.loft(long ? sleeve : hand,[[-.228,.022,.023],[-.213,.056,.059],[-.196,.064,.065],
    [-.173,.071,.069],[-.147,.066,.069],[-.111,.072,.072],[-.061,.081,.079],[-.017,.077,.078],
    [.03,.069,.066],[.051,.031,.031]],16,
    (p,c,a,r)=>{
      if (long) { p.x*=1.13; p.y+=.007*cos(2*a+r); c.multiplyScalar(.94+.11*sin(a*4+.91*r)) }
      else { p.x*=.92; p.z*=.92 }
    })
  if (long) {
    lower.band(ron ? gold : 0x29232c,-.191,.074,.066,.012)
    lower.band(ron ? 0x272236 : 0x312930,-.165,.079,.071,.009)
    if (ron) lower.ball(gold,s*.083,-.146,0,.011)
  } else if (id==='hailey') {
    lower.band(0x243f68,-.177,.063,.069,.011)
    lower.band(gold,-.159,.064,.071,.005)
    lower.ball(0x3dbce0,s*.074,-.171,0,.014)
  }
  lower.ball(hand,0,-.24,0,.061,.079,.067)
  for(let i=0;i<4;i++) {
    const pos = -.045+i*.027
    const len = .318-.006*(i-2)*(i-2)
    lower.path(hand,[[.025*s,-.242,pos],[.033*s,-.276,pos],[.02*s,-len,pos+.004],[-.011*s,-len-.004,pos+.006]],
      [.018,.02,.017,.008],8,9)
  }
  lower.path(hand,[[-.038*s,-.219,.029],[-.047*s,-.25,.057],[-.022*s,-.277,.061]],
    [.022,.026,.014],9)
  const cane = holding ? staff(lower,ron) : undefined
  return (time:number, phase:number, run:number, cast:number, lean:number, dash:number) => {
    const lift = .027*sin(time*2.3+s)
    const swing = s*run*sin(phase)
    const reach = s < 0 ? cast : 0
    upper.rotation.z = s*((holding ? .465 : .215) + lift + .078*run + .081*cast + .17*dash)
    upper.rotation.x = (holding ? -.28+.153*swing : .078+.62*swing) - .83*reach + lift + dash*.33
    lower.rotation.x = holding ? -1.108+.39*reach-.31*dash-.14*run : -.255-.5*run-.33*reach
    cane?.(time,run,cast*(1-dash),lean + dash*.91)
  }
}
