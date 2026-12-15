import { black, crown, eye, gold, ivory, Rig, sides, type Bone } from './rig'

const { sin, cos, abs, PI, max } = Math

function whiskers(head: Bone, x: number, y: number, z: number, size: number) {
  for (const s of sides) for (let i = -1; i <= 1; i++) {
    head.sweep(0xeacdb4, [
      [x*s, y+i*.01, z, .002],
      [(x+size*.5)*s, y+size*i*.18, z+.026, .0018],
      [(x+size)*s, y+size*(i*.32-.15), z+.033, 0],
    ], 4)
  }
}

export function cat(midnight: boolean) {
  const rig = new Rig(midnight ? 1 : .96, true)
  const dark = 0x25212a
  // Speckled tortoiseshell and Midnight's asymmetric caramel blaze. Keep the
  // pigment in rest space so it follows the skin when she swats or turns.
  const fur = (x: number, y: number, z: number) => {
    const mottle = sin(x*51 + sin(y*27) + cos(z*26)) + cos(z*47+y*36) +
      sin(y*95+z*73-x*115)*.73 + sin(z*289-y*106+x*89)*.45
    const face = z > .325 && y > .38
    if (midnight) {
      if (face) {
        if (x < -.016 + .01 * mottle && y > .489 - .08 * abs(x) && mottle > -1.25)
          return mottle > .6 ? 0xecac65 : 0xb97443
        return mottle > 2.1 ? 0x855635 : 0x211e25
      }
      if (y < .156) return dark
    }
    const bib = z > .18 && y > .29 && y < .43 && (midnight ? abs(y-.347+.26*abs(x)) < .02 : true)
    const noise = mottle + (bib ? 1.26 : 0) + (midnight ? 0 : .84)
    return noise > 2.54 ? 0xffbc60 : noise > 1.63 ? 0xc57531 : noise > .91 ? 0x603c2c : dark
  }
  const torso = rig.joint([0,.3,0], undefined, (p,t,s,a) => {
    p.position.y = .30 + .009*sin(3.5*t) + .031*abs(sin(14*t))*s + (midnight ? .022 : .28)*sin(a*PI)
    p.rotation.x = .044*cos(14*t)*s + (midnight ? -.21 * a : .43*sin(a*PI*2))
  })
  torso.ell(fur, 0,.307,0, .143,.155,.307, .036, 0, 50)
  torso.ell(fur, 0,.349,.204,.139,.163,.141, .2,0,32)
  torso.sweep(fur, [[0,.338,.19,.138],[0,.427,.244,.122],[0,.505,.278,.112]], 24)
  const head = rig.joint([0,.473,.278],torso,(p,t,s,a)=>{
    p.rotation.y = .155*sin(2.05*t)*(1-s) + (midnight ? .33 : .14)*a
    p.rotation.z = .083*cos(2.65*t)*(1-s)
    p.rotation.x = -.075 + .042*cos(3*t) + .19*a
  })
  head.ell(fur,0,.528,.304,.182,.153,.156,0,0,56)
  const eyes = rig.joint([0,.534,.43],head,(p,t) => { p.scale.y = 1-.98*Math.pow(max(0,cos(t*1.46-2.7)),370) })
  for (const s of sides) {
    head.sweep(fur,[[s*.097,.576,.281,.084],[s*.118,.659,.273,.061],[s*.153,.754,.263,.008],[s*.152,.765,.263,0]],16,.68)
    head.sweep(0xad6557,[[s*.103,.621,.317,.04],[s*.123,.66,.309,.036],[s*.146,.736,.279,0]],10,.22)
    head.ell(dark,s*.042,.485,.434,.059,.044,.039,0,0,16)
    head.sweep(fur,[[s*.113,.532,.315,.071],[s*.195,.469,.259,0]],10)
    eye(eyes,s*.076,.541,.428,.038,midnight ? 0xabc95b : 0xf5b734,true,.21)
    head.ell(dark, s*.071,.575,.424,.048,.009,.023,0,s*.20)
    head.sweep(0x130f19,[[s*.041,.468,.467,.003],[s*.02,.462,.47,.004],[0,.475,.47,.003]],5)
    for (const f of sides) {
      const fore = f > 0, x = s*.085, z = fore ? .209 : -.174, k = s * f
      const leg = rig.joint([x,.30,z],torso,(p,t,v,a) => {
        const step = 14 * t, swat = fore && s < 0 && midnight
        p.rotation.x = k*.63*cos(step)*v - (swat ? 1.75*sin(a*PI) : midnight ? 0 : .86*f*sin(PI*a))
        p.position.y = max(0,k*sin(step))*v*.062
        p.rotation.z = swat ? -.57 * sin(a*PI*2) : 0
      })
      leg.ell(fur,x,.263,z,.069,fore?.119:.151,fore?.073:.092,fore?.14:-.22,0,20)
      leg.sweep(fur,[[x,.267,z,.055],[x,.174,z-.024,.048],[x,.138,z-.039,.043],[x,.068,z-.012,.032],[x,.042,z+.003,.033]],14)
      leg.ell(fur,x,.036,z+.024,.042,.035,.061,0,0,14)
      for (let i=-1;i<=1;i++) leg.ell(dark,x+.024*i,.026,z+.063,.017,.021,.027,0,0,7)
    }
  }
  head.ell(0x171218,0,.493,.473,.023,.015,.012)
  head.ell(0x9e6660,0,.499,.479,.016,.007,.007)
  whiskers(head,.055,.481,.462,.2)
  const tail = rig.joint([0,.347,-.229],torso,(p,t,s,a) => {
    p.rotation.z = .29*sin(t*3.3)
    p.rotation.x = -.8*s - .14 + .13*cos(3.3*t) - a*.29
  })
  tail.sweep(fur, [[0,.347,-.229,.058],[0,.377,-.317,.052],[0,.467,-.39,.043],
    [.02,.574,-.411,.043],[.041,.698,-.416,.043],[.032,.755,-.391,.043],
    [.006,.787,-.352,.04],[-.023,.79,-.308,.033],[-.039,.789,-.291,.019],[-.045,.788,-.283,0]],16)
  return rig
}

