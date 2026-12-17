import * as T from 'three'
import { Part, type HeroId, type Point, type Ring, PI, abs, cos, sin, tau, hair, skin, gold } from './model'

function eyes(head: Part, id: HeroId) {
  const pair = new Part(head, 0, 0, 0, 'gloss')
  const h = id === 'hailey' ? .043 : id === 'sheldon' ? .026 : .032
  const brow = id === 'ron' ? .019 : id === 'hailey' ? .009 : .014
  for (const s of [-1, 1]) {
    const x = s * .095
    pair.ball(0xfff0d9, x, 0, .211, .055, h, .022, s * .06, 20)
    pair.ball(0x271512, x * .95, 0, .229, h * .85, h * 1.01, .012, 0, 16)
    pair.ball(id === 'sheldon' ? 0x9b7047 : 0x84462a, x * .95, -.002, .232, h * .72, h * .9, .011)
    pair.ball(0x1b1010, x * .95, .004, .236, h * .58, h * .77, .009)
    pair.ball(0xfffff5, x * .95 - .009, h * .37, .245, .007, .007, .003, 0, 8)
    pair.ball(0xe9bd81, x * .95 + .009, -h * .36, .245, .003, .003, .002, 0, 8)
    pair.path(0x371f1a, [[s*.036,-.001,.223],[s*.06,h*.81,.231],[x,h,.23],
      [s*.13,h*.81,.221],[s*.152,.002,.208],[s*.16,.008,.198]], [.001,.006,.008,.008,.005,0])
    if (id === 'hailey') {
      for (let k = 0; k < 3; k++) pair.path(0x3d1c13, [[s*(.127+.009*k),.035-.008*k,.221],
        [s*(.142+.009*k),.038-.008*k,.22],[s*(.15+.008*k),.049-.009*k,.215]], [.005,.004,0])
    }
    head.path(hair[id], [[s*.032,.068,.228],[s*.067,.078+s*.004,.222],
      [s*.11,.083+s*.006,.213],[s*.148,.072,.194],[s*.172,.055,.162]],
      [brow*.46,brow,brow,brow*.68,0], 9, 14, .67)
    if (id === 'wizard') {
      const lens: Point[] = []
      for (let i = 0; i <= 24; i++) {
        const a = tau * i / 24
        lens.push([x + .076 * sin(a), .004 + .066 * cos(a), .255 - s*.014*sin(a)])
      }
      head.path(0xbb1422, lens, .011, 7, 24)
      head.path(0x7c1a1b, [[s*.169,.01,.24],[s*.195,.018,.2],[s*.249,.032,.045],[s*.248,.012,-.025]], .008)
      head.ball(gold, s*.176,.018,.249,.007)
    }
  }
  if (id === 'wizard') head.path(0xb31724, [[-.025,.023,.263],[0,.03,.267],[.025,.023,.263]], .01)
  return pair
}

