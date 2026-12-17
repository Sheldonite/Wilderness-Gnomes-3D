import { Part, type HeroId, type Ring, type Point, sin, cos, tau, skin, festival, bronze, gold, ivory } from './model'

export const jacket = { wizard: 0x596d26, ron: 0x124640, sheldon: 0x3d3439, hailey: 0x324876, jared: 0x892943 }
export const pants = { wizard: 0x23364b, ron: 0x65253c, sheldon: 0x27242d, hailey: 0x453436, jared: 0x253451 }

function trailPack(chest: Part) {
  const leather = 0x995126, trim = 0x65321f
  // Satchel, fold-over flap and lower pocket.
  chest.loft(leather, [[.013,.04,.059,-.232],[.02,.148,.09,-.232],[.052,.182,.104,-.233],
    [.37,.184,.099,-.226],[.441,.153,.087,-.23],[.456,.041,.051,-.224]],24,undefined,.49)
  chest.loft(0xc57831, [[.231,.079,.013,-.334],[.245,.17,.023,-.344],[.268,.191,.031,-.34],
    [.413,.181,.044,-.321],[.452,.148,.051,-.286],[.461,.08,.06,-.24]],24,undefined,.52)
  chest.loft(0x513452, [[.043,.09,.015,-.34],[.054,.13,.035,-.354],[.202,.13,.029,-.353],
    [.229,.114,.022,-.342]],20,undefined,.55)
  for (const s of [-1,1]) {
    chest.path(trim,[[s*.102,.448,-.276],[s*.109,.392,-.37],[s*.108,.256,-.371],
      [s*.095,.139,-.376],[s*.094,.051,-.385],[s*.074,.03,-.365]],.022,8,16,.6)
    chest.ball(gold,s*.107,.25,-.385,.031,.027,.012)
    chest.ball(trim,s*.107,.25,-.397,.018,.012,.005)
    chest.ball(gold,s*.108,.184,-.391,.008)
    // Over-shoulder strap with brass rivets.
    chest.path(leather,[[s*.136,.354,-.267],[s*.136,.545,-.13],[s*.147,.556,.034],[s*.152,.472,.115],
      [s*.165,.33,.144],[s*.17,.14,.139],[s*.197,.067,.093],[s*.196,.058,-.125],[s*.14,.067,-.26]],.032,10,30,.67)
    for (let i=0;i<3;i++) chest.ball(gold,s*(.156+i*.004),.448-.041*i,.152+i*.006,.008)
    chest.ball(gold,s*.166,.299,.166,.022,.019,.009)
    chest.ball(trim,s*.166,.3,.173,.013,.011,.004)
  }
  chest.ball(gold,0,.143,-.376,.066,.066,.022)
  chest.ball(0x203458,0,.143,-.385,.058,.058,.019)
  for(let i=0;i<8;i++) {
    const a = tau*i/8
    chest.path(i%2 ? 0xad7336 : gold,[[0,.143,-.406],[.054*sin(a),.143+.054*cos(a),-.398]], [.012,.001])
  }
  chest.ball(0x66bfd2,0,.143,-.406,.014)
  // Side flask clipped under the arm.
  chest.loft(0x327eb3,[[.063,.015,.015,-.227,.213],[.079,.061,.06,-.227,.213],
    [.254,.058,.058,-.227,.213],[.28,.031,.031,-.227,.213],[.304,.03,.03,-.227,.213]])
  chest.ball(0xc7d5dd,.213,.303,-.227,.038,.025,.038)
  for (const y of [.104,.216,.24]) chest.band(y===.104 ? bronze : gold,y,.059,.059,.008,-.227,.213)
}

function emblem(chest: Part) {
  const color = 0xf7deab
  const at = (x:number,y:number):Point => [x,.26+y,.19-x*x*1.75-y*.048]
  const circle:Point[] = []
  for(let i=0;i<=32;i++) circle.push(at(.102*sin(tau*i/32),.102*cos(tau*i/32)))
  chest.path(color,circle,.006,5,32)
  for(let i=0;i<12;i++) {
    const x=sin(tau*i/12), y=cos(tau*i/12)
    chest.path(color,[at(.086*x,.086*y),at(.13*x,.13*y)],.006,5,2)
  }
  chest.path(color,[at(-.08,-.014),at(-.065,.012),at(-.062,.041),at(0,.057),at(.062,.041),at(.065,.012),at(.08,-.014)],.006)
  chest.path(color,[at(-.076,-.012),at(0,.013),at(.076,-.012)],.006)
  chest.path(color,[at(0,-.057),at(0,.028)],.008)
  for(const s of [-1,1]) chest.ball(color,...at(s*.034,-.025),.013)
}