export function squirrel(kind: 'brown'|'grey'|'scout'|'chief') {
  const chief = kind === 'chief', grey = kind === 'grey', scout = kind === 'scout'
  const rig = new Rig(chief ? 1.84 : scout ? .87 : 1, true)
  const tawny = grey ? 0x8f969e : scout ? 0xea8140 : chief ? 0xd96019 : 0xbe501b
  const deep = grey ? 0x525863 : 0x762a17, blush = grey ? 0xf3e2cc : 0xffd6a0
  const coat = (x: number,y: number,z: number) => sin(x*136+z*98+y*113) > .82 ?
    (grey ? 0xafb7bd : scout ? 0xffaa50 : 0xde6a24) : tawny
  const rate = chief ? 10 : scout ? 19 : 15
  const body = rig.joint([0,.28,0],undefined,(p,t,s,a)=>{
    p.position.y = .277 + .009*sin(t*3.5) + .091*s*max(0,sin(rate*t)) + .148*sin(a*PI)
    p.rotation.x = .03*sin(t*2.7) + .17*s*cos(rate*t) + .24*sin(a*PI*2)
  })
  body.ell(coat,0,.282,-.032,.19,.213,.267,.34,0,14)
  body.ell(blush,0,.285,.099,.161,.191,.169,.18)
  body.ell(coat,0,.422,.136,.18,.177,.147)
  const tail = rig.joint([0,.25,-.21],body,(p,t,s,a)=>{
    p.rotation.x = .115*cos(4*t)+.14*s*sin(rate*t) - .3*a
    p.rotation.z = .17*sin(3*t)
  })
  tail.sweep(coat,[
    [0,.25,-.18,.063],[0,.296,-.341,.112],[0,.389,-.438,.158],[0,.506,-.494,.17],
    [0,.65,-.509,.182],[0,.724,-.501,.188],[0,.788,-.478,.187],[0,.847,-.449,.178],
    [0,.894,-.398,.164],[0,.925,-.339,.148],[0,.938,-.281,.132],[0,.933,-.221,.114],
    [0,.923,-.178,.096],[0,.9,-.149,.085],[0,.868,-.132,.069],[0,.832,-.126,.056],
    [0,.802,-.131,.046],[0,.771,-.154,.029],[0,.749,-.185,.002],
  ],16)
  const head = rig.joint([0,.475,.146],body,(p,t,s,a)=>{
    p.rotation.y = .16*sin(t*2.65)*(1-s)
    p.rotation.x = .11*sin(t*4)*(1-s)-.08*s*cos(rate*t)+.17*a
  })
  head.ell(coat,0,.525,.204,.211,.193,.19,0,0,16)
  for (const s of sides) {
    head.sweep(coat,[[.133*s,.608,.148,.071],[.142*s,.712,.138,.057],[.174*s,.817,.106,.002]],9,.67)
    head.ell(0xb4604a,s*.142,.714,.167,.034,.066,.019,-.2,-s*.21)
    head.ell(blush,.083*s,.463,.323,.099,.075,.095)
    eye(head,.11*s,.551,.348,.051,chief ? 0xff9c1a : 0xb55d1f)
    head.ell(deep,.105*s,.607,.341,.076,.018,.021,0,.36*s,8)
    head.ell(ivory,.016*s,.4,.405,.015,.033,.011,0,0,6)
    for (const f of sides) {
      const fore = f > 0, x = s*(fore?.135:.142), z = fore?.137:-.136
      const leg = rig.joint([x,.267,z],body,(p,t,v,a)=>{
        const step = rate*t + s*.36
        p.rotation.x = f*.71*cos(step)*v - f*.74*sin(PI*a) - (fore ? .34*(1-v) : 0)
        p.position.y = -.013 + .065*v*max(0,sin(step)*f)
      })
      leg.ell(coat,x,fore?.246:.217,z,fore?.059:.095,fore?.101:.138,fore?.081:.119, .2,0,10)
      leg.sweep(tawny, [[x,.207,z,.056],[x,.14,z-.022,.047],[x,.049,z+.009,.036]],8)
      leg.ell(deep,x,.048,z+.054,.051,.044,.093,-.05,0,10)
    }
  }
  head.ell(black,0,.427,.386,.077,.025,.022)
  head.ell(black,0,.492,.417,.043,.029,.031)
  head.ell(0xffd9ae,-.011,.507,.439,.012,.007,.006,0,0,6)
  if (chief || grey) {
    body.ell(chief ? 0x86262c : 0x264d54,0,.386,.128,.218,.078,.201,.19)
    const acorn = chief ? gold : 0xa46632
    body.ell(acorn,0,.323,.319,.066,.084,.059)
    body.ell(0x63351c,0,.389,.319,.08,.041,.068)
    body.sweep(0x462819, [[0,.394,.338,.012],[.029,.439,.331,.01]],6)
  }
  if (chief) {
    crown(head,.679,.209,.121)
    whiskers(head,.126,.472,.387,.151)
  }
  return rig
}