function face(head: Part, id: HeroId) {
  const hailey = id === 'hailey', nick = id === 'wizard', sheldon = id === 'sheldon'
  const shade = skin[id]
  const cheek = new T.Color(hailey ? 0xf46154 : 0xd65b42), chin = new T.Color(0x583223)
  const profile: Ring[] = [
    [-.216,.001,.001,.07],[-.21,.058,.083,.081],[-.197,.098,.128,.068],[-.18,.129,.154,.052],
    [-.159,.16,.174,.041],[-.135,.183,.191,.03],[-.112,.203,.202,.022],[-.098,.216,.21,.018],
    [-.079,.229,.216,.013],[-.062,.238,.221,.009],[-.044,.242,.224,.006],[-.03,.245,.225,.002],
    [-.017,.246,.226,0],[0,.247,.227,0],[.023,.248,.229,0],[.042,.25,.232,0],
    [.063,.25,.233,0],[.088,.248,.228,0],[.129,.238,.22,0],[.18,.213,.199,0],
    [.225,.168,.166,0],[.257,.108,.116,0],[.276,.055,.063,0],[.279,.001,.001,0],
  ]
  head.loft(shade, profile, 96, (p, c) => {
    const x = abs(p.x), y = p.y
    if (p.z > .045) {
      const falloff = (dx: number, dy: number) => Math.exp(-dx*dx - dy*dy)
      const socket = falloff((x-.095)/.057,y/.042)
      const blush = falloff((x-.143)/.066,(y+.067)/.048)
      const bridge = falloff(x/.031, (y+.015)/.068)
      const tip = falloff(x/.039, (y+.048)/.025)
      p.z += .013*blush - .013*socket + (hailey ? .015 : .028)*bridge + (nick ? .048 : hailey ? .026 : .033)*tip
      c.lerp(cheek, .43*blush + .24*tip).multiplyScalar(1-.42*socket)
      if (sheldon) {
        const jaw = .5 + (.34*x - y - .151) * 18
        const stache = .56 * falloff(x/.082, (y+.086)/.015)
        c.lerp(chin, Math.min(.91, Math.max(stache, jaw)))
      }
    } else c.multiplyScalar(.72)
    if (y > .09) c.multiplyScalar(.82)
  }, .93)
  for (const s of [-1,1]) {
    head.ball(shade, s*.244,-.049,.006,.05,.071,.038,-s*.33)
    head.ball(0xcd6a48, s*.256,-.046,.035,.026,.044,.011,-s*.33)
    head.ball(shade, s*.242,-.061,.043,.02,.024,.012)
    head.ball(0x934028, s*.021,-.069,hailey ? .242 : .253,.007,.003,.003,-s*.3,8)
    if (hailey) {
      head.ball(gold, s*.251,-.104,.036,.012)
      for (let i=0;i<6;i++) {
        const x = .105 + .027*(i%3) + .007*Math.floor(i/3)
        head.ball(0xc47752, s*x, -.058-.016*Math.floor(i/3)+.006*sin(i*4), .241-.52*x*x/.24, .0028,.0026,.0028,0,6)
      }
    }
  }
  const w = hailey ? .051 : id === 'ron' ? .082 : .067
  const y = hailey ? -.114 : -.121
  if (id === 'jared') {
    head.path(0x562129,[[-w,y+.016,.218],[-.038,y+.002,.222],[0,y,.227],[.042,y+.004,.221],[w,y+.021,.214]],
      [.002,.015,.019,.014,.002],10,20,.55)
    head.loft(0xf8677a,[[-.182,.002,.003,.238],[-.18,.015,.009,.239],[-.169,.027,.013,.242],
      [-.152,.034,.013,.244],[-.136,.036,.015,.237],[-.121,.036,.012,.226],[-.117,.028,.006,.22]],20)
    head.path(0xc43a55,[[0,-.125,.243],[0,-.145,.257],[0,-.163,.257]],[.001,.002,0])
    return
  }
  head.path(0xc4614b, [[-w,y+.012,.215],[0,y-.017,.222],[w,y+.016,.214]], [.002,.012,.002])
  head.path(0x62291e, [[-w,y+.019,.218],[-w*.62,y,.224],[0,y-.005,.226],
    [w*.65,y+.003,.223],[w,y+.023,.216]], [.003,.006,.006,.006,.002])
  if (!hailey && !nick) {
    head.path(0x632822, [[-w,y+.018,.217],[-w*.55,y+.005,.226],[0,y,.229],[w*.55,y+.009,.225],[w,y+.021,.217]],
      [0,.013,.017,.012,0], 8, 15, .35)
    head.path(0xffedd7, [[-w*.89,y+.012,.221],[-w*.55,y+.008,.231],[0,y+.004,.235],[w*.55,y+.011,.231],[w*.91,y+.016,.221]],
      [.001,.007,.009,.007,.001], 8, 15, .38)
  }
}

function beard(head: Part) {
  const palette = [0x9c4119, 0x893417, 0xa74a1a, 0xb3511c, 0x823215]
  head.loft(0x803013, [[-.461,.01,.01,.255],[-.374,.13,.105,.23],[-.248,.207,.164,.158],
    [-.16,.223,.154,.13],[-.097,.198,.106,.101],[-.07,.001,.001,.115]])
  for (let i = -7; i <= 7; i++) {
    const s = i / 7, t = s*s
    const end = -.49 + .25*t + .024*sin(i*4.5)
    head.path(palette[(i+7)%5], [[s*.2,-.101+.056*t,.201-.094*t],[s*.208,-.184+.041*t,.278-.128*t],
      [s*.196+.008*cos(i),-.267+.079*t,.304-.12*t],[s*.16-.01*cos(i),end+.061,.3-.116*t],
      [s*.132+.017*cos(i*3),end,.254-.105*t]], [.031,.039,.035,.025,0], 9, 14)
    head.path(i%2 === 0 ? 0xad511f : 0x793416, [[s*.206,-.17+.041*t,.3-.128*t],[s*.196+.006*cos(i),-.267+.079*t,.335-.12*t],
      [s*.16-.009*cos(i),end+.058,.323-.116*t],[s*.132+.017*cos(i*3),end,.254-.105*t]], [.001,.007,.004,0], 5)
  }
  for (const s of [-1,1]) {
    head.path(0xb6531e, [[0,-.094,.26],[s*.051,-.096,.298],[s*.124,-.128,.267],
      [s*.166,-.117,.235],[s*.185,-.081,.217],[s*.165,-.07,.199]], [.008,.038,.032,.019,.011,0], 12)
    head.path(0xd67b34, [[s*.02,-.081,.302],[s*.06,-.083,.33],[s*.13,-.117,.295],[s*.176,-.096,.235]],
      [0,.006,.006,0])
  }
}

