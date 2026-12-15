// All world coordinates are absolute. Only meshes and nearby colliders are cached.
export const size=12
const {sin,cos,abs,min,max,round,imul,PI}=Math
const seed=5831
export function randomAt(x:number,z:number,layer:number){
  let state=(seed+imul(x,0x1f1f1f1f)+imul(z,0x7f4a7c15))^imul(layer,0x9e3779b1)
  state=imul(state^(state>>>16),0x7feb352d)
  state=imul(state^(state>>>15),0x846ca68b)
  state^=state>>>16
  return ()=>((state=(imul(1664525,state)+1013904223)>>>0)/4294967296)
}

export const waterLevel=-.338
export const riverZ=(z:number)=>round((z+13)/72)*72-13
export const river=(x:number,z=0)=>riverZ(z)+sin(x*PI/12)*1.55
export const bridgeX=(x:number)=>round(x/24)*24
export const wet=(x:number,z:number)=>abs(z-river(x,z))<1.58 && abs(x-bridgeX(x))>1.5
export function path(x:number,z:number){
  const bx=bridgeX(x),row=round((z-5)/36)
  // North-south trails meet the bridges. The cross trails meander between rivers.
  const trail=bx===0?1.4*sin(z*.23)*sin((z+13)*.09)+.45:1.6*sin((z+13)*PI/12)*cos(bx*.18+z*.07)
  return min(abs(x-bx-trail),abs(z-5-row*36-4*sin(x*.12+row*2.3))*1.16)
}
function smooth(x:number,lo:number,hi:number){
  const t=min(1,max(0,(x-lo)/(hi-lo)))
  return t*t*(3-2*t)
}
export function ground(x:number,z:number){
  const d=abs(z-river(x,z))
  const h=.45*sin(.19*x)*sin(.25*z)+.32*sin(x*.36+z*.15)+.14*sin(z*.5-x*.11)
    +.042*sin(x*1.2+z*.8)*cos(z*1.8)
  const clearing=x*x+z*z<81?smooth(Math.sqrt(x*x+z*z),1.5,9):1
  return h*clearing*smooth(d,2.3,6)-.87*(1-smooth(d,.84,2.45))
}
function terrainHeight(x:number,z:number){
  const h=ground(x,z),dz=z-riverZ(z)
  if(abs(dz)<3.12 && abs(x-bridgeX(x))<1.57)return max(h,.095+.19*cos(dz*.5))
  return h
}
export function foot(x:number,z:number){
  return max(terrainHeight(x,z),-.62)
}
// Ground effects rest on the visible surface, even where actors wade.
export function surface(x:number,z:number){
  const h=terrainHeight(x,z)
  return abs(z-river(x,z))<2.25?max(h,waterLevel):h
}

type Point={x:number;z:number}
type Obstacle=Point & {r:number}
const clearingTrees=[[3.05,-1.48,1.29],[-2.94,-.97,.83],[4.25,-5,.77],[-3.7,-6.8,1.1],[6.2,2,.71]]

function features(cx:number,cz:number){
  const left=(cx-.5)*size,top=(cz-.5)*size
  const trees:Obstacle[]=[],rocks:Obstacle[]=[]
  for(const [x,z,s] of clearingTrees){
    if(round(x/size)===cx&&round(z/size)===cz)trees.push({x,z,r:.77*s})
  }
  // Include one row of neighboring candidates on every side. Competing trees
  // always resolve by the same priority, whichever side of a seam loads first.
  const candidates=[]
  for(let j=-1;j<=2;j++)for(let i=-1;i<=2;i++){
    const rand=randomAt(cx*2+i,cz*2+j,1)
    const x=left+(i+rand())*6,z=top+(j+rand())*6
    if(path(x,z)<2.85||abs(z-river(x,z))<2.76)continue
    if(x*x+z*z<144&&clearingTrees.some(([a,b])=>(x-a)**2+(z-b)**2<5.6**2))continue
    candidates.push({x,z,r:.77*(.52+rand()*.8),priority:rand(),inside:i>=0&&i<2&&j>=0&&j<2})
  }
  for(const a of candidates){
    if(a.inside&&!candidates.some(b=>b.priority>a.priority&&(b.x-a.x)**2+(b.z-a.z)**2<4.95**2)){
      trees.push({x:a.x,z:a.z,r:a.r})
    }
  }
  const rand=randomAt(cx,cz,2)
  for(let i=0;i<2;i++){
    const x=left+rand()*size,z=top+rand()*size,r=.8*(.32+rand()*1.05)
    if(x*x+z*z<16||path(x,z)<1.6||abs(z-river(x,z))<2.35)continue
    if(trees.some(t=>(x-t.x)**2+(z-t.z)**2<(t.r+r)**2))continue
    rocks.push({x,z,r})
  }
  const obstacles=[...trees,...rocks.filter(o=>o.r>.67*.8)]
  return {cx,cz,trees,rocks,obstacles}
}

export function makeWorld(){
  // A fixed-size direct-mapped cache also supports simulation without rendering.
  const width=9,cache:ReturnType<typeof features>[]=[]
  const slot=(n:number)=>((n%width)+width)%width
  function at(cx:number,cz:number){
    const i=slot(cx)+width*slot(cz),cell=cache[i]
    if(cell&&cell.cx===cx&&cell.cz===cz)return cell
    return cache[i]=features(cx,cz)
  }
  function pushOut(p:Point,r:number){
    const reach=r+1.1 // Largest possible obstacle is a rock with radius 1.096.
    const x1=round((p.x+reach)/size),z1=round((p.z+reach)/size)
    const x0=round((p.x-reach)/size),z0=round((p.z-reach)/size)
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
      for(const o of at(x,z).obstacles){
        const dx=p.x-o.x,dz=p.z-o.z,rr=r+o.r,d2=dx*dx+dz*dz
        if(d2<rr*rr){
          const d=Math.sqrt(d2)
          p.x=o.x+rr*(d?dx/d:1);p.z=o.z+rr*(d?dz/d:0)
        }
      }
    }
  }
  return {at,pushOut}
}