export function deer(kind: 'doe'|'fawn'|'buck'|'stag') {
  const fawn = kind === 'fawn', stag = kind === 'stag'
  const rig = new Rig(fawn ? .65 : stag ? 1.45 : kind === 'buck' ? .98 : .91, true)
  const fur = fawn ? 0xd48745 : stag ? 0xb16932 : 0x9e572c, base = 0x603422
  const chest = 0xf7ddae
  const body = rig.joint([0,.76,0], undefined, (p,t,v,a) => {
    p.position.y = .76 + .012*cos(3*t) + .106*v*max(0,sin(10*t))
    p.rotation.x = .11*v*cos(10*t) + a*.08
  })
  const coat = (x: number,y: number,z: number) => {
    if (fawn && y>.885) {
      const dist = z/.092, i=Math.round(dist)
      const h = .964 + .054*sin(i*2)
      if ((dist-i)**2 + ((y-h)*12)**2 < .195) return ivory
    }
    return y>.996 ? 0xbe7642 : fur
  }
  body.ell(coat,0,.836,0,.218,.258,.534,0,0,fawn ? 42 : 20)
  body.ell(chest,0,.69,.046,.174,.136,.393,.07,0,12)
  body.sweep(fur,[[0,.784,.273,.19],[0,.969,.374,.181],[0,1.188,.449,.109],[0,1.298,.448,.106]],14)
  body.sweep(chest,[[0,.866,.506,.075],[0,1.018,.505,.089],[0,1.25,.512,.068]],10,.64)
  body.ell(ivory,0,.911,-.513,.062,.069,.128,.32)
  const head = rig.joint([0,1.23,.457],body,(p,t,v,a)=>{
    p.rotation.x = .07*cos(3*t) + .09*v*sin(10*t) + 1.14*sin(a*PI)
    p.rotation.y = .26*cos(1.68*t)*(1-v)
  })
  head.ell(fur,0,1.292,.489,.146,.16,.181, .34,0,14)
  head.sweep(fur,[[0,1.277,.503,.125],[0,1.244,.667,.094],[0,1.208,.746,.061]],12)
  head.ell(chest,0,1.174,.659,.078,.049,.117,.14)
  head.ell(black,0,1.219,.762,.069,.042,.036)
  for (const s of sides) {
    head.ell(chest,.11*s,1.316,.581,.052,.056,.062)
    eye(head,.12*s,1.316,.603,.042,0x9c4a1c,false,.73)
    head.sweep(fur, [[s*.094,1.343,.451,.042],[s*.217,1.429,.399,.077],[s*.325,1.496,.367,0]],9,.55)
    head.ell(chest,s*.217,1.429,.427,.087,.037,.029,0,s*.61)
    if (kind === 'buck' || stag) {
      // Wonky has three points on his left and five on his right.
      const height = stag && s < 0 ? 1.12 : .96
      const velvet = stag ? 0x8d603a : 0xc99d66
      const branch = (x:number, h:number, z:number, r:number): [number,number,number,number] =>
        [x*s,1.369+h*height,.479+z,r]
      head.sweep(velvet, [branch(.065,0,0,.051),branch(.135,.14,-.05,.043),branch(.268,.261,-.068,.038),
        branch(.353,.381,-.056,.027),branch(.376,.502,-.032,.015),branch(.349,.626,.033,0)],9)
      head.sweep(velvet, [branch(.131,.132,-.05,.029), branch(.153,.214,.032,.024),branch(.126,.296,.133,0)],7)
      head.sweep(velvet, [branch(.267,.252,-.07,.032),branch(.247,.37,-.019,.022),branch(.192,.481,.016,0)],7)
      if (s < 0 || !stag) {
        head.sweep(velvet,[branch(.34,.36,-.054,.028),branch(.439,.39,-.13,.02),branch(.532,.512,-.113,0)],7)
        head.sweep(velvet,[branch(.38,.488,-.032,.022),branch(.292,.556,.056,.013),branch(.261,.65,.116,0)],7)
      }
    }
    for (const f of sides) {
      const front = f > 0, x = s*.14, z = f*.322
      const limb = rig.joint([x,.801,z],body,(p,t,v,a)=>{
        const step = 10*t + s*.7
        p.rotation.x = v*.56*f*cos(step) + .12*sin(PI*a)
        p.position.y = .041 + v*.155*max(0,f*sin(step))
      })
      limb.ell(fur,x,.789,z,front?.09:.104,.205,front?.139:.172,-.31)
      limb.sweep(fur,[[x,.754,z,.082],[x,.547,z+f*.041,.063],[x,.349,z+f*.085-.042,.038],[x,.119,z-.012,.029]],8)
      limb.ell(base,x,.349,z+f*.085-.042,.044,.051,.048,0,0,8)
      limb.sweep(base,[[x,.146,z-.02,.032],[x,.065,z+.005,.035]],7)
      limb.ell(0x362629,x,.043,z+.034,.045,.043,.076,.25,0,8)
    }
  }
  return rig
}