function locks(head: Part, id: HeroId) {
  const hailey = id === 'hailey', ron = id === 'ron', nick = id === 'wizard'
  const colors = {
    ron: [0x201916,0x32221c,0x281b19,0x3b2b24],
    jared: [0xd2a35a,0xf3d284,0xffe9ad,0xe8bb6c],
    hailey: [0x4b2718,0x713319,0x824123,0x62301c],
    sheldon: [0x4e2817,0x62321a,0x744225,0x53291c],
    wizard: [0x893318,0x953911,0xb25421,0x782912]
  }[id]
  head.ball(colors[0], 0,.106,-.061,.265,.197,.226,0,24)
  head.ball(colors[1], 0,-.033,-.124,.248,hailey ? .29 : .161,.162,0,20)
  const n = hailey ? 19 : 24
  for (let i = 0; i <= n; i++) {
    const a = .99 + (tau - 1.98) * i/n
    const point = (r: number, y: number, turn = 0): Point => [r*sin(a+turn), y, r*cos(a+turn)-.026]
    const t = 1 - cos(a)
    const length = (hailey ? .29 : nick ? .14 : .071)*t + .037*sin(i*2.3)
    const wave = sin(i*2.74)
    const nodes = hailey ? [point(.044,.285),point(.208,.205,.16),point(.262,.065),point(.261,-.043,-.08),
      point(.282+.013*wave,-length*.5,.054),point(.27,-length*.77,-.04+.12*wave),point(.253,-length,.061),point(.284,-length-.035,.1)] :
      ron ? [point(.119,.226),point(.236,.185,-.1),point(.262,.042,-.09),point(.243,-length*.62),point(.194,-length-.032,.089)] :
      [point(.067,.256),point(.217,.162,-.167),point(.254,.042,-.1),point(.243,-length*.62),
        point(.265,-length-.032,.089)]
    const radii = hailey ? [.039,.067,.065,.058,.057,.046,.03,0] : [.023,.037,.042,.038,0]
    head.path(colors[i%4],nodes,radii,9)
    const thread:Point[] = nodes.map(([x,y,z],r)=>{
      const offset = radii[r]*(.89+.09*cos(i+r))
      const turn = a+.13*sin(.7*r+i)
      return [x+offset*sin(turn),y-.004,z+offset*cos(turn)]
    })
    head.path(colors[(i+1)%4],thread,[.001,.006,.004,.001],5,(thread.length-1)*3)
  }
  if (ron) {
    // Swept, asymmetric pompadour.
    for(let i=-4;i<=4;i++) {
      const v = i/4
      head.path(colors[(i+4)%4], [[.13*v,.297,-.083],[.16*v,.242-.028*v*v,-.172+.054*v*v],
        [.172*v,.151,-.257+.052*v*v],[.184*v,.084,-.271+.056*v*v]],
        [.016,.038,.034,.001],7)
    }
    for (let i = -4; i <= 4; i++) {
      const v = i / 4
      const wave = cos(i*4.58)
      head.path(colors[(i+4)%4], [[v*.207,.143-.071*v*v,.165-.04*v*v],
        [v*.205-.04,.229-.077*v*v,.182-.061*v*v],[v*.187+.018,.301-.069*v*v+.008*wave,.088],
        [v*.18+.05,.296-.082*v*v,-.064],[v*.177+.02,.213-.054*v*v,-.174],[v*.157,.105,-.25]],
        [.019,.055,.064,.061,.043,0],10,21)
      head.path(colors[(i+5)%4],[[v*.189-.015,.152-.09*v*v,.209-.05*v*v],
        [v*.205-.047,.244-.09*v*v,.225-.061*v*v],[v*.187+.009,.355-.072*v*v+.012*wave,.094],
        [v*.18+.043,.347-.087*v*v,-.063],[v*.185+.028,.242-.065*v*v,-.206],[v*.16,.166,-.252]],
        [0,.009,.008,.008,.006,0],6,20)
    }
  } else if (hailey) {
    for (const s of [-1,1]) for (let i=0;i<4;i++) {
      const v = i*.018
      head.path(colors[i], [[-.051,.295,.056],[-.059+s*.083,.25,.145],
        [s*.141,.143+v,.2-v],[s*.204,.076+v,.156-v],[s*.238,.03+v,.115-v],
        [s*.222,-.069,.104-v],[s*.253,-.123,.125-v],[s*.232,-.196,.105-v]],
        [.044,.059,.047,.038,.032,.024,.013,0],9,25)
      if(i<2) head.path(colors[i+1], [[-.059,.262,.179],[s*.104-.041,.193+v,.237-v],
        [s*.149,.091+v,.214-v],[s*.224,.054,.176-v],[s*.261,.071,.148-v]],
        [.008,.013,.009,.007,0],6,14)
    }
  } else {
    for (let i=-4; i<=4; i++) {
      const t = i/4
      head.path(colors[(i+4)%4],[[t*.175,.191,.172-.07*t*t],
        [t*.178+.02,.162,.195-.056*t*t],[t*.214+.013,.138,.205-.077*t*t],
        [t*.225,.127-.045*t*t-.018*cos(i*3),.221-.08*t*t]],[.03,.038,.029,0],8)
    }
  }
}

