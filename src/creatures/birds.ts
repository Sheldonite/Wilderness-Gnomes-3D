import { Rig, black, crown, eye, gold, ivory, sides } from './rig'

const { sin, cos, PI } = Math

export function buzzard(kind: 'frankie'|'kingFrankie'|'buzzard') {
  const king = kind === 'kingFrankie', companion = kind === 'frankie'
  const rig = new Rig(king ? 2.67 : companion ? .93 : 1.17, true)
  const umber = companion ? 0x292631 : 0x613b28
  const mantle = companion ? 0x483733 : 0x8c5733
  const dark = companion ? 0x1a1c26 : 0x362529
  const rate = king ? 6 : companion ? 10 : 8
  const trunk = rig.joint([0,.158,0],undefined,(p,t,v,a)=>{
    p.position.y = .158 + .029*sin(4*t) - .034*sin(rate*t)
    p.rotation.x = -.082 + .058*cos(rate*t) + .4*sin(PI*a)
    p.rotation.z = .068*cos(3*t) + a*.106
    p.rotation.y = .064*sin(2.7*t)*(1-v)
  })
  trunk.ell(umber,0,.167,0,.149,.142,.313,.01,0,16)
  trunk.ell(mantle,0,.18,.176,.142,.13,.167,-.15,0,14)
  trunk.ell(umber,0,.112,.167,.11,.086,.158,-.14)
  for(let i=-4;i<=4;i++) {
    const n = i/4
    trunk.sweep(i%2 ? dark : umber,[
      [n*.071,.154,-.156,.018],[n*.133,.164,-.352,.039],[n*.181,.18,-.504+n*n*.051,.036],
      [n*.181,.182,-.534+n*n*.051,0],
    ],7,.25)
  }
  const head = rig.joint([0,.227,.231],trunk,(p,t,v,a)=>{
    p.rotation.x = .07+.055*sin(4.3*t)-.21*a
    p.rotation.y = .28*sin(2.36*t)*(1-v)
  })
  head.ell(mantle,0,.224,.312,.112,.106,.139,.05,0,16)
  head.sweep(companion ? 0xecd0a2 : gold, [
    [0,.216,.389,.067],[0,.22,.464,.054],[0,.208,.496,.036],[0,.167,.508,.018],[0,.148,.503,0],
  ],10)
  head.sweep(0x241f26,[[0,.192,.424,.038],[0,.18,.474,.026],[0,.179,.5,0]],8,.49)
  for(const s of sides) {
    head.ell(dark,s*.075,.238,.378,.035,.039,.034,.06,-s*.21)
    eye(head,s*.087,.24,.401,.028,0xf3b64c,false,.86)
    head.ell(0xae7746,s*.076,.269,.389,.036,.011,.039,.1,s*.35)
    head.ell(dark,s*.038,.222,.465,.011,.005,.015,0,0,7)
    for(let i = 0;i<4;i++){
      trunk.sweep(i%2 ? dark : umber,[
        [s*.085,.219+i*.016,.162,.024],[s*.123,.214+i*.017,.109,.029],[s*.146,.187+i*.017,.036,.001],
      ],6,.25)
    }
    trunk.ell(dark,s*.074,.088,-.138,.06,.061,.118,.28)
    trunk.sweep(gold,[[s*.084,.099,-.166,.025],[s*.099,.06,-.238,.021],[s*.089,.058,-.29,.02]],6)
    for(let i=-1;i<=1;i++) trunk.sweep(0xc88b37, [
      [s*.089,.058,-.29,.012],[s*.095+.016*i,.054,-.335,.009],[s*.09+.018*i,.027,-.339,.005],
      [s*.089+.018*i,.016,-.317,0],
    ],5)
    // The elbow leads the primaries. A lag on the wrist keeps the outer
    // feathers bent upwards as the bird pushes the inner wing down.
    const upper = rig.joint([s*.093,.204,.104],trunk,(p,t,v,a)=>{
      p.rotation.z = s * (.11 + (.55+.21*v)*sin(t*rate)) * (1-.95*a)
      p.rotation.y = s * (.052*sin(t*rate)+.71*a)
    })
    upper.sweep(umber, [
      [s*.06,.19,.037,.138],[s*.232,.208,.015,.204],[s*.418,.205,.074,.21],[s*.51,.211,.098,.151],
    ],12,.22,1,[0,0,1])
    for(let i=0;i<7;i++) {
      const x=.122+.051*i
      upper.sweep(i%2 ? umber : dark,[[s*x,.205,.08,.035],[s*(x+.038),.197,-.067,.051],
        [s*(x+.086),.184,-.239,.039],[s*(x+.106),.19,-.279+.01*i,.001]],6,.38)
      upper.sweep(i%2 ? umber : mantle,[[s*x,.241,.108,.029],[s*(x+.026),.249,.011,.045],
        [s*(x+.089),.223,-.13+.004*i,0]],6,.3)
    }
    const wrist = rig.joint([s*.427,.211,.085],upper,(p,t,v,a)=>{
      p.rotation.z = s * (.42*sin(t*rate-1.43) - .068 - a*.27)
      p.rotation.y = s * (.052+.15*v+a*.23)
    })
    wrist.sweep(umber, [
      [s*.395,.209,.064,.16],[s*.568,.207,.087,.167],[s*.711,.21,.063,.105],[s*.804,.194,.021,.026],
    ],9,.19,1,[0,0,1])
    for(let i=0;i<9;i++) {
      const f=i/8, x=.544+.474*sin(f*1.39), z=-.24+.37*f*f
      const rootX = .411+.171*f, rootZ = -.043+.237*f
      wrist.sweep(i%2 ? dark : umber, [
        [s*rootX,.202,rootZ,.038],[s*(x*.49+rootX*.51),.208,z*.52+rootZ*.48,.046],
        [s*(x-.073),.189,z+.012,.033],[s*x,.199,z,0],
      ],7,.26,1,[0,0,1])
      wrist.sweep(i%2 ? umber : mantle,[
        [s*rootX,.225,rootZ,.028],[s*(rootX+.093),.239,rootZ-.02,.031],
        [s*(x*.53+rootX*.47),.224,z*.53+rootZ*.47,.001],
      ],6,.3,1,[0,0,1])
    }
  }
  if (king) crown(head,.304,.307,.096)
  return rig
}

