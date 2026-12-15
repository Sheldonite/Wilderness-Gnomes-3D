import { black, eye, gold, ivory, Rig, sides } from './rig'
const { sin, cos, PI } = Math

export function tobias() {
  const rig = new Rig()
  const navy = 0x1c3652, blue = 0x325f94, yellow = 0xffc346
  const trunk = rig.joint([0,.237,0],undefined,(p,t,v,a)=>{
    p.position.y = .237 + .038*sin(4.2*t)
    p.rotation.x = .076*cos(4.2*t) - .19*sin(PI*2*a)
    p.rotation.y = .111*cos(10*t) * (1+v*.45)
    p.rotation.z = .089*sin(6*t) + .21*sin(PI*a)
  })
  const scales = (x: number,y: number,z: number) => {
    const strip = y-.237 + .021*sin(8*z) + .004*sin(x*184+y*206)
    return strip > .116 ? navy : strip > .033 ? blue : strip > .001 ? 0x5897be : strip > -.036 ? 0x9ec8de : 0xdceafb
  }
  trunk.sweep(scales, [
    [0,.241,-.38,.036],[0,.241,-.314,.054],[0,.234,-.25,.082],[0,.237,-.171,.113],
    [0,.237,-.083,.134],[0,.237,.057,.141],[0,.237,.151,.129],[0,.245,.261,.097],
    [0,.249,.337,.062],[0,.245,.401,.026],[0,.241,.427,0],
  ],24,1.34)
  trunk.sweep(yellow,[[0,.378,.059,.112],[0,.446,.004,.062],[0,.643,-.129,0]],9,.116,1,[0,0,1])
  trunk.sweep(blue,[[0,.377,.035,.094],[0,.442,-.016,.056],[0,.589,-.113,0]],8,.17,1,[0,0,1])
  for(const s of sides) {
    trunk.ell(ivory,s*.077,.266,.29,.029,.046,.047)
    eye(trunk,.088*s,.266,.309,.031,0x72b4db,false,.82)
    trunk.sweep(navy,[[.078*s,.24,.289,.004],[.052*s,.237,.362,.006],[0,.242,.423,.002]],5)
    trunk.sweep(navy,[[.071*s,.344,.207,.003],[.108*s,.266,.236,.008],[.118*s,.191,.189,.007],
      [.103*s,.154,.142,.003]],6)
    trunk.sweep(navy,[[s*.105,.216,.17,.061],[s*.168,.172,.079,.067],[s*.236,.102,-.048,.002]],10,.26,1,[0,1,0])
    for(let i=0;i<5;i++){
      const y=.237+s*(.133-i*.016), z=-.178-.041*i
      trunk.sweep(yellow,[[0,y,z,.028],[0,y+.039*s,z-.037,0]],5,.36,1,[0,0,1])
    }
  }
  const tail=rig.joint([0,.241,-.297],trunk,(p,t,v,a)=>{
    p.rotation.y = .54*sin(10*t-.53) + .29*(v+a)*sin(20*t)
  })
  tail.sweep(blue, [[0,.241,-.309,.047],[0,.241,-.388,.031],[0,.241,-.461,.014]])
  for(const s of sides) {
    tail.sweep(navy,[[0,.241,-.41,.048],[0,.241+.091*s,-.47,.056],[0,.241+.219*s,-.603,0]],10,.29,1,[0,0,1])
    tail.sweep(blue,[[0,.241,-.404,.033],[0,.241+.081*s,-.466,.041],[0,.241+.191*s,-.581,0]],10,.47,1,[0,0,1])
  }
  return rig
}