function baseballCap(head: Part) {
  const base = 0x39292a, seam = 0x553a31
  head.loft(base,[[.119,.248,.263,-.027],[.125,.286,.289,-.026],[.168,.284,.289,-.025],
    [.218,.276,.269,-.026],[.264,.257,.241,-.026],[.311,.209,.201,-.028],
    [.344,.129,.132,-.029],[.356,.043,.054,-.029],[.359,.001,.001,-.029]],
    40, (p,c,a,r) => {
      p.y += .023*cos(a)*Math.min(1, p.z*p.z*13+.19)
      c.multiplyScalar(1+.072*cos(6*a))
      if (r === 1) c.multiplyScalar(.75)
    })
  head.band(seam,.133,.285,.289,.006,-.026)
  for (let i = 0; i < 6; i++) {
    const a = i*PI/3
    head.path(seam,[[.286*sin(a),.149+.023*cos(a),.289*cos(a)-.026],[.279*sin(a),.21+.023*cos(a),.275*cos(a)-.026],
      [.21*sin(a),.31+.014*cos(a),.205*cos(a)-.026],[.12*sin(a),.345+.006*cos(a),.128*cos(a)-.026],
      [0,.359,-.029]],.0035)
    head.ball(0x1c1617,.249*sin(a+.5),.27+.023*cos(a+.5),.24*cos(a+.5)-.026,.009)
  }
  head.ball(0x523933,0,.36,-.03,.032,.015,.032)
  // Visor with convex crown and a contrasting bound edge.
  head.loft(0x352526, [[.13,.001,.001,.26],[.134,.265,.171,.26],[.148,.268,.175,.26],
    [.156,.26,.169,.26],[.158,.001,.001,.26]], 44,
    (p,c,_a,r) => { p.y += .055 - .69*p.x*p.x - .11*p.z; if (r === 2) c.set(0x976341) }, .8)
  head.path(0x986645,[[-.186,.15,.382],[-.12,.16,.405],[0,.166,.426],[.12,.16,.405],[.186,.15,.382]],.002)
}

