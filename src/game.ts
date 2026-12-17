import * as T from 'three'
import {MAX_FRANKIES,MAX_WILD,CHARGE_SPEED,enemyStats,waveInterval} from './difficulty'
import {makeWanderer,type HeroId} from './wanderers'
import {makeCreature,type CreatureId} from './creatures'
import {catPace} from './creatures/cats'
import {heroes,bosses,profile,gear,skills,type Skill,bonus,save,touch,MAX_UPGRADE_RANK,MAX_SHOTS_PER_CAST,scaled} from './data'
import {makeForest} from './forest'
import {foot,wet,surface} from './world'
import {makeMarket} from './market'
import {SporePatch} from './spores'
import {part,glow,chest,relicGem,chargeLane,shadow,Effects,tone,track,tinyFriend} from './effects'

const {min,max,abs,cos,sin,atan2,hypot,random,PI}=Math
const TAU=PI*2
type Point={x:number;z:number}
type Actor=ReturnType<typeof makeCreature>
type Enemy=Point & {
  id:CreatureId;model:Actor;hp:number;max:number;radius:number;speed:number;damage:number;
  shadow:T.Mesh;boss:boolean;elite:boolean;fly:boolean;atk:number;flinch:number;slow:number;
  timer:number;move:number;charge:number;windup:number;dx:number;dz:number;seed:number;mark?:T.Group
}
type Pickup=Point&{obj:T.Object3D;kind:'xp'|'coin'|'chest'|'relic'|'rock'|'life';n:number;pull:boolean}
type Shot=Point&{obj:T.Object3D;hit:Set<Enemy>;target?:Enemy;age:number;damage:number;left:number;dx:number;dz:number}
type Patch=Point&{obj:T.Object3D;falling?:T.Mesh;type:'spore'|'acorn'|'snare'|'danger';ttl:number;tick:number;r:number;power:number}
type Ally=Point&{model:Actor;cd:number;target?:Enemy;fetch?:Pickup;impactYaw?:number;attack:number;hits:Set<Enemy>;floor:T.Mesh}
export type State='title'|'run'|'market'
export type Panel='pause'|'options'|'shop'|'upgrade'|'gear'|''
const dist=(a:Point,b:Point)=>hypot(a.x-b.x,a.z-b.z)
const chaseSpeed=16, strikeTime=.35, retargetRange=6
// Distance to the target's near side at full paw or muzzle extension.
const strikeReach=(kind:CreatureId)=>kind==='midnight'?.56:.50
const turn=(obj:T.Object3D,to:number,dt:number)=>{let d=to-obj.rotation.y;obj.rotation.y+=atan2(sin(d),cos(d))*min(1,dt*15)}
const stats={
 brown:[38,2.12,13,.37,8],grey:[58,2.49,15,.39,10],scout:[32,3.46,10,.36,10],hedgehog:[88,1.92,17,.42,16],
 doe:[108,2.94,17,.53,18],fawn:[66,3.24,10,.44,10],buck:[165,2.8,21,.64,30],armadillo:[210,2.05,23,.52,35],buzzard:[126,3.41,19,.48,26]
}
const wild=Object.keys(stats) as (keyof typeof stats)[]
const eliteTiming={first:()=>45+random()*10,interval:()=>90+random()*60}
const pick=<T>(list:T[])=>list[Math.floor(random()*list.length)]
const relics:Skill[]=['crown','storm','phoenix']
const learners=(Object.keys(skills) as Skill[]).filter(k=>!relics.includes(k))
export class Game{
  forest=makeForest()
  market=makeMarket()
  effects=new Effects()
  actors=new T.Group()
  props=new T.Group()
  heroes=new Map<HeroId,ReturnType<typeof makeWanderer>>()
  hero!:ReturnType<typeof makeWanderer>
  shade=shadow(1.89)
  buddy?:ReturnType<typeof tinyFriend>
  aura=glow(0xf5bf44,2.57)
  ward=part('ring',0x94efff)
  state:State='title'
  panel:Panel=''
  keys=new Set<string>()
  yaw=0;zoom=1;stick={x:0,z:0}
  time=0;elapsed=0;speed=0;attack=0;inv=0;dash=0;dashCD=0;dashX=0;dashZ=-1
  hp=100;maxHp=100;xp=0;lvl=1;gold=0;rocks=0;kills=0;rerolls=1
  skills:Partial<Record<Skill,number>>={}
  offers:Skill[]=[];queue=0;relicQueue=0;decision=0
  flashes:{position:T.Vector3;value:number;birth:number}[]=[]
  foes:Enemy[]=[];pets:Ally[]=[];drops:Pickup[]=[];shots:Shot[]=[];patches:Patch[]=[]
  private spores:SporePatch[]=[]
  lastCast:Record<string,number>={}
  orbits:T.Object3D[]=[]
  boss?:Enemy;bossIndex=0;due=60;spawnIn=0;shootIn=0;buff=0;barrier=0
  nextEliteAt=Infinity
  nextAmbushAt=Infinity
  nextBarrageAt=Infinity
  activeShop?:ReturnType<typeof makeMarket>['stalls'][number]
  changes=0;message='';messageTime=0;hurt=0
  constructor(scene:T.Scene){
    scene.add(this.forest.root,this.market.root,this.actors,this.props,this.effects.root)
    this.reset('title')
  }
  get p(){return this.hero.root.position}
  get next(){return 24+(this.lvl-1)*14}
  get rank(){return min(10,this.lvl)}
  get atGate(){return this.state==='market'&&dist(this.p,{x:0,z:-10})<2.65}
  get nextBoss(){return bosses[this.bossIndex<6?this.bossIndex:1+(this.bossIndex-6)%4]}
  get score(){return this.state==='run'?profile.gold+this.gold:profile.gold}
  get power(){return profile.hero==='wizard'?1.15:1}
  get walking(){return !this.panel&&this.state!=='title'}
  k(key:Skill){return this.skills[key]||0}
  notice(text:string,duration=2.8){this.message=text;this.messageTime=duration}
  show(panel:Panel=''){
    this.panel=panel
    this.changes++
  }
  select(id:HeroId){
    profile.hero=id;save();this.reset('title')
  }
  reset(state:State){
    this.keys.clear();this.stick.x=this.stick.z=0
    this.state=state;this.show()
    this.forest.root.visible=state!=='market'
    this.market.root.visible=state==='market'
    for(const {model} of this.pets)if('dispose' in model)model.dispose()
    this.actors.clear();this.props.clear();this.effects.clear()
    this.foes=[];this.drops=[];this.shots=[];this.patches=[];this.pets=[];this.orbits=[]
    this.elapsed=this.yaw=this.speed=this.dash=this.dashCD=this.attack=this.inv=this.hurt=this.messageTime=0
    this.zoom=1;this.boss=undefined;this.bossIndex=0;this.due=60;this.skills={};this.lastCast={}
    this.nextEliteAt=state==='run'?eliteTiming.first():Infinity
    this.nextAmbushAt=state==='run'?18:Infinity
    this.nextBarrageAt=state==='run'?32:Infinity
    this.xp=this.kills=this.rocks=this.gold=this.queue=this.relicQueue=this.decision=this.barrier=this.buff=this.shootIn=0
    this.flashes=[]
    this.lvl=1;this.rerolls=1+Number(profile.hero==='sheldon')+bonus('clover')
    this.hp=this.maxHp=100+25*Number(profile.hero==='sheldon')+bonus('heart')
    this.activeShop=undefined
    const id=profile.hero
    if(!this.heroes.has(id))this.heroes.set(id,makeWanderer(id))
    this.hero=this.heroes.get(id)!
    this.p.set(0,0,state==='market'?5:0)
    this.hero.root.traverse(o=>o.layers.enable(1))
    this.hero.root.rotation.y=state==='title'?-.27:PI
    this.actors.add(this.hero.root,this.shade)
    if(profile.aura){
      this.aura=glow(profile.aura==='violet'?0xb168ff:0xffaf2e,2.4)
      this.actors.add(this.aura)
    }
    this.addPet()
    this.equipBuddy()
    if(state==='run'){
      this.spawnIn=.9
      for(let i=0;i<5;i++)this.spawn(false,i*TAU/5+.36,6.5+i*1.6)
      this.notice(touch?'Drag on the left to move  ·  Attacks are automatic':'WASD to move  ·  Space to dash  ·  Attacks are automatic',5.5)
    }
    track(state==='title'?'':'woods')
    this.pose(0)
  }
  returnHome(){
    if(this.state!=='run')return
    profile.gold+=this.gold;profile.rocks+=this.rocks
    const success=save()
    this.reset('market')
    tone('bank')
    if(!success)this.notice('Progress is available for this session only.')
  }
  equipBuddy(){
    this.buddy?.root.removeFromParent()
    this.buddy=undefined
    if(!profile.buddy||this.state==='title')return
    this.buddy=tinyFriend(profile.buddy)
    this.buddy.root.position.copy(this.p)
    this.buddy.root.position.x+=.86
    this.actors.add(this.buddy.root)
  }
  addPet(){
    const limit=profile.hero==='sheldon'?min(MAX_FRANKIES,1+Math.floor(this.lvl/2)):1
    if(this.pets.length>=limit)return
    const model=makeCreature(heroes[profile.hero].pet),floor=shadow(1.08)
    if(this.state==='title'){
      if(profile.hero==='sheldon')model.root.scale.multiplyScalar(.53)
      if(profile.hero==='ron')model.root.scale.multiplyScalar(.8)
    }
    const x=this.state==='title'?(profile.hero==='ron'?.81:profile.hero==='sheldon'?.79:.723):this.p.x-1.13
    const pet={x,z:this.p.z+.24,model,floor,cd:.3+this.pets.length*.23,attack:0,hits:new Set<Enemy>()}
    model.root.traverse(o=>o.layers.enable(1))
    this.actors.add(model.root,floor);this.pets.push(pet)
  }
  evade(){
    if(!this.walking||this.dashCD>0)return
    const theta=this.hero.root.rotation.y
    const [x,z]=this.input()
    this.dashX=x||z?x:sin(theta);this.dashZ=x||z?z:cos(theta)
    this.dash=.22;this.dashCD=1.85;this.inv=max(this.inv,.32);tone('dash')
  }
  input(){
    const k=this.keys
    const x=Number(k.has('KeyD')||k.has('ArrowRight'))-Number(k.has('KeyA')||k.has('ArrowLeft'))+this.stick.x
    const z=Number(k.has('KeyS')||k.has('ArrowDown'))-Number(k.has('KeyW')||k.has('ArrowUp'))+this.stick.z
    const d=hypot(x,z)||1,c=cos(this.yaw),s=sin(this.yaw)
    return [(x*c+z*s)/d,(z*c-x*s)/d]
  }
  pushOut(p:Point,r:number){
    if(this.state!=='market')return this.forest.pushOut(p,r)
    for(const o of this.market.obstacles){
      const dx=p.x-o.x,dz=p.z-o.z,rr=r+o.r
      if(abs(dx)>rr||abs(dz)>rr)continue
      const d=hypot(dx,dz)
      if(d<rr){
        p.x=o.x+rr*(d?dx/d:1);p.z=o.z+rr*(d?dz/d:0)
      }
    }
  }
  walk(dt:number){
    const market=this.state==='market'
    this.yaw+=dt*2.16*(Number(this.keys.has('KeyQ'))-Number(this.keys.has('KeyE')))
    const p=this.p
    this.dashCD=max(0,this.dashCD-dt);this.dash=max(0,this.dash-dt)
    this.attack=max(0,this.attack-dt/.32);this.inv=max(0,this.inv-dt)
    const [x,z]=this.dash>0?[this.dashX,this.dashZ]:this.input()
    const moved=!!(x||z)
    this.speed+=(Number(moved)-this.speed)*min(1,dt*18)
    if(moved){
      const v=this.dash>0?18:(market?5.35:5.5)*(profile.hero==='hailey'?1.1:1)*(1+bonus('boots'))*(this.buff>0?1.25:1)*(!market&&wet(p.x,p.z)?.62:1)
      p.x+=x*v*dt;p.z+=z*v*dt
      this.pushOut(p,.34)
      if(market){
        p.x=T.MathUtils.clamp(p.x,-9,9);p.z=T.MathUtils.clamp(p.z,-10.8,8)
      }else p.y=foot(p.x,p.z)
      turn(this.hero.root,atan2(x,z),dt)
      if(this.dash>0||profile.trail&&this.ready('trail',.062))this.effects.burst(p.x,p.y+.1,p.z,this.dash?0x88ecff:pick([0xffe89f,0xf791ef,0xbfb8ff]),this.dash?3:1)
    }
    if(market){
      const close=this.market.stalls.find(s=>dist(s,p)<2.16)
      this.activeShop=close
    }
  }
  ready(id:string,period:number){
    if((this.lastCast[id]??-1)>this.time)return false
    this.lastCast[id]=this.time+period;return true
  }
  pose(dt:number){
    const p=this.p,title=this.state==='title',market=this.state==='market'
    const floor=(x:number,z:number)=>market?0:foot(x,z)
    if(this.buddy){
      const root=this.buddy.root,pos=root.position,a=this.hero.root.rotation.y
      const x=p.x-.94*cos(a)-.62*sin(a)-pos.x,z=p.z+.94*sin(a)-.62*cos(a)-pos.z
      const d=hypot(x,z),speed=min(1,d*4)
      pos.x+=x*min(1,dt*6);pos.z+=z*min(1,dt*6);pos.y=floor(pos.x,pos.z)
      turn(root,d>.16?atan2(x,z):a,dt)
      this.buddy.step(this.time,speed)
    }
    this.shade.position.copy(p);this.shade.position.y+=title?.008:.034
    this.aura.position.copy(p);this.aura.position.y+=.92
    this.ward.position.copy(p);this.ward.position.y+=.119
    this.hero.animate(this.time,this.speed,this.attack,this.dash/.22)
    if(title)this.hero.root.rotation.y=-.22+sin(this.time*.67)*.082
    const type=heroes[profile.hero].pet,bird=type==='frankie',fish=type==='tobias'
    for(const [i,a] of this.pets.entries()){
      const phase=this.time*1.84+i*TAU/this.pets.length
      const dive=a.target&&a.target.hp>0
      let speed=0
      if(!title){
        const turnAngle=this.hero.root.rotation.y
        const goal=dive?a.target:a.fetch
        const tx=goal?goal.x:p.x+(bird||fish?cos(phase)*1.54:.93*cos(turnAngle)-.62*sin(turnAngle))
        const tz=goal?goal.z:p.z+(bird||fish?sin(phase*(bird?1:2))*1.09:-.93*sin(turnAngle)-.62*cos(turnAngle))
        const xd=tx-a.x,zd=tz-a.z,d=hypot(xd,zd)||.0001
        // On the final steps, time arrival to the strike. Keep a
        // short approach smooth even if an enemy is already within reach.
        const heading=d>.09?atan2(xd,zd):turnAngle
        let step=min(d,(dive?chaseSpeed:min(d*7,10))*dt)
        if(dive&&!bird&&!fish){
          const gap=max(0,d-a.target!.radius-strikeReach(type))
          const remaining=(a.attack-.5)*strikeTime
          step=min(step,remaining>dt?gap*dt/remaining:gap)
        }
        if(a.impactYaw!==undefined){
          // Keep the landing pointed at the contact. Ease into the return
          // turn, then push off once the feet face the direction of travel.
          const landing=type==='mystery'?.105:.22
          const yaw=a.model.root.rotation.y
          const release=dive?0:1-T.MathUtils.smoothstep(a.attack,0,landing)
          const aim=a.attack>landing?a.impactYaw:heading
          const delta=atan2(sin(aim-yaw),cos(aim-yaw))
          a.model.root.rotation.y+=T.MathUtils.clamp(delta,-14*dt,14*dt)
          step*=release*T.MathUtils.smoothstep(cos(heading-yaw),-.12,.93)
          if(a.attack<=0&&abs(delta)<.12)a.impactYaw=undefined
        }else turn(a.model.root,heading,dt)
        a.x+=step*xd/d;a.z+=step*zd/d
        // Ground companions share the wanderer's normal running pace.
        speed=dt?(bird||fish?min(1,step/dt*.26):step/dt/catPace):0
      }else a.model.root.rotation.y=fish?-1.16:bird?-.55:type==='midnight'?-.09:type==='leo'?-.38:-.21
      const h=floor(a.x,a.z)
      a.floor.position.set(a.x,h+(title?.011:.036),a.z)
      a.model.root.position.set(a.x,h+(bird||fish?(dive?.61:title?(fish?.79:.96):bird?1.95:1.11)+.13*sin(phase*1.6):.02),a.z)
      a.model.animate(this.time+i,speed,a.attack,title?1:0)
    }
    for(const e of this.foes){
      const y=foot(e.x,e.z)
      e.model.root.position.set(e.x,y+(e.fly?1.28+.27*sin(this.time*3+e.seed):0)+sin(PI*e.flinch)*.14,e.z)
      e.shadow.position.set(e.x,y+.036,e.z)
      e.model.animate(this.time+e.seed,e.mark?0:1,e.atk)
    }
  }
  tick(dt:number){
    if(this.panel)return
    this.time+=dt;this.messageTime=max(0,this.messageTime-dt);this.hurt=max(0,this.hurt-dt)
    if(this.state!=='title')this.walk(dt)
    if(this.state==='run')this.combat(dt)
    this.pose(dt);this.effects.tick(dt)
  }
  spawn(boss=false,a=random()*TAU,r=9+4*random(),forced?:keyof typeof stats){
    const index=min(wild.length,2+Math.floor(this.elapsed/14))
    const species=forced??pick(wild.slice(0,index)),id=boss?this.nextBoss[0]:species
    const [hp,speed,damage,rad]=stats[species]
    const model=makeCreature(id)
    const p=this.p
    const x=p.x+sin(a)*r,z=p.z-cos(a)*r
    const scaled=enemyStats(hp,speed,damage,this.elapsed,this.lvl,boss?this.bossIndex:undefined)
    const radius=boss?1:rad
    const base=shadow(radius*3.05)
    const e:Enemy={x,z,id,model,hp:scaled.health,max:scaled.health,radius,speed:scaled.speed,
      damage:scaled.damage,shadow:base,boss,elite:false,fly:id==='buzzard'||id==='kingFrankie',
      atk:0,flinch:0,slow:0,timer:boss?1.4:random()*1.8+2,move:0,charge:0,windup:0,dx:0,dz:0,seed:random()*21}
    this.pushOut(e,radius)
    this.actors.add(model.root,base);this.foes.push(e)
    if(boss){
      this.boss=e;this.notice(this.nextBoss[1]+' has arrived');track(this.nextBoss[2])
    }
    return e
  }
  spawnElite(){
    const e=this.spawn(false,-this.yaw+(random()<.5?-.62:.62),7.2)
    e.elite=true
    e.max*=5
    e.hp=e.max
    e.damage=Math.round(e.damage*1.3)
    e.speed*=1.15
    e.radius*=1.35
    this.pushOut(e,e.radius)
    e.model.root.scale.multiplyScalar(1.35)
    e.shadow.scale.multiplyScalar(1.35)
    const ring=part('ring',0xffcf58)
    ring.scale.setScalar(.42)
    ring.position.y=.05
    e.shadow.add(ring)
    const aura=glow(0xffb31c,3.8*e.radius)
    aura.position.y=.44
    e.model.root.add(aura)
    this.nextEliteAt=this.elapsed+eliteTiming.interval()
    this.notice('Elite nearby  ·  Defeat it for a treasure chest')
  }
  ambush(){
    const [x,z]=this.input()
    const bearing=x||z?atan2(x,z):random()*TAU
    const count=min(5,3+Math.floor(this.elapsed/90),MAX_WILD-this.foes.length)
    for(let i=0;i<count;i++){
      const angle=bearing+(i-(count-1)/2)*1.07
      const scout=this.spawn(false,PI-angle,8.5+random()*1.5,'scout')
      scout.timer=.85+i*.38
    }
    this.notice('Scout ambush  ·  Dodge the red lanes',2.1)
    this.nextAmbushAt=this.elapsed+max(14,23-this.elapsed*.04)
  }
  barrage(){
    // Red circles stay where they were aimed, so changing course avoids the strike.
    const [x,z]=this.input(),p=this.p
    const power=27+min(22,this.lvl)
    this.patch('danger',p,1.92,1.08,power,true)
    if(x||z){
      for(const side of [-1,1]){
        this.patch('danger',{x:p.x+x*5.1+side*z*1.35,z:p.z+z*5.1-side*x*1.35},1.8,.94,power,true)
      }
    }
    if(this.nextBarrageAt===32)this.notice('Acorn barrage  ·  Get clear of the red circles',2.4)
    this.nextBarrageAt=this.elapsed+max(5.8,12-this.lvl*.38)
  }
  nearest(p:Point,reach:number,skip?:Set<Enemy>){
    let best:Enemy|undefined
    for(const e of this.foes){
      if(e.hp<=0||skip?.has(e))continue
      const d=dist(e,p)
      if(d<reach){best=e;reach=d}
    }
    return best
  }
  hurtPlayer(damage:number){
    if(this.inv>0||this.state!=='run'||this.hp<=0)return
    const p=this.p
    this.inv=.54
    if(this.k('ward')&&this.barrier<=0){
      const ward=this.k('ward')
      this.barrier=max(3,20-ward*2)-.02*max(0,ward-9)
      this.effects.ring(p.x,p.y+.12,p.z,0x98fdff,3)
      return
    }
    const taken=damage*(1-bonus('cloak'))*(profile.weapon==='sword'?.9:1)
    this.hp=max(0,this.hp-max(1,Math.round(taken)))
    this.hurt=.32;tone('hit')
    this.effects.burst(p.x,p.y+.61,p.z,0xfb6738,11)
  }
  private removeFoe(e:Enemy){
    e.model.root.removeFromParent();e.shadow.removeFromParent();e.mark?.removeFromParent()
    // A companion or another bolt can remove a target mid-flight. Release the
    // lock immediately so shots never circle an empty spot or a despawned foe.
    for(const shot of this.shots)if(shot.target===e)shot.target=undefined
  }
  hit(e:Enemy,n:number,color:number){
    if(e.hp<=0)return
    if(e.id==='kingFrankie')n*=e.charge>0||e.timer>2.6?1.3:.72
    e.hp-=n;e.flinch=1
    if(this.flashes.length<22){
      const pos=new T.Vector3(e.x+.21*sin(this.time*38),foot(e.x,e.z)+(e.fly?1.76:e.boss?1.92:1.08),e.z)
      this.flashes.push({position:pos,value:Math.round(n),birth:this.time})
    }
    const y=e.model.root.position.y+.52
    this.effects.burst(e.x,y,e.z,color,e.hp<=0?12:4)
    if(e.hp>0)return
    this.kills++;tone('pop')
    this.removeFoe(e)
    this.drop(e,'xp',e.boss?85:stats[e.id as keyof typeof stats][4])
    if(e.boss||this.kills%3===0)this.drop(e,'coin',e.boss?10:1)
    if(e.boss||random()<.019)this.drop(e,'rock')
    if(e.elite){
      this.drop(e,'chest')
      this.effects.burst(e.x,y,e.z,0xffcf58,16)
      this.notice('Elite defeated  ·  Treasure chest dropped')
    }
    if(random()<.03)this.drop(e,'life')
    if(e.boss){
      const hasRelic=this.bossIndex>0&&relics.some(k=>this.k(k)<MAX_UPGRADE_RANK)
      if(hasRelic)this.drop(e,'relic')
      this.notice(this.nextBoss[1]+' defeated'+(hasRelic?'  ·  Relic dropped':''))
      this.boss=undefined;this.due=this.elapsed+60;this.bossIndex++
      track('woods')
    }
  }
  area(at:Point,r:number,power:number,color:number,push=0){
    this.effects.ring(at.x,foot(at.x,at.z)+.18,at.z,color,r)
    for(const e of this.foes){
      const d=dist(e,at)
      if(d>r+e.radius)continue
      this.hit(e,power,color)
      if(push&&d>.01&&!e.boss&&e.charge<=0){e.x+=push*(e.x-at.x)/d;e.z+=push*(e.z-at.z)/d}
    }
  }
  drop(e:Point,kind:Pickup['kind'],n=1){
    const obj=kind==='chest'?chest():kind==='relic'?relicGem():kind==='coin'?part('coin',0xffbe27,true):part('crystal',kind==='rock'?0xd086ff:kind==='life'?0xff534c:0x4be8ff,true)
    if(kind!=='chest'&&kind!=='relic')obj.add(glow(kind==='coin'?0xffb31a:kind==='rock'?0xb860ff:kind==='life'?0xff3030:0x28dfff,.95))
    const a=random()*TAU,r=kind==='chest'?0:kind==='xp'?.05:random()*.48+.46
    const x=e.x+sin(a)*r,z=e.z+cos(a)*r
    this.props.add(obj);this.drops.push({x,z,kind,obj,n,pull:false})
    if(this.drops.length>245){
      const i=this.drops.findIndex(d=>d.kind!=='chest'&&d.kind!=='relic')
      this.drops.splice(max(0,i),1)[0].obj.removeFromParent()
    }
  }
  collect(dt:number){
    const p=this.p,magnet=this.k('magnet')
    const pulseReach=magnet&&this.ready('magnet',max(2,11-magnet))?11+scaled(magnet,10,2,.05):0
    const reach=3.05*(profile.hero==='hailey'?1.35:1)*(1+bonus('stone'))
    const leo=profile.hero==='jared'?this.pets[0]:undefined
    if(leo)leo.fetch=undefined
    let kept=0,nearestLoot=Infinity
    for(const d of this.drops){
      const dx=p.x-d.x,dz=p.z-d.z,d2=dx*dx+dz*dz
      // Keep distant loot for backtracking, outside the scene and all magnet ranges.
      if(!d.pull&&d2>36**2){
        if(d.obj.parent)d.obj.removeFromParent()
        this.drops[kept++]=d
        continue
      }
      const distance=Math.sqrt(d2)
      if(distance<(d.kind==='relic'?5.8:d.kind==='chest'?1.44:reach)||distance<pulseReach)d.pull=true
      // Leo runs to the closest loose drop within Jared's leash. Once he
      // reaches it, use the usual pickup path so rewards apply exactly once.
      if(leo&&!d.pull&&distance<=7){
        const gap=dist(leo,d)
        if(gap<.85)d.pull=true
        else if(gap<nearestLoot){leo.fetch=d;nearestLoot=gap}
      }
      if(distance<.69){
        d.obj.removeFromParent()
        switch(d.kind){
          case 'xp':
            this.xp+=d.n
            while(this.xp>=this.next){
              this.xp-=this.next;this.lvl++;this.queue++
              if(profile.hero==='sheldon')this.addPet()
            }
            break
          case 'coin':this.gold+=d.n;tone('coin');break
          case 'rock':this.rocks++;this.notice('Rare rock found');tone('buy');break
          case 'life':this.hp=min(this.maxHp,this.hp+19);tone('coin');break
          case 'relic':this.relicQueue++;this.gold+=5;tone('buy');break
          case 'chest':{
            const pool=this.available(),focus=pool.filter(k=>this.k(k)>0)
            const k=pick(focus.length?focus:pool)
            this.gold+=3
            if(k){this.learn(k);this.notice('Treasure  ·  '+skills[k][0]+'  +1  ·  3 gold')}
            else this.notice('Treasure  ·  3 gold')
            tone('buy')
          }
        }
        continue
      }
      if(!d.obj.parent)this.props.add(d.obj)
      if(d.pull){
        const f=min(1,dt*14/distance);d.x+=dx*f;d.z+=dz*f
      }
      d.obj.position.set(d.x,foot(d.x,d.z)+.39+sin(d.x+this.time*3)*.073,d.z)
      d.obj.rotation.y+=dt*(d.kind==='chest'?.52:2.65)
      this.drops[kept++]=d
    }
    this.drops.length=kept
  }
  available(){
    return learners.filter(k=>{
      if(['ribbon','shout','flurry'].includes(k)&&profile.hero!=='ron')return false
      if(profile.weapon==='sword'&&(k==='bounce'||k==='split'))return false
      return this.k(k)<MAX_UPGRADE_RANK
    })
  }
  roll(){
    if(this.relicQueue){
      this.offers=relics.filter(k=>this.k(k)<MAX_UPGRADE_RANK)
      if(this.offers.length){this.show('upgrade');return}
      this.relicQueue=0
      if(!this.queue){this.show();return}
    }
    const pool=this.available(),list:Skill[]=[]
    if(!pool.length){this.queue=0;this.show();return}
    function take(v:Skill[]){if(v.length)list.push(pick(v))}
    if(profile.hero==='ron')take(pool.filter(k=>['ribbon','shout','flurry'].includes(k)))
    take(pool.filter(k=>!list.includes(k)&&this.k(k)>0))
    while(list.length<min(3,pool.length))take(pool.filter(k=>!list.includes(k)))
    this.offers=list;this.show('upgrade')
  }
  learn(k:Skill){
    if(this.k(k)>=MAX_UPGRADE_RANK)return
    this.skills[k]=this.k(k)+1
    if(k==='health'){this.maxHp+=20;this.hp=min(this.maxHp,this.hp+35)}
    if(k==='ward')this.barrier=0
    if(k==='firefly'){
      // Higher ranks keep raising damage without crowding the orbit.
      while(this.orbits.length<min(this.k(k)+1,11)){
        const m=part('orb',0xfff19e);m.add(glow(0xffbb18,.95))
        this.orbits.push(m);this.props.add(m)
      }
    }
  }
  choose(index:number){
    if(this.panel!=='upgrade'||!this.offers[index])return
    const k=this.offers[index]
    this.learn(k)
    if(this.relicQueue)this.relicQueue--
    else this.queue--
    tone('buy')
    this.decision=this.elapsed+5
    if(this.relicQueue||this.queue)this.roll()
    else{this.show();this.notice(skills[k][0]+'  ·  Rank '+this.k(k),1.5)}
  }
  enemies(dt:number){
    const p=this.p
    const [moveX,moveZ]=this.input()
    for(let i=0;i<this.foes.length;i++){
      const e=this.foes[i]
      if(e.hp<=0)continue
      const dx=p.x-e.x,dz=p.z-e.z,d=hypot(dx,dz)||.001
      e.flinch=max(0,e.flinch-dt*5);e.atk=max(0,e.atk-dt/.35);e.slow=max(0,e.slow-dt)
      e.timer-=dt
      if(d>34){
        if(e.boss){
          // Recover a stranded boss along the same bearing, keeping health and phase.
          e.mark?.removeFromParent()
          e.mark=undefined;e.charge=e.windup=0
          e.x=p.x-dx/d*24;e.z=p.z-dz/d*24
          this.pushOut(e,e.radius)
        }else{
          e.hp=0;this.removeFoe(e)
        }
        continue
      }
      const rolling=e.id==='armadillo'||e.id==='buck'||e.id==='scout'||e.fly
      if((e.boss||rolling||e.elite)&&e.timer<0&&e.charge<=0&&d<12){
        const angle=atan2(dx,dz)
        const hot=e.hp<e.max*.5
        e.timer=e.boss?(hot?2.62:3.35):e.elite?3.8:5.2
        const move=e.move++
        // Lock the forecast once, giving the player time to sidestep or reverse.
        if(e.boss||e.elite){
          const lead=hot?5.1:4.6
          this.patch('danger',{x:p.x+moveX*lead,z:p.z+moveZ*lead},hot?1.98:1.72,.97,e.boss?31:21)
        }
        if(e.id==='oven'){
          const n=move%3===1?6:3
          for(let j=0;j<n;j++){
            const ring=n===6
            const dx=sin(j*TAU/n),dz=cos(j*TAU/n)
            const spot=move%3===2?{x:e.x+(2.5+j*2)*sin(angle),z:e.z+(2.5+j*2)*cos(angle)}:
              {x:p.x+(ring?3.55*dx:(j-1)*2.9*cos(angle)),z:p.z+(ring?3.55*dz:(1-j)*2.9*sin(angle))}
            this.patch('danger',spot,ring?1.92:2.12,1.24+j*.1,26)
          }
          if(hot&&this.foes.length<MAX_WILD)this.spawn(false,angle+PI/2,6)
          e.atk=1
        }else if(e.id==='siltbeak'){
          if(move%3===2){
            for(const side of [-1,1])for(let j=-3;j<=3;j++){
              this.patch('danger',{x:p.x+3.36*side*cos(angle)+j*1.96*sin(angle),z:p.z-3.36*side*sin(angle)+j*1.96*cos(angle)},1.56,1.15+.12*j,24)
            }
          }else{
            this.patch('danger',p,1.84,.94,31)
            if(hot)this.patch('danger',{x:p.x+this.input()[0]*3.6,z:p.z+this.input()[1]*3.6},2.28,1.55,31)
          }
          e.atk=1
        }else if((e.id==='stag'||e.id==='kingFrankie')&&move%2===1){
          if(move%4===3)this.patch('danger',e,5.4,1.23,29)
          else for(let j=-3;j<=3;j++){
            const spread=angle+j*.23
            this.patch('danger',{x:e.x+sin(spread)*d,z:e.z+cos(spread)*d},1.39,1.14+abs(j)*.08,21)
          }
          e.atk=1
        }else{
          if(e.id==='chief'&&move%2===1){
            for(let j=0;j<4&&this.foes.length<MAX_WILD;j++)this.spawn(false,j*TAU/4,7.2)
          }
          const lead=e.boss?2.4:e.id==='scout'?3.3:1.6
          const tx=dx+moveX*lead,tz=dz+moveZ*lead,length=hypot(tx,tz)
          e.dx=length>.01?tx/length:dx/d;e.dz=length>.01?tz/length:dz/d
          e.windup=e.boss?.84:.72
          e.charge=(length+2)/CHARGE_SPEED
          e.mark=chargeLane(e,length+2,surface)
          e.mark.renderOrder=1 // Blend after the river even when the scout is wading.
          this.props.add(e.mark)
        }
      }
      e.windup=max(0,e.windup-dt)
      if(e.mark&&e.windup===0){
        e.mark.removeFromParent();e.mark=undefined;e.atk=1
      }
      if(e.charge>0){
        turn(e.model.root,atan2(e.dx,e.dz),dt)
        if(!e.mark){
          const step=CHARGE_SPEED*min(dt,e.charge)
          e.x+=e.dx*step;e.z+=e.dz*step;e.charge-=dt
          if(e.charge<=0&&e.id==='king'){
            this.patch('danger',e,3.35,.87,27)
            if(e.move%3)e.timer=.22
          }
        }
      }else{
        // Outside attack range, bosses pick up speed so an endless sprint can't strand them.
        const chase=e.boss&&d>6?min(13,e.speed*1.43+max(0,d-12)*1.3):e.speed
        let v=chase*(e.slow>0?(e.boss?.72:.41):1)*(1-e.flinch*((e.boss||e.elite)?.14:.44))
        if(d<e.radius+.15)v=0
        const w=sin(this.time*2+e.seed)*min(d*.14,.43)
        const lead=(e.boss||e.elite||e.seed<9)?min(3.4,max(0,d-1)*.64):0
        const aimX=dx+lead*moveX,aimZ=dz+lead*moveZ,range=hypot(aimX,aimZ)||1
        e.x+=(aimX/range*v+w*dz/d)*dt;e.z+=(aimZ/range*v-w*dx/d)*dt
        turn(e.model.root,atan2(aimX,aimZ),dt)
      }
      for(let j=0;j<i;j++){
        const b=this.foes[j],l=dist(b,e),gap=(e.radius+b.radius)*.92-l
        // A charge must follow its advertised line, even in a crowd.
        if(gap>0&&l>.002&&e.charge<=0&&b.charge<=0){
          const x=(e.x-b.x)/l*gap*.5,z=(e.z-b.z)/l*gap*.5
          e.x+=x;e.z+=z;b.x-=x;b.z-=z
        }
      }
      if(!e.fly&&e.charge<=0){
        const beforeX=e.x,beforeZ=e.z
        this.pushOut(e,e.radius*.76)
        // Steer around trunks even on a head-on approach.
        if(beforeX!==e.x||beforeZ!==e.z){
          const side=(dx*(e.z-beforeZ)-dz*(e.x-beforeX)>0?1:-1)*e.speed*dt*.95
          e.x-=dz/d*side;e.z+=dx/d*side
        }
      }
      if(dist(p,e)<e.radius+.47&&!e.mark){
        e.atk=1;this.hurtPlayer(e.damage+(e.charge>0?9:0))
        if(this.hp<=0)return
      }
    }
  }
  companions(dt:number){
    const kind=heroes[profile.hero].pet,rank=this.rank
    const bird=kind==='frankie',cat=kind==='midnight',fish=kind==='tobias'
    for(const ally of this.pets){
      ally.cd-=dt;ally.attack=max(0,ally.attack-dt/strikeTime)
      if(ally.target&&(ally.target.hp<=0||dist(ally.target,this.p)>10))ally.target=undefined
      if(!ally.target&&ally.cd<=0){
        ally.hits.clear()
        ally.impactYaw=undefined
        ally.target=this.nearest(this.p,cat?3.9:bird?7.3:5.84)
      }
      const t=ally.target
      if(!t)continue
      const gap=dist(ally,t)-t.radius
      if(!bird&&!fish){
        // The next target is assigned on the hit tick. Start tracking it
        // only after that pose has been shown, keeping the paws extended
        // through the chain instead of restarting or landing mid-flight.
        if(ally.hits.size){
          ally.impactYaw=undefined
          ally.attack=max(.42,ally.attack)
        }
        const remaining=gap-strikeReach(kind)
        if(ally.attack===0&&remaining<=chaseSpeed*strikeTime*.5)ally.attack=1
        // A moving target can leave reach mid-arc. Keep tracking it until
        // contact. Successive targets can share Mystery's airborne arc.
        if(remaining>.04){
          if(ally.attack>0&&!ally.hits.size)ally.attack=max(.5,ally.attack)
          continue
        }
        if(ally.attack>.50001)continue
        const aim=atan2(t.x-ally.x,t.z-ally.z)
        if(ally.hits.size&&gap+t.radius>.09&&cos(aim-ally.model.root.rotation.y)<.975)continue
        ally.impactYaw=aim
      }else{
        if(gap>.69)continue
        ally.attack=1
      }
      const power=(bird?21:cat?31:fish||kind==='leo'?36:24)*(1+.15*rank)*(1+bonus('pet'))
      ally.hits.add(t)
      if(cat||rank>=5&&(bird||fish))this.area(t,cat?1.55+.073*rank:1.25,power,cat?0xce93ff:0x85fbff)
      else this.hit(t,power,bird?0xffc16c:kind==='leo'?0xff82ae:0x73edff)
      const maxChain=kind==='mystery'?(rank>=5?5:2):fish&&rank===10?3:1
      ally.target=ally.hits.size<maxChain?this.nearest(t,3.2,ally.hits):undefined
      if(!ally.target)ally.cd=bird?1.7:cat?.85:fish?1.45:1.1
    }
  }
  fire(dt:number){
    const p=this.p,key=profile.weapon
    const [, ,tint,period,power]=gear[key]
    const melee=key==='sword',target=this.nearest(p,melee?3.15:10.5)
    // Carry fractional cooldowns across ticks at high attack speeds, but
    // don't accumulate casts while there is no target.
    this.shootIn=target?this.shootIn-dt:max(0,this.shootIn-dt)
    if(target&&this.shootIn<=0){
      this.shootIn+=period/(1+.15*this.k('haste')+bonus('trigger')+(this.buff>0?.53:0))
      const damage=power*(1+this.k('power')*.2+bonus('edge')+(key==='boomerang'?.13*this.k('bounce'):0))*this.power
      tone('cast');this.attack=1
      if(this.speed<.12)this.hero.root.rotation.y=atan2(target.x-p.x,target.z-p.z)
      if(melee){
        this.area(p,3.17,damage,tint,.48)
        if(random()<.34)this.hp=min(this.hp+1,this.maxHp)
      }else{
        const excluded=new Set<Enemy>()
        // Combine extra projectiles into the original five-shot spread.
        const total=1+this.k('split'),count=min(total,MAX_SHOTS_PER_CAST)
        const shotDamage=damage*total/count
        for(let k=0;k<count;k++){
          const t=this.nearest(p,11,excluded)??target
          excluded.add(t)
          const a=atan2(t.x-p.x,t.z-p.z)
          const m=part(key==='boomerang'?'arc':'orb',tint)
          if(key==='crossbow')m.scale.set(.53,.53,2.41)
          m.add(glow(tint,key==='boomerang'?1.1:.85))
          m.position.set(p.x,p.y+1.08,p.z)
          this.props.add(m)
          this.shots.push({x:p.x+cos(a)*k*.11,z:p.z-sin(a)*k*.11,obj:m,age:0,target:t,hit:new Set(),damage:shotDamage,
            left:this.k('bounce')+(key==='crossbow'?1:0),dx:sin(a),dz:cos(a)})
        }
      }
    }
    this.shots=this.shots.filter(s=>{
      s.age+=dt
      const back=key==='boomerang'&&s.age>.58
      if(!s.target&&(key==='spell'||key==='lantern')){
        s.target=this.nearest(s,retargetRange,s.hit)
        if(!s.target){s.obj.removeFromParent();return false}
      }
      const to=back?p:s.target
      if(to&&key!=='crossbow'&&(back||key!=='boomerang')){
        const d=dist(s,to)||.001
        s.dx=(to.x-s.x)/d;s.dz=(to.z-s.z)/d
      }
      const speed=key==='crossbow'?22:key==='boomerang'?16:14
      s.x+=s.dx*dt*speed;s.z+=s.dz*dt*speed
      const m=s.obj
      m.position.x=s.x;m.position.z=s.z
      m.position.y+=((s.target?.model.root.position.y??foot(s.x,s.z))+.65-m.position.y)*dt*6
      m.position.y=max(m.position.y,foot(s.x,s.z)+.33)
      m.rotation.y=key==='boomerang'?s.age*19:atan2(s.dx,s.dz)
      let alive=s.age<1.65&&!(back&&dist(s,p)<.51)
      if(key==='boomerang'&&back&&s.age-dt<=.58)s.hit.clear()
      const e=this.nearest(s,.88,s.hit)
      if(e){
        s.hit.add(e)
        if(key==='lantern')this.area(e,2.08,s.damage,tint)
        else this.hit(e,s.damage,tint)
        if(key!=='boomerang'){
          if(s.left<=0)alive=false
          else if(alive){
            s.left--
            s.damage*=.8+.002*max(0,this.k('bounce')-10)
            if(key!=='crossbow'){
              s.target=this.nearest(s,retargetRange,s.hit)
              alive=!!s.target
            }
          }
        }
      }
      if(!alive)m.removeFromParent()
      return alive
    })
  }
  patch(type:Patch['type'],at:Point,r:number,ttl:number,power:number,fallingAcorn=false){
    if(type==='spore'){
      // Expiration and reset both detach the patch, freeing its buffers for reuse.
      let obj=this.spores.find(s=>!s.parent)
      if(!obj)this.spores.push(obj=new SporePatch())
      obj.plant(at.x,at.z,r,ttl)
      this.props.add(obj)
      this.patches.push({x:at.x,z:at.z,obj,type,r,ttl,tick:0,power})
      return
    }
    const c=type==='snare'?0x8bed61:type==='acorn'?0xffc836:0xff371c
    const obj=new T.Group()
    for(const key of ['disk','ring'] as const){const m=part(key,c);m.scale.setScalar(r);obj.add(m)}
    if(type==='danger'){
      const warning=part('warning',0xff4421)
      warning.scale.setScalar(r)
      obj.add(warning)
    }
    let falling:T.Mesh|undefined
    if(fallingAcorn||type==='acorn'){
      falling=part('orb',fallingAcorn?0xbc6826:0xd18734,true)
      falling.scale.set(2,3,2)
      if(fallingAcorn)falling.add(glow(0xff5121,.51))
      falling.position.y=ttl*(fallingAcorn?6:12)
      obj.add(falling)
    }
    if(type==='snare')for(let j=0;j<12;j++){
      const b=part('briar',0x76b43a,true)
      b.position.set(sin(j*PI/6)*r,.15,cos(j*PI/6)*r);obj.add(b)
    }
    obj.position.set(at.x,surface(at.x,at.z)+.086,at.z)
    obj.renderOrder=1
    this.props.add(obj)
    this.patches.push({x:at.x,z:at.z,obj,falling,type,r,ttl,tick:0,power})
  }
  abilities(dt:number){
    const p=this.p
    this.buff=max(0,this.buff-dt);this.barrier=max(0,this.barrier-dt)
    if(this.k('ward')&&this.barrier<=0){
      this.ward.scale.setScalar(.85)
      if(!this.ward.parent)this.props.add(this.ward)
    }else this.ward.removeFromParent()
    const foe=this.nearest(p,9)
    const use=(k:Skill,t:number)=>this.k(k)&&this.ready(k,t)
    if(foe&&dist(foe,p)<5.1&&use('crown',4))this.area(p,5.1+.5*this.k('crown'),240*this.k('crown'),0xff743a)
    if(foe&&use('storm',3.5)){
      const seen=new Set<Enemy>()
      let at:Point=p
      for(let n=0;n<=2*this.k('storm');n++){
        const e=this.nearest(at,10,seen)
        if(!e)break
        for(let k=1;k<13;k++)this.effects.burst(at.x+(e.x-at.x)*k/13,foot(e.x,e.z)+1+.13*sin(k*7),at.z+(e.z-at.z)*k/13,0x8feaff,1)
        seen.add(e);this.hit(e,160*this.k('storm'),0x9adcff);at=e
      }
    }
    if((foe||this.hp<this.maxHp)&&use('phoenix',10)){
      this.area(p,5.2,120*this.k('phoenix'),0xffac53)
      this.hp=min(this.maxHp,this.hp+8*this.k('phoenix'))
    }
    if(foe&&use('acorn',3.65))this.patch('acorn',foe,1.86+this.k('acorn')*.18,.55,(40+22*this.k('acorn'))*this.power)
    if(foe&&use('snare',4.2))this.patch('snare',foe,2.12+this.k('snare')*.14,3,(9+3*this.k('snare'))*this.power)
    if(this.speed>.4&&use('spore',.52))this.patch('spore',p,1.09+.09*this.k('spore'),3.25,(11+6*this.k('spore'))*this.power)
    // Only spend a close-range attack when its area actually reaches a foe.
    const inRange=(r:number)=>this.foes.some(e=>e.hp>0&&dist(p,e)<=r+e.radius)
    if(this.k('ribbon')&&inRange(4.27)&&this.ready('ribbon',3.16))this.area(p,4.27,35+17*this.k('ribbon'),0xff769e,1.75)
    if(use('shout',9)){this.buff=3+scaled(this.k('shout'),10,.48,.01);this.effects.ring(p.x,p.y+.32,p.z,0xfcbf49,4)}
    if(this.k('flurry')&&inRange(2.61)&&this.ready('flurry',1.19))this.area(p,2.61,19+13*this.k('flurry'),0x90e5ff)
    const pulse=this.ready('orbit',.24)
    for(const [j,m] of this.orbits.entries()){
      const a=TAU*j/this.orbits.length+this.time*2.7
      m.position.set(p.x+cos(a)*2.19,p.y+.73+sin(a*3)*.24,p.z+sin(a)*2.19)
      if(pulse)for(const e of this.foes)if(dist(e,m.position)<.87+e.radius)this.hit(e,(16+this.k('firefly')*3)*this.power,0xffdc46)
    }
    this.patches=this.patches.filter(a=>{
      a.ttl-=dt;a.tick-=dt
      if(a.falling)a.falling.position.y=max(0,a.ttl*(a.type==='danger'?6:12))
      if(a.ttl<=0){
        if(a.type==='danger'){
          this.effects.ring(a.x,a.obj.position.y,a.z,0xff542e,a.r)
          this.effects.burst(a.x,a.obj.position.y,a.z,0xff6933,21)
          if(dist(p,a)<a.r)this.hurtPlayer(a.power)
        }else if(a.type==='acorn')this.area(a,a.r,a.power,0xffb62c)
        a.obj.removeFromParent();return false
      }
      if(a.obj instanceof SporePatch)a.obj.animate(a.ttl)
      if((a.type==='snare'||a.type==='spore')&&a.tick<=0){
        for(const e of this.foes)if(dist(a,e)<a.r+e.radius){
          if(a.type==='snare')e.slow=.73
          this.hit(e,a.power,a.type==='spore'?0xe39bff:0xa9eb52)
        }
        a.tick=.47
      }
      return true
    })
  }
  combat(dt:number){
    this.elapsed+=dt;this.spawnIn-=dt
    this.flashes=this.flashes.filter(f=>this.time-f.birth<.64)
    this.hp=min(this.maxHp,this.hp+dt*.25*bonus('spring'))
    if(!this.boss&&this.elapsed>=this.due)this.spawn(true,-this.yaw,8)
    if(this.elapsed>=this.nextEliteAt&&!this.boss&&this.foes.length<MAX_WILD&&!this.foes.some(e=>e.elite&&e.hp>0)){
      this.spawnElite()
    }
    if(this.elapsed>=this.nextAmbushAt&&!this.boss&&this.foes.length<=MAX_WILD-3)this.ambush()
    if(this.elapsed>=this.nextBarrageAt)this.barrage()
    if(this.spawnIn<=0&&this.foes.length<MAX_WILD){
      this.spawn()
      this.spawnIn=waveInterval(this.elapsed,!!this.boss)
    }
    this.enemies(dt)
    if(this.hp<=0){this.returnHome();return}
    this.fire(dt);this.companions(dt);this.abilities(dt)
    if(this.hp<=0){this.returnHome();return}
    this.foes=this.foes.filter(e=>e.hp>0)
    this.collect(dt)
    if(this.relicQueue>0||this.queue>0&&this.elapsed>=this.decision)this.roll()
  }
}