export function siltbeak() {
  const rig = new Rig(1.09,true)
  const blue = 0x3c4065, slate = 0x60628a, navy = 0x2f2948, cream = 0xffdfad
  const body = rig.joint([0,1.38,0],undefined,(p,t,v,a)=>{
    p.position.y = 1.38 + .018*sin(3*t) + .05*v*Math.abs(sin(7*t)) - .136*sin(PI*a)
    p.rotation.x = -.04 + .049*v*cos(7*t) + .33*sin(PI*a)
  })
  body.ell(cream,0,1.411,0,.331,.364,.653,-.52,0,18)
  body.ell(blue,0,1.539,-.174,.321,.356,.615,-.56,0,16)
  for(const s of sides) {
    const leg = rig.joint([s*.168,1.187,-.013],body,(p,t,v,a)=>{
      p.rotation.x = s*.335*v*cos(7*t) - .27*sin(PI*a)
      p.position.y = -.193 + Math.max(0,s*sin(7*t))*.18*v + .173*sin(PI*a)
    })
    const x=s*.168
    leg.sweep(0x905438,[[x,1.227,-.016,.074],[x,.935,-.046,.049],[x,.72,-.137,.041],
      [x,.61,-.151,.045],[x,.115,.041,.041],[x,.069,.064,.051]])
    leg.ell(0x77412f,x,.611,-.155,.054,.062,.06)
    for(let i=-1;i<=1;i++) {
      leg.sweep(0xb16f3d,[[x,.065,.06,.041],[x+.074*i,.045,.213,.024],[x+.139*i,.034,.357-.06*Math.abs(i),.017]])
      leg.sweep(navy,[[x+.139*i,.034,.357-.06*Math.abs(i),.018],[x+.151*i,.008,.391-.06*Math.abs(i),0]],6)
    }
    leg.sweep(0x88512f,[[x,.061,.061,.026],[x,.042,-.09,.018],[x,.008,-.118,0]],6)
    const wing = rig.joint([s*.207,1.59,.175],body,(p,t,v,a)=>{
      p.rotation.z = s*(.038*sin(4*t)+.64*sin(PI*a))
      p.rotation.y = -s*(.05+.03*v+.75*sin(PI*a))
    })
    wing.ell(blue,s*.227,1.496,-.182,.194,.307,.589,-.573,0,16)
    for(let j=0;j<3;j++) for(let i=0;i<6;i++){
      const y=1.406+.062*i +.058*j
      const z=.072-.063*i +.086*j
      const ax=.344+.042*sin(.63*i)+j*.027
      const size=1-.24*j
      wing.sweep(j === 2 ? slate : (i+j)%2 ? blue : navy,[
        [s*(ax-.073),y,z,.103],[s*ax,y-.194*size,z-.292*size,.137],
        [s*(ax-.014),y-.379*size,z-.614*size,.102],[s*(ax-.021),y-.53*size,z-.782*size,.001],
      ],9,.31,1,[0,1,0])
    }
  }
  const neck = rig.joint([0,1.613,.311],body,(p,t,v,a)=>{
    p.rotation.x = .062*cos(2.8*t) + .829*sin(PI*a)
    p.rotation.y = .123*sin(2.1*t)*(1-v)
  })
  neck.sweep(cream,[
    [0,1.47,.263,.268],[0,1.751,.411,.208],[0,1.968,.462,.147],[0,2.089,.411,.135],
    [0,2.194,.266,.116],[0,2.293,.176,.114],[0,2.387,.178,.109],[0,2.471,.262,.114],[0,2.475,.412,.146],
  ],16)
  neck.ell(cream,0,2.477,.442,.161,.15,.303,.025,0,16)
  neck.sweep(0xd58b3d,[[0,2.476,.579,.097],[0,2.457,.692,.079],[0,2.373,1.281,0]],10)
  neck.sweep(0x633428,[[0,2.439,.595,.096],[0,2.431,.728,.076],[0,2.373,1.281,.001]],8,.11)
  for(const s of sides) {
    neck.sweep(blue,[[s*.137,2.491,.6,.013],[s*.137,2.523,.462,.052],[s*.108,2.569,.258,.051],
      [s*.119,2.569,.107,.03],[s*.183,2.549,-.099,.001]],8,.74)
    eye(neck,s*.153,2.493,.527,.046,0xf99a31,false,1.1)
    neck.ell(cream,s*.114,2.554,.51,.039,.029,.097,.328,-s*.038)
    for(let i=0;i<2;i++) {
      neck.sweep(i ? blue : navy, [[s*.072,2.566,.382,.05],[s*.099,2.612,.202,.045],
        [s*(.153+.038*i),2.642+i*.064,.022,.033],[s*.182,2.634+i*.046,-.177-i*.088,.027],
        [s*.223,2.525+i*.076,-.406-i*.147,.001]],8,.62)
    }
    body.sweep(0x58382c,[[0,1.893,.194,.018],[s*.222,1.811,.423,.018],[s*.176,1.604,.594,.018],
      [0,1.509,.66,.018]],8)
  }
  const lamp = rig.joint([0,1.511,.674],body,(p,t,v,a)=>{
    p.rotation.z = .112*cos(3.44*t)+.14*sin(7*t)*v
    p.rotation.x = -.11-.09*cos(3.85*t) - .33*sin(a*PI)
  },true)
  lamp.sweep(0x6f4628,[[0,1.522,.674,.028],[0,1.439,.674,.043],[0,1.407,.674,.12]],12)
  lamp.sweep(gold,[[0,1.412,.674,.123],[0,1.384,.674,.126]],12)
  lamp.sweep(0xffad32,[[0,1.389,.674,.083],[0,1.227,.674,.083]],12,1,4)
  lamp.ell(ivory,0,1.311,.67,.086,.072,.091,0,0,12,5)
  lamp.sweep(0x81512c,[[0,1.213,.674,.131],[0,1.246,.674,.117]],12)
  for(let i=0;i<5;i++) {
    const a=i*PI*2/5, x=sin(a)*.099, z=.674+cos(a)*.099
    lamp.sweep(0x573927,[[x,1.239,z,.012],[x,1.408,z,.012]],6)
  }
  return rig
}