function forestPrint(chest: Part) {
  // Sheldon's three evergreens on charcoal jersey.
  for (const t of [-1,0,1]) {
    const x = t*.069
    const at = (w:number,h:number):Point => [x+w,h,.187-1.8*(x+w)*(x+w)-.049*(h-.24)]
    const top = .408 - .043*t*t
    chest.path(0x363542,[at(0,.1),at(0,top)], [.006,.004], 5)
    for (let i=0;i<10;i++) {
      const y = top - i*.021
      for (const s of [-1,1]) {
        const spread=s*(.01+i*.004)
        chest.path(t ? 0x535359 : 0x363542,[at(0,y),at(spread*.41,y-.021),at(spread,y-.033)],
          [.003,.009,.001],5,4)
      }
    }
  }
  chest.path(0x43404b,[[-.109,.1,.169],[-.059,.093,.182],[.036,.095,.19],[.102,.109,.171]],.005)
}

function openCoat(chest: Part, ron: boolean) {
  const color = ron ? jacket.ron : jacket.sheldon
  const cord = ron ? 0x1e2332 : 0x282229
  const rows: Ring[] = [
    [-.011,.247,.181,-.006,0,.61],[.007,.25,.185,-.006],[.052,.239,.182,-.004],
    [.12,.235,.189],[.167,.234,.193],[.214,.226,.192],[.274,.23,.19],[.373,.24,.178],
    [.456,.253,.17],[.518,.252,.148],[.56,.195,.125],[.585,.145,.116],[.609,.114,.105]
  ]
  chest.loft(color,rows,32,(p,c,a,r) => {
    const crease = .007*cos(9*a+sin(1.1*r))+.004*sin(17*a-1.7*r)
    p.z += crease
    p.x += crease*sin(a)
    if (ron) {
      // The coat drapes outside the sash and ballooned trousers.
      p.x *= 1.02 + .15*Math.max(0,1-r/6)
      p.z *= 1.06 + .18*Math.max(0,1-r/7)
    }
    c.multiplyScalar(1+12*crease)
    if (ron && r < 6) p.y -= .103*(1-r/6)*(.6-.4*cos(a))
  },.89,ron ? .76 : .54)
  for (const s of [-1,1]) {
    const x = ron ? .165 : .123
    const seam:Point[] = [[s*x,ron ? -.032 : -.011,.151],[s*x,.162,.17],[s*x,.32,.171],
      [s*x,.453,.151],[s*(x-.005),.518,.129],[s*.105,.59,.082],[s*.118,.606,-.043]]
    chest.path(cord,seam,ron ? .03 : .024,9,21,.65)
    if (ron) {
      for(let i=0;i<7;i++) {
        chest.ball(festival[i%6],s*.173,.081+i*.066,.187-i*i*.001,.017,.022,.018)
        chest.ball(gold,s*.219,.044+i*.065,.1,.009)
      }
      for(let i=0; i<8;i++) {
        const x = s*(.175+.009*i), z = .081-.023*i
        chest.path(festival[i%6],[[x,.546,z],[s*.273,.556,z-.02],[s*.314,.49,z-.04],
          [s*(.314+.019*cos(i)),.403+.041*sin(i),z-.065]], [.009,.014,.012,.003],7,9)
        chest.ball(gold,x,.563,z,.014)
      }
      chest.path(ivory,[[0,.39,.18],[s*.086,.485,.145],[s*.124,.55,.12],[s*.118,.601,-.05]], [.01,.035,.028,.013],9,14,.6)
    } else {
      const edge:Point[] = seam.map(([u,y,z]) => [u-.014*s,y,z+.012])
      chest.path(0x81726a,edge,.006,6,17)
      chest.path(0x17161b,[[s*.122,.572,.13],[s*.131,.458,.165],[s*.122,.362,.182]],.005)
      chest.ball(0x7e736b,s*.122,.358,.182,.008,.017,.009)
      chest.path(0x30282c,[[s*.154,.112,.15],[s*.181,.157,.131],[s*.2,.227,.108]],.013)
    }
  }
  if (ron) {
    chest.loft(0x472040,[[.081,.239,.19],[.091,.242,.19],[.147,.234,.19],[.181,.236,.192]],32,
      (p,_c,a,r)=>{p.y+=.013*sin(a+r*.26)})
    for (let i=0;i<4;i++) chest.band([0xaa2934,0x254d77,0xc28b3d,0x851d40][i],.091+i*.023,.24,.194,.008,0,0,.011*cos(i))
    for (let i=0;i<3;i++) chest.path(festival[i], [[-.121,.134,.165],[-.18,.065,.149],[-.234,-.082,.148+i*.016],
      [-.215,-.169+.022*i,.166+i*.021]], [.013,.019,.021,.009], 7, 12, .6)
  } else {
    chest.loft(cord,[[.187,.052,.037,-.186],[.231,.13,.069,-.191],[.335,.18,.087,-.184],[.461,.192,.105,-.175],
      [.513,.184,.099,-.164],[.562,.143,.056,-.152]],24,(p,_c,a,r)=>{p.z+=.009*sin(7*a+r)})
    chest.path(0x443a41,[[-.134,.569,.114],[-.185,.574,-.07],[-.178,.495,-.209],[0,.403,-.268],
      [.178,.495,-.209],[.185,.574,-.07],[.134,.569,.114]],.045,10,24)
    chest.path(0x51444a,[[0,.409,-.275],[.008,.312,-.273],[0,.198,-.224]],.008)
  }
}