function narwhalHat(head: Part) {
  const pink=0xf12591, seam=0xb91569, trim=0xfe4ca5
  // Soft ear flaps share the crown's lower edge. The first few rings
  // roll back under the brim so there's a padded rim around the face.
  const crown:Ring[]=[
    [.147,.26,.267,-.021,0,.61],[.127,.292,.296,-.021],[.13,.312,.313,-.021],
    [.145,.319,.319,-.021],[.163,.313,.315,-.021],[.218,.31,.305,-.025],
    [.262,.291,.284,-.025],[.309,.256,.248,-.026],[.347,.211,.195,-.027],
    [.372,.152,.144,-.029],[.387,.086,.085,-.029],[.392,.001,.001,-.029]
  ]
  const drape=(a:number)=>.246*T.MathUtils.smoothstep(1-cos(a),.28,1.25)
  const fall=[1,1,1,1,.99,.51,.23,.08,0,0,0,0]
  head.loft(pink,crown,64,(p,c,a,r)=>{
    p.y-=drape(a)*fall[r]
    if(r===3)c.setHex(trim)
    c.multiplyScalar(1-.09*cos(6*a))
  })
  // Sewn panel lines.
  for(let i=0;i<6;i++){
    const a=i*PI/3
    const line:Point[]=crown.map(([y,w,d,z=0],r)=>[w*sin(a),y-drape(a)*fall[r],d*cos(a)+z])
    head.path(seam,line.slice(4),.0034,5,21)
  }
  for(const s of [-1,1]){
    // Appliqué eyes follow the curve of the plush. Two white catchlights
    // keep them readable even from the overhead gameplay camera.
    const patch=(color:number,u:number,v:number,w:number,h:number,depth:number)=>{
      head.surface(color,26,10,(p,_c,a,r)=>{
        const t=(r/10-.5)*PI
        const y=.217+v+h*sin(t)
        const theta=s*.85+(u+w*cos(t)*sin(a))/.3
        const radius=.311-2.24*(y-.164)**2+depth+.007*cos(t)*cos(a)
        p.set(radius*sin(theta),y,(radius-.005)*cos(theta)-.025)
      })
    }
    patch(0x1d1428,0,0,.049,.069,.003)
    patch(0xfff8ff,.013,.023,.015,.025,.012)
    patch(0xffd5f9,-.017,-.009,.007,.009,.012)
    // Side fins and the two lobes of the tail at the back of the cap.
    head.path(pink,[[s*.254,-.036,-.086],[s*.292,-.097,-.08],[s*.343,-.151,-.047],
      [s*.351,-.18,-.018]],[.029,.056,.034,.002],12,16,.69)
    head.path(pink,[[0,.114,-.277],[s*.048,.117,-.344],[s*.123,.157,-.38],
      [s*.194,.163,-.379],[s*.221,.15,-.381]],[.025,.058,.056,.026,0],12,16,.62)
  }
  // A satin band and twisting, tapered horn just above the forehead.
  head.ball(0x99e9ed,0,.36,.126,.086,.035,.087,0,24)
  head.surface(pink,24,36,(p,c,a,r)=>{
    const t=r/36, spiral=cos(6*PI*t-a)
    const radius=.073*(1-t)**.7*(1+.1*spiral)
    p.set(radius*sin(a)-.025*t*t,.369+.255*t,(.135+.071*t)+radius*cos(a))
    c.multiplyScalar(.92+.25*spiral)
  })
}

function wizardHat(head: Part) {
  const ruby = 0xc9191f
  const brim = (p:T.Vector3, _c:T.Color, a:number) => {
    p.y += .018*sin(a*2+.5)+.025*cos(a)-.009*cos(4*a)
  }
  head.loft(ruby, [[.119,.001,.001],[.116,.294,.29],[.11,.37,.362],[.115,.418,.39],
    [.127,.427,.4],[.14,.417,.397],[.143,.376,.357],[.151,.284,.276],[.156,.001,.001]],48,brim)
  // Tilt each cross-section toward the trailing point, preserving a
  // continuous fabric surface through the tight bend.
  const crown: Ring[] = [[.123,.311,.304,-.019],[.165,.295,.29,-.018],[.215,.264,.25,-.018],
    [.238,.267,.251,-.022],[.254,.246,.223,-.024,-.006,.66],[.27,.257,.233,-.022,-.008],
    [.323,.227,.213,-.018,-.023],[.376,.197,.182,-.009,-.028],[.392,.203,.187,-.01,-.031],
    [.404,.173,.173,-.014,-.029,.72],[.445,.17,.164,-.026,-.023],[.49,.144,.144,-.048,-.011],
    [.525,.132,.124,-.061,.007],[.552,.117,.114,-.066,.028],[.565,.103,.103,-.07,.053],
    [.573,.094,.09,-.076,.081],[.576,.084,.081,-.08,.111],[.57,.071,.067,-.085,.145],
    [.552,.053,.053,-.089,.186],[.533,.039,.041,-.09,.227],[.52,.028,.03,-.096,.269],
    [.517,.016,.017,-.1,.307],[.519,.009,.008,-.104,.33],[.527,.001,.001,-.107,.35]]
  const angles = [.12,.25,.52,.87,1.2,1.47,1.68,1.88,2.01,1.98,1.78,1.61,1.3,1.08]
  head.loft(ruby,crown,40,(p,c,a,r) => {
    const t = angles[r-10] ?? 0, x = p.x - (crown[r][4] ?? 0)
    const fade = Math.min(1,(crown.length-r-1)*.12)
    const wrinkle = .006*cos(a*4+r*.39)*fade
    p.y += (.02*sin(2*a+r*.6) + .009*cos(a*3))*fade - x*sin(t)
    p.x += .01*sin(a*3+r*.53)*fade - x*(1-cos(t))
    p.z += wrinkle
    c.multiplyScalar(1+12*wrinkle)
  })
  head.loft(0x741827, [[.14,.325,.318,-.017],[.179,.313,.302,-.017],[.215,.297,.284,-.017],[.218,.245,.224,-.017]],
    32,(p,_c,a) => {p.y += .012*cos(a*2)})
  head.band(0x9c3620,.173,.319,.309,.008,-.017)
  head.ball(gold,-.171,.18,.245,.032,.032,.019)
  head.ball(0x227f98,-.171,.18,.262,.019,.019,.011)
}

