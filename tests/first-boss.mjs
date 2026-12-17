// Run with node tests/first-boss.mjs [report-name] [seed-offset].
// Only the simulation runs at accelerated speed. Rendering and real controls are
// covered separately in play.mjs and mobile.mjs.
import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const name=process.argv[2]||'first-boss'
const offset=Number(process.argv[3]||0)
assert.match(name,/^[a-zA-Z0-9_-]+$/)
assert.ok(Number.isSafeInteger(offset))
const strategies=['circle','dash','collect','evade','hunt']
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await server.listen()
let browser
try {
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
  const page=await browser.newPage({viewport:{width:960,height:600}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.addInitScript(()=>{
    // game.ts captures Math.random on import. Keep render-only draws (particles,
    // mesh UUIDs etc.) off that stream, so warming a model doesn't change a run.
    let seed=0
    window.seedRun=value=>{seed=value}
    window.cosmeticRandom=Math.random
    Math.random=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#loading',{state:'detached'})
  const heroCount=await page.evaluate(async ()=>{
    Math.random=window.cosmeticRandom
    const {game:g,ui}=window.wg
    const {newProfile,profile,heroes,ids}=await import('/src/data.ts')
    const {MAX_WILD}=await import('/src/difficulty.ts')
    const {hypot,cos,sin,PI,abs,max,min}=Math
    const distance=(a,b=g.p)=>hypot(a.x-b.x,a.z-b.z)
    const seconds=()=>Number(g.elapsed.toFixed(3))
    let row,chief,inPatches
    // Observe damage and the final state before returnHome() clears the run.
    const hurt=g.hurtPlayer.bind(g),abilities=g.abilities.bind(g),home=g.returnHome.bind(g)
    g.abilities=dt=>{inPatches=true;abilities(dt);inPatches=false}
    g.hurtPlayer=damage=>{
      const before=g.hp
      hurt(damage)
      if(g.hp>=before)return
      row.firstHit??=seconds()
      row.hits++
      if(inPatches)row.circleHits++
      else row.contactHits++
      if(g.hp<=0)row.lethal=inPatches?'red circle':'enemy contact'
    }
    function record(){
      Object.assign(row,{seconds:seconds(),level:g.lvl,hp:g.hp,kills:g.kills,gold:g.gold,
        bossHPLeftPct:chief?Number((max(0,chief.hp)*100/chief.max).toFixed(1)):null,
        upgrades:Object.entries(g.skills).map(([key,n])=>key+' '+n).join(' | ')})
    }
    g.returnHome=()=>{record();home()}

    // Decisions use nearby actors and warnings, no future spawns. Circle and
    // dash use the same route. Collect detours for loot. Evade looks for open
    // ground. Hunt also aims to stay close enough to damage the Chief.
    function steer(style,phase,hand){
      const advanced=style==='hunt'||style==='evade'
      const a=phase+hand*.69*g.elapsed
      let x=cos(a),z=sin(a)
      const near=g.foes.filter(e=>distance(e)<9)
      const danger=g.patches.filter(d=>d.type==='danger'&&distance(d)<7)
      if(style==='collect'||advanced){
        const loot=g.drops.filter(d=>!d.pull&&distance(d)<8&&
          (d.kind==='xp'||d.kind==='chest'||(d.kind==='life'&&g.hp<g.maxHp)))
        const cost=d=>distance(d)*(d.kind==='life'?.3:d.kind==='chest'?.65:1)
        const goal=loot.sort((a,b)=>cost(a)-cost(b))[0]
        if(goal){
          const r=distance(goal)||1
          x=(goal.x-g.p.x)/r;z=(goal.z-g.p.z)/r
        }
        if(advanced){
          let best=-Infinity,bx=x,bz=z
          for(let i=0;i<16;i++){
            const dx=cos(i*PI/8),dz=sin(i*PI/8)
            const end={x:g.p.x+dx*2.4,z:g.p.z+dz*2.4}
            g.pushOut(end,.34)
            let score=x*dx+z*dz+.6*(g.stick.x*dx+g.stick.z*dz)
            score-=4*max(0,2.4-distance(end))
            for(const e of near){
              score-=3*max(0,e.radius+2.25-distance(e,end))
              if(e.mark&&e.windup<.55){
                const ex=end.x-e.x,ez=end.z-e.z
                if(ex*e.dx+ez*e.dz>0&&abs(ex*e.dz-ez*e.dx)<e.radius+.7)score-=4
              }
            }
            for(const d of danger)if(d.ttl<.6)score-=6*max(0,d.r+.7-distance(d,end))
            if(style==='hunt'&&g.boss)score-=1.25*abs(distance(g.boss,end)-3.2)
            if(score>best){best=score;bx=dx;bz=dz}
          }
          x=bx;z=bz
        }
      }
      g.stick.x=x;g.stick.z=z
      if(style!=='circle'&&g.dashCD<=0&&g.inv<=0&&(
        near.some(e=>distance(e)<e.radius+1.35&&!e.mark)||
        danger.some(d=>d.ttl<=.3&&distance(d)<d.r+.6))){
        g.evade();row.dashes++
      }
    }
    window.trial=(style,seed,variant)=>ids.map(id=>{
      localStorage.clear()
      Object.assign(profile,newProfile(),{hero:id,sound:false})
      g.time=0
      window.seedRun(seed)
      g.reset('run')
      if(g.lvl!==1||g.hp!==g.maxHp||profile.weapon!=='spell'||profile.gold||profile.rocks||
          Object.keys(profile.rank).length!==1||Object.keys(g.skills).length)throw Error('Unclean start')
      chief=null
      row={hero:heroes[id].name,style,seed,reached:false,beat:false,result:'timeout',
        arrival:null,arrivalHP:null,arrivalMaxHP:null,arrivalLevel:null,arrivalFoes:null,
        firstHit:null,hits:0,contactHits:0,circleHits:0,lethal:'',dashes:0,peakWild:0,
        overCapTicks:0,staleShotTicks:0,slowTicks:0}
      const cadence=style==='hunt'?5:style==='evade'?7:10
      for(let tick=0;tick<40*180;tick++){
        const choosing=g.panel==='upgrade'
        while(g.panel==='upgrade'){
          const order=[...(g.hp<.7*g.maxHp?['health']:[]),'split','ward','spore','firefly',
            'bounce','power','haste','flurry','health','snare','ribbon','shout','acorn','magnet']
          if(style==='hunt'&&g.rerolls&&!g.offers.some(k=>order.slice(0,4).includes(k)))ui.action('roll')
          const choice=order.find(k=>g.offers.includes(k))
          if(!choice)throw Error('Unknown upgrade')
          g.choose(g.offers.indexOf(choice))
        }
        if(g.panel)throw Error('Unexpected panel '+g.panel)
        if(choosing||tick%cadence===0)steer(style,variant*2*PI/5,variant%2?1:-1)
        const {x,z}=g.p
        g.tick(.025)
        if(g.state==='market'){
          row.result=row.reached?'died during fight':'died before boss'
          break
        }
        if(!Number.isFinite(g.p.x+g.p.y+g.p.z+g.hp+g.elapsed)||g.hp<=0)throw Error('Invalid state')
        if(hypot(g.p.x-x,g.p.z-z)<.025)row.slowTicks++
        if(g.shots.some(s=>s.target?.hp<=0))row.staleShotTicks++
        const wild=g.foes.length-Number(!!g.boss)
        row.peakWild=max(row.peakWild,wild)
        if(wild>MAX_WILD)row.overCapTicks++
        if(!chief&&g.boss?.id==='chief'){
          chief=g.boss
          Object.assign(row,{reached:true,arrival:seconds(),arrivalHP:g.hp,arrivalMaxHP:g.maxHp,
            arrivalLevel:g.lvl,arrivalFoes:wild})
        }
        if(g.bossIndex>0){
          if(!chief||chief.hp>0)throw Error('Boss count mismatch')
          row.beat=true;row.result='won'
          break
        }
      }
      if(g.state==='run')record()
      g.show('pause')
      return row
    })
    return ids.length
  })
  const rows=[]
  for(const [i,style] of strategies.entries()){
    for(let v=0;v<5;v++){
      const seed=441+139*(offset+i*5+v)
      rows.push(...await page.evaluate(args=>window.trial(...args),[style,seed,v]))
    }
    console.log(style,rows.length,'runs complete')
  }
  assert.deepEqual(errors,[])
  assert.equal(rows.length,strategies.length*5*heroCount)
  const summary=group=>({
    runs:group.length,reached:group.filter(r=>r.reached).length,beat:group.filter(r=>r.beat).length,
    timeouts:group.filter(r=>r.result==='timeout').length,
    overCap:group.filter(r=>r.overCapTicks).length,staleTarget:group.filter(r=>r.staleShotTicks).length
  })
  console.table(Object.fromEntries(['All',...new Set(rows.map(r=>r.hero)),...strategies].map(key=>
    [key,summary(rows.filter(r=>key==='All'||r.hero===key||r.style===key))])))
  mkdirSync('artifacts',{recursive:true})
  const columns=Object.keys(rows[0])
  const csv=[columns.join(','),...rows.map(r=>columns.map(k=>r[k]??'').join(','))].join('\n')
  writeFileSync('artifacts/'+name+'.csv',csv+'\n')
} finally {
  await browser?.close()
  await server.close()
}