function hoodie(chest: Part) {
  const berry=jacket.jared, rib=0x5d1c32, hem=0xa13c52
  // Folded hood with a raised edge, framing the striped undershirt.
  chest.loft(berry,[[.248,.048,.041,-.183],[.291,.135,.073,-.175],[.37,.185,.096,-.173],
    [.457,.205,.113,-.163],[.526,.191,.106,-.148],[.576,.151,.078,-.117],[.581,.11,.06,-.089]],
    28,(p,c,a,r)=>{
      const fold=.009*sin(7*a+r*.72)
      p.z+=fold
      c.multiplyScalar(.84+fold*16)
    })
  chest.path(rib,[[0,.263,-.215],[.012,.322,-.259],[0,.415,-.275]],.006)
  chest.path(0x394f79,[[-.125,.556,.086],[-.083,.525,.141],[0,.492,.169],
    [.083,.525,.141],[.125,.556,.086]],.046,10,18,.56)
  for(const [y,color] of [[.486,ivory],[.497,0xcd3645]]) {
    chest.path(color,[[-.086,y+.026,.17],[0,y,.196],[.086,y+.026,.17]],.005)
  }
  for(const s of [-1,1]) {
    const edge:Point[]=[[-s*.019,.423,.19],[s*.088,.489,.169],[s*.168,.551,.086],
      [s*.202,.543,-.024],[s*.18,.509,-.175],[s*.118,.445,-.242],[-s*.018,.408,-.264]]
    chest.path(berry,edge,[.021,.035,.051,.062,.061,.048,.042],12,25)
    chest.path(hem,edge.map(([x,y,z])=>[x,y+.018,z*1.15]),.007,6,23)
    chest.ball(0x32212b,s*.098,.488,.193,.014,.014,.007)
    const end=s>0?.276:.328
    chest.path(0x241a26,[[s*.098,.49,.196],[s*.092,.457,.209],[s*.094,.38,.185],[s*.083,end,.196]],.006)
    chest.ball(0xbaa287,s*.083,end,.196,.007,.017,.007)
  }
  // Kangaroo pocket and ribbed waistband.
  chest.loft(berry,[[.061,.14,.025,.135],[.088,.165,.046,.14],[.131,.15,.042,.149],
    [.177,.114,.035,.16],[.229,.096,.026,.17],[.238,.084,.024,.168]],24,undefined,.65)
  for(const s of [-1,1]){
    chest.path(rib,[[s*.093,.231,.18],[s*.108,.183,.178],[s*.15,.132,.155],[s*.161,.104,.145]],.01)
    chest.path(hem,[[s*.089,.228,.184],[s*.103,.182,.183],[s*.144,.13,.166],[s*.154,.106,.164]],.006)
  }
  chest.loft(rib,[[.003,.216,.174],[.016,.225,.18],[.049,.226,.181],[.059,.221,.175]],56,
    (_p,c,a)=>c.multiplyScalar(1+.21*cos(28*a)))
}

export function makeTorso(chest: Part, id: HeroId) {
  chest.loft(skin[id], [[.423,.11,.117,.005,0,.7],[.51,.112,.111,.008,0,.68],
    [.572,.103,.109,.005,0,.67],[.66,.108,.108,0,0,.59]])
  const base = id==='sheldon' ? 0x76737a : id==='ron' ? 0xf5ddb6 : jacket[id]
  chest.loft(base, [[-.026,.054,.054],[.004,.218,.17,0,0,.8],[.016,.219,.174],
    [.067,.225,.175],[.087,.214,.169],[.129,.221,.178],[.188,.216,.18],[.298,.212,.18],
    [.404,.222,.169],[.48,.232,.154],[.522,.226,.138],[.554,.155,.125],[.573,.108,.103]],32,
    (p,c,a,r)=>{
      const fold = (.004+.006*sin(a)**2)*sin(8*a+sin(2*r)+a*r*.19)
      p.z+=fold
      p.y+=.008*sin(a*3+r*.34)
      if (id==='ron' && r>=9) p.y-= Math.max(0,cos(a))**10*.102
      c.multiplyScalar(1+fold*14)
    },.91)
  if (id==='ron' || id==='sheldon') openCoat(chest,id==='ron')
  if (id==='jared') {
    hoodie(chest)
  } else if (id==='sheldon') {
    forestPrint(chest)
    chest.band(0x4f4b53,.557,.15,.124,.014)
  } else if (id==='hailey') {
    trailPack(chest)
    emblem(chest)
    chest.band(0x1a2747,.558,.147,.125,.012)
    chest.path(gold,[[-.093,.554,.098],[-.069,.495,.154],[0,.443,.175],[.069,.495,.154],[.093,.554,.098]],.004)
    chest.ball(gold,0,.435,.176,.014,.021,.009)
  } else if (id==='wizard') {
    chest.scale.set(1.065,1,1.07)
    chest.band(0x46551c,.024,.22,.174,.012)
    chest.band(0x3d511c,.558,.15,.121,.011)
  }
}