export function roller(kind: 'hedgehog'|'armadillo'|'king') {
  const hog = kind === 'hedgehog', king = kind === 'king'
  const rig = new Rig(hog ? .84 : king ? 2.4 : 1.04)
  const fur = hog ? 0xdda671 : 0xca8c74, dark = hog ? 0x57311d : 0x594438
  const armor = king ? 0x87623b : 0x907f67
  const body = rig.joint([0,.32,0], undefined,(p,t,v,a)=>{
    p.rotation.x = PI*2*(1-a) + .058*sin(12*t)*v
    p.position.y = .32 + .008*cos(t*3.9) + .04*v*abs(sin(12*t)) + sin(a*PI)*.17
  })
  body.ell(dark,0,.361,0,.311,.301,.469,0,0,16)
  if (hog) {
    for (let j=-5;j<=5;j++) for (let i=-5;i<=5;i++) {
      const a = i*.323 + (j%2)*.13, b = j*.234
      const x = sin(a)*cos(b), y = cos(a)*cos(b), z = sin(b)
      body.sweep((i+j)%3 ? 0x8d5737 : 0xbc895d,
        [[x*.248,.336+y*.24,z*.401,.069],[x*.333,.349+y*.337,z*.473,.041],[x*.411,.351+y*.464,z*.591-.13,.001]],5)
    }
  } else {
    for(let i=-3;i<=3;i++) {
      const r = 1-i*i*.037
      body.ell(i%2 ? armor : 0x77634e,0,.366,i*.116,.343*r,.346*r,.099,0,0,14)
      for(let j=-4;j<=4;j++) {
        const a = j*.33
        body.ell(king ? gold : 0xa58a6f, sin(a)*.336*r,.367+cos(a)*.338*r,i*.116,.023,.023,.022,0,0,6)
      }
    }
    body.sweep(armor,[[0,.356,-.36,.076],[0,.183,-.491,.061],[.031,.119,-.624,.042],[.074,.123,-.824,.004]])
  }
  const head = rig.joint([0,.314,.314],body,(p,t,v,a)=>{
    p.rotation.x = .076*cos(t*4.35) + a*.85
    p.position.z = .314 - .22*sin(PI*a)
  })
  head.ell(fur,0,.36,.416,.219,.166,.166,.147,0,12)
  head.sweep(fur, [[0,.344,.406,.178],[0,.316,.519,.137],[0,.257,.658,.058],[0,.258,.694,.042]],12,.73)
  head.ell(black,0,.267,.683,.063,.045,.047)
  if (!hog) head.ell(armor,0,.446,.401,.178,.103,.184)
  if (king) crown(head,.516,.413,.144)
  for (const s of sides) {
    eye(head,s*.127,.366,.533,.046,king ? 0xf9ac35 : 0x9c4a1c)
    head.ell(dark,.153*s,.5,.439,.056,hog?.066:.103,.032,.06,s*-.26)
    head.ell(fur,.153*s,.5,.457,.042,hog?.045:.079,.026,.06,s*-.26)
    for (const f of sides) {
      const x=.175*s,z=.251*f
      const foot=rig.joint([x,.22,z],body,(p,t,v,a)=>{
        p.rotation.x = s*f*.69*cos(12*t)*v
        p.position.y = -.10 + .099*sin(PI*a)
      })
      foot.ell(dark,x,.158,z,.067,.119,.078,.07,0,8)
      foot.ell(fur,x,.06,z+.029,.071,.057,.087,0,0,8)
      for(let i=-1;i<=1;i++) foot.sweep(ivory,[[x+.033*i,.054,z+.062,.019],[x+.034*i,.016,z+.159,.002]],5)
    }
  }
  return rig
}