function headband(head: Part) {
  head.path(0x2c1d3d,[[-.266,.161,0],[-.185,.246,.021],[0,.314,.037],[.185,.246,.021],[.266,.161,0]],.025)
  head.ball(0x8e669c,0,.307,.09,.064,.061,.069)
  for (const s of [-1,1]) {
    head.ball(0x231d34,s*.27,.249,-.012,.135,.142,.078,-s*.28,24)
    // Tiny embroidered bursts on each velvet ear, front and back.
    for (const side of [-1,1]) for (let i=0;i<12;i++) {
      const a = i*tau/12, x = s*.27, y=.249, z=-.012+side*.08
      const r = .071+.019*sin(i*2.3)
      const tint = [gold,0xc47cd9,0xf1695e,0x5698df][i%4]
      head.path(tint,[[x+.019*sin(a),y+.019*cos(a),z],[x+r*.68*sin(a),y+r*.68*cos(a),z-side*.005],
        [x+r*sin(a),y+r*cos(a),z-side*.014]],[.002,.004,.002],5,4)
      head.ball(tint,x+r*sin(a),y+r*cos(a),z-side*.014,.007,.007,.007,0,6)
    }
    head.loft(0xac84da, [[.241,.012,.012,.114,s*.045],[.263,.068,.04,.114,s*.094],
      [.3,.086,.059,.123,s*.103],[.354,.082,.063,.116,s*.117],[.412,.062,.05,.104,s*.134],
      [.444,.038,.038,.087,s*.144],[.451,.009,.009,.087,s*.147]],20,
      (p,c,a,r)=>{c.multiplyScalar(.97+.24*cos(a*3+r*.27))})
    head.path(0x8967b5,[[s*.024,.309,.168],[s*.073,.317,.18],[s*.155,.363,.166]],[.003,.01,0])
    for (const i of [0,1,2,3]) head.ball(0xfce3ff,s*(.095+.047*(i%2)),.352+.037*Math.floor(i/2),.177-.013*Math.floor(i/2),.009)
  }
  head.ball(0x8965b1,0,.321,.14,.055,.057,.06)
  head.ball(0xc6a2f7,0,.329,.161,.044,.046,.052)
}

export function makeHead(chest: Part, id: HeroId) {
  const head = new Part(chest,0,.81,.021)
  face(head,id)
  const pair = eyes(head,id)
  locks(head,id)
  if (id === 'jared') {
    head.scale.set(.94,1.035,1)
    narwhalHat(head)
  }
  if (id === 'sheldon') baseballCap(head)
  if (id === 'wizard') {
    beard(head)
    wizardHat(head)
  }
  if (id === 'hailey') headband(head)
  return (time:number, run:number, twist:number, dash:number) => {
    const blink = (time + (id.length*.71)) % 4.2
    pair.scale.y = T.MathUtils.clamp(abs(blink-3.7)*13,.045,1)
    head.rotation.x = -.058 + .026 * sin(2.9*time) - run*.045 - dash*.12
    head.rotation.y = -twist*.85 + .093*sin(time*1.37)*(1-run)
    head.rotation.z = .025*cos(time*1.72)*(1-run)
  }
}