export function oven() {
  const rig = new Rig()
  const iron = 0x413d40, smoke = 0x211d20, steel = 0xb1a79a, bronze = 0xae6739, coal = 0x140e0d
  const shell = rig.joint([0,1.172,0],undefined,(p,t,v,a)=>{
    p.position.y = 1.172 + .054*v*Math.abs(sin(7*t)) + .07*sin(PI*a)
    p.rotation.z = .051*sin(7*t)*v
    p.rotation.x = .024*cos(3*t) + .18*sin(2*PI*a)
  },true)
  shell.box(iron,[0,1.21,0],[1.607,1.564,1.245],.087)
  shell.box(steel,[0,1.811,.625],[1.563,.33,.107],.04)
  shell.box(smoke,[0,1.822,.689],[.469,.201,.034])
  shell.box(0xea5022,[0,1.83,.716],[.121,.017,.013],.004,3)
  shell.box(coal,[0,1.053,.627],[1.426,1.129,.075])
  shell.box(0xf74d10,[0,1.04,.67],[1.21,.72,.046],.018,1.9)
  shell.box(0xff8a19,[0,1.07,.695],[1.124,.609,.021],.019,2.9)
  shell.box(smoke,[0,.47,0],[1.67,.113,1.283])
  shell.box(smoke,[0,1.994,0],[1.676,.104,1.289])
  for (const s of sides) {
    shell.ell(black,.223*s,1.107,.716,.165,.069,.026,0,s*.38)
    shell.ell(0xffdf46,.209*s,1.111,.746,.071,.026,.012,0,s*.38,10,4)
    shell.ell(black,.15*s,.943,.71,.178,.052,.017,0,s*.23)
    for(let i=0;i<2;i++){
      const x=s*(.377+i*.233)
      shell.sweep(smoke, [[x,1.815,.661,.105],[x,1.815,.765,.09]],16)
      shell.sweep(steel, [[x,1.815,.758,.081],[x,1.815,.784,.079]],16)
      shell.box(coal,[x,1.858,.793],[.018,.066,.023])
    }
    for(let i=0;i<5;i++) shell.box(smoke,[s*.805,1.423+i*.081,0],[.029,.043,.688])
    for(const f of sides){
      shell.sweep(bronze, [[s*.38,2.049,f*.289,.241],[s*.38,2.098,f*.289,.247]],16)
      shell.sweep(0xed5925, [[s*.38,2.102,f*.289,.201],[s*.38,2.104,f*.289,.213]],16,1,3)
      const blaze = rig.joint([s*.38,2.08,f*.289],shell,(p,t,v,a)=>{
        const phase=t*12+s+f*2
        p.scale.y = .77+.28*sin(phase)+.15*cos(phase*2.21)+a*.77
        p.rotation.z = .163*sin(phase*.64)
        p.rotation.x = .184*cos(phase*.81) - v*.26
      })
      for(let i=0;i<8;i++) {
        const w=i*PI/4, x=s*.38 + .141*sin(w), z=f*.289+.131*cos(w)
        blaze.sweep(i%2 ? 0xff6817 : 0xf53e0d,[[x,2.069,z,.077],[x-.028,2.236,z,.081],
          [x+.026,2.321,z-.017,.042],[x-.013,2.422+.104*sin(5*i),z-.061,0]],6,1,2.5)
      }
      blaze.sweep(0xffae24,[[s*.38,2.063,f*.289,.16],[s*.33,2.371,f*.27,.119],[s*.405,2.548,f*.268,.059],
        [s*.345,2.768,f*.191,0]],8,1,3.4)
      for(let i=0;i<6;i++) blaze.ell(gold,s*.38+.2*cos(i),2.54+.06*i,f*.289+.223*sin(i),.017,.034,.016,0,0,6,3)
    }
    const arm = rig.joint([s*.835,1.036,0],shell,(p,t,v,a)=>{
      p.rotation.x = s*.46*cos(7*t)*v - 1.35*sin(PI*a)
      p.rotation.z = s*.18*sin(3*t)
    },true)
    arm.sweep(bronze,[[s*.746,1.036,0,.123],[s*1.028,.853,.069,.091],[s*1.14,.564,.169,.086]])
    arm.ell(iron,s*.811,1.036,0,.157)
    arm.ell(iron,s*1.044,.838,.069,.129)
    arm.ell(iron,s*1.143,.578,.17,.145)
    for(let i=-1;i<=1;i++){
      const z=.184+.092*i
      arm.sweep(bronze,[[s*1.148,.561,z,.044],[s*1.219,.441,z,.037],[s*1.181,.34,z,.031],[s*1.143,.323,z,0]],6)
    }
    const leg = rig.joint([s*.49,.434,0],shell,(p,t,v)=>{
      p.rotation.x = s*.49*cos(7*t)*v
      p.position.y = -.738 + Math.max(0,s*sin(7*t))*v*.113
    },true)
    leg.sweep(steel,[[s*.49,.414,0,.104],[s*.501,.152,.032,.091]])
    leg.ell(bronze,s*.503,.277,0,.156)
    leg.box(iron,[s*.512,.104,.038],[.366,.194,.443],.042)
    for(let i=-1;i<=1;i++) leg.ell(bronze,s*.512+i*.102,.074,.247,.057,.073,.094)
  }
  const door = rig.joint([0,.501,.762],shell,(p,t,v,a)=>{p.rotation.x = 1.561*sin(PI*a)},true)
  for (const s of sides) {
    door.box(steel,[s*.658,1.06,.759],[.149,1.061,.121])
    door.box(steel,[0,1.06+s*.445,.759],[1.328,.162,.126])
    door.box(smoke,[s*.531,1.499,.859],[.083,.097,.176])
    door.ell(bronze,s*.536,.583,.82,.051,.049,.051)
  }
  door.box(iron,[0,1.497,.943],[1.223,.086,.081])
  for(let i=-2;i<=2;i++) door.box(smoke,[0,1.056+.149*i,.781],[1.233,.031,.058])
  return rig
}
