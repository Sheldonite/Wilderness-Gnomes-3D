import {createServer} from 'vite'
import {open} from '../scripts/inspect.mjs'
import {strict as assert} from 'node:assert'
import {pathToFileURL} from 'node:url'
import {existsSync,mkdirSync} from 'node:fs'
mkdirSync('artifacts',{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'})
await server.listen()
const {p,b}=await open(server.resolvedUrls.local[0],1280,720)
const checks=[]
const capture=m=>checks.push(String(m))
p.on('pageerror',capture)
p.on('console',m=>{if(m.type()==='error')capture(m.text())})
const wait=()=>p.waitForSelector('#loading',{state:'detached',timeout:20000})
const snap=name=>p.screenshot({path:'artifacts/'+name+'.jpg',quality:94})
const click=key=>p.locator('button[data-action="'+key+'"]:visible').click({timeout:6000})
const until=fn=>p.waitForFunction(fn,null,{timeout:7000})
try{
  await wait()
  await snap('intro')
  const names=['wizard','hailey','sheldon','ron','jared'],pets=['mystery','midnight','frankie','tobias','leo']
  assert.equal(await p.locator('.portraits button').count(),names.length)
  // Sample the deformed skin, including paw contact and recovery. The two
  // attacks differ even when the cats have no horizontal movement.
  const cats=await p.evaluate(async()=>{
    const {makeCreature}=await import('/src/creatures.ts')
    return ['mystery','midnight'].map(id=>{
      const model=makeCreature(id)
      const body=model.root.children.find(o=>o.isSkinnedMesh)
      const point=model.root.position.clone()
      const pose=(t,speed,attack,sit=0)=>{
        model.animate(t,speed,attack,sit)
        model.root.updateMatrixWorld(true)
        let floor=Infinity,reach=-Infinity
        for(let i=0;i<body.geometry.attributes.position.count;i++){
          body.getVertexPosition(i,point).applyMatrix4(body.matrixWorld)
          floor=Math.min(floor,point.y)
          reach=Math.max(reach,point.z)
        }
        if(!Number.isFinite(floor+reach)||floor<-.005)throw Error(id+' invalid pose at '+t)
        return {floor,reach}
      }
      const seated=pose(0,0,0,1),rest=pose(.1,0,0)
      const feet=body.skeleton.bones.filter((_,i)=>[13,27,41,55].includes(i))
      const planted=feet.map(b=>b.position.clone())
      let peak,land
      for(let i=1;i<=28;i++){
        const frame=pose(.1+i/80,0,1-i/28)
        if(i===14)peak=frame
        if(i===28)land=frame
        if(id==='midnight'&&feet.some((b,j)=>j>0&&b.position.distanceTo(planted[j])>.001))
          throw Error('Midnight shifted a planted paw during the swat')
      }
      for(let i=1;i<=60;i++)pose(.45+i/60,1,0)
      model.dispose()
      return [seated.floor<.005,rest.floor<.005,peak.floor>.1,peak.reach>rest.reach+.1,land.floor<.005]
    })
  })
  assert.deepEqual(cats,[[true,true,true,true,true],[true,true,false,true,true]])
  console.log('PASS  Mystery pounces, Midnight stays grounded to swat, both land and run')
  for(let i=0;i<names.length;i++){
    await click('hero:'+i)
    await p.waitForFunction(n=>wg.game.hero.root.name===n,names[i])
    assert.equal(await p.evaluate(()=>wg.game.pets[0].model.root.name),pets[i])
    if(i<2){
      const chase=await p.evaluate(testChain=>{
        const g=wg.game
        const setup=()=>{
          g.reset('run')
          g.foes.length=0
          g.pets[0].cd=0
          return g.pets[0]
        }
        const spawn=(x,z)=>Object.assign(g.spawn(false,0,3,'brown'),{x,z,hp:1000})
        const step=(dt=1/80)=>{g.time+=dt;g.companions(dt);g.pose(dt)}
        const ally=setup(),target=spawn(3,.24)
        for(let j=0;j<60&&target.hp===1000;j++)step()
        const x=ally.x,impact=ally.attack
        const root=ally.model.root,body=root.children.find(o=>o.isSkinnedMesh)
        root.updateMatrixWorld(true)
        const point=root.position.clone(),joint=body.geometry.attributes.skinIndex
        let paw=-Infinity
        for(let v=0;v<joint.count;v++){
          const j=joint.getX(v)
          if((j>=13&&j<=16)||(j>=27&&j<=30)){
            body.getVertexPosition(v,point).applyMatrix4(body.matrixWorld)
            paw=Math.max(paw,point.x)
          }
        }
        const connected=target.hp<1000&&paw>=target.x-target.radius
        for(let j=0;j<4;j++)step()
        const held=Math.abs(ally.x-x)<.001&&Math.sin(root.rotation.y)>.98
        for(let j=0;j<28;j++)step()
        const returned=ally.x<x-1
        const hits=[]
        if(testChain){
          // A second target off to the side must not turn the first hit
          // away or make Mystery land between adjacent contacts.
          const cat=setup(),targets=[spawn(3,.24),spawn(3.39,3.18)]
          for(let j=0;j<32&&hits.length<2;j++){
            step(.025)
            const e=targets[hits.length]
            if(e.hp<1000){
              const aim=Math.atan2(e.x-cat.x,e.z-cat.z)
              hits.push(cat.attack>.4&&Math.cos(aim-cat.model.root.rotation.y)>.97)
            }
          }
        }
        g.reset('title')
        return {impact,connected,held,returned,hits}
      },i===0)
      assert.ok(chase.impact>.45&&chase.impact<=.501&&chase.connected&&chase.held&&chase.returned,
        pets[i]+' chase '+JSON.stringify(chase))
      if(i===0)assert.deepEqual(chase.hits,[true,true])
      console.log('PASS  '+pets[i]+' reaches the target on impact, holds facing and returns')
    }
  }
  await until(()=>document.querySelector('.selected .face.jared img')?.naturalWidth>0)
  assert.match(await p.locator('.pair').textContent(),/Jared\s*&\s*Leo/)
  assert.equal(await p.evaluate(async()=>(await import('/src/data.ts')).load().hero),'jared')
  await p.evaluate(()=>{
    const g=wg.game
    g.reset('run')
    g.foes.length=0
    const leo=g.pets[0]
    const step=()=>{g.time+=.025;g.companions(.025);g.collect(.025);g.pose(.025)}
    // A foe on one side and crystals on the other, both beyond pickup range.
    const foe=Object.assign(g.spawn(false,0,4,'brown'),{x:-4,z:0,hp:1000})
    g.drop({x:5,z:0},'xp',8)
    g.drop({x:9,z:0},'xp',12)
    const [near,far]=g.drops
    leo.cd=0
    for(let i=0;i<40&&foe.hp===1000;i++)step()
    if(foe.hp===1000||leo.x>-3||near.pull)throw Error('Leo should attack before fetching')
    g.foes.length=0
    // Collection runs before movement, so sample the gap before the return step.
    let gap=Infinity
    for(let i=0;i<80&&!near.pull;i++){
      gap=Math.hypot(near.x-leo.x,near.z-leo.z)
      step()
    }
    if(!near.pull||gap>.85||g.xp)throw Error('Leo must reach the crystal before sending it home')
    for(let i=0;i<80;i++)step()
    if(g.xp!==8||g.drops.length!==1||g.drops[0]!==far||far.pull)throw Error('Incorrect fetch range or rewards')
    g.reset('title')
  })
  console.log('PASS  Leo attacks, fetches nearby loot and leaves distant drops alone')
  for(const [key,name] of [['1','wizard'],['5','jared'],['ArrowRight','wizard'],['ArrowLeft','jared'],['4','ron']]){
    await p.keyboard.press(key)
    assert.equal(await p.evaluate(()=>wg.game.hero.root.name),name,'Title key '+key)
  }
  console.log('PASS  Jared and Leo, saved selection, number keys and title arrow wraparound')
  await click('start')
  await until(()=>wg.game.kills>0)
  await p.keyboard.down('w');await p.keyboard.press('Space')
  await until(()=>wg.game.p.z< -1)
  await p.keyboard.up('w')
  await p.keyboard.press('Escape')
  assert.equal(await p.evaluate(()=>wg.game.panel),'pause')
  await p.keyboard.press('Escape')
  // Real keydown/keyup events, including a release during a modal. An OS
  // repeat is not a new key press, so movement must not depend on one.
  await p.evaluate(()=>wg.game.reset('run'))
  await p.keyboard.down('w')
  await until(()=>wg.game.p.z<-.2)
  for(const mode of ['upgrade','pause']){
    if(mode==='upgrade')await p.evaluate(()=>{const g=wg.game;g.drop(g.p,'xp',g.next)})
    else await p.keyboard.press('Escape')
    await p.waitForFunction(panel=>wg.game.panel===panel,mode,{timeout:4000})
    const z=await p.evaluate(()=>wg.game.p.z)
    await p.keyboard.press(mode==='upgrade'?'1':'Escape')
    await p.waitForFunction(z=>!wg.game.panel&&wg.game.p.z<z-.2,z,{timeout:4000})
  }
  await p.keyboard.press('Escape')
  await p.keyboard.up('w')
  await p.keyboard.press('Escape')
  assert.equal(await p.evaluate(()=>wg.game.keys.has('KeyW')),false)
  console.log('PASS  held movement survives upgrades and pause, keyup while paused stops it')
  // Force lethal contact on the same frame as a queued level-up, with loot.
  const death=await p.evaluate(()=>{
    const g=wg.game
    g.inv=0;g.hp=1;g.gold=22;g.rocks=2;g.queue=1
    const e=g.spawn(false,0,.2)
    e.x=g.p.x;e.z=g.p.z
    g.tick(.025)
    return [g.state,g.panel,g.hero.root.name,g.pets[0].model.root.name,g.hp,g.maxHp,g.p.x,g.p.z,g.shots.length,g.foes.length,g.drops.length,g.effects.bursts.length,g.queue,g.keys.size]
  })
  assert.deepEqual(death,['market','','ron','tobias',100,100,0,5,0,0,0,0,0,0])
  await until(()=>document.body.dataset.state==='market')
  assert.equal(await p.locator('#panel').isVisible(),false)
  assert.equal(await p.locator('.place .cash').innerText().then(s=>s.replace(/\s+/g,'')),'222')
  await snap('returned')
  console.log('PASS  lethal contact returns the same pair to Newnan with no menu and banks both currencies')
  await p.keyboard.down('w');await until(()=>wg.game.p.z< -3.18);await p.keyboard.up('w')
  await p.keyboard.down('a');await until(()=>wg.game.activeShop?.id==='forge');await p.keyboard.up('a')
  await p.keyboard.press('f')
  await click('buy:crossbow')
  await until(()=>document.querySelector('[data-action="buy:crossbow"]').innerText.includes('Equipped'))
  await p.keyboard.press('Escape')
  // Seed before the game module reads Math.random.
  await p.addInitScript(()=>{
    let seed=4288
    Math.random=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
  })
  await p.reload();await wait()
  assert.match(await p.locator('.loadout').innerText(),/Heartwood Crossbow/i)
  assert.equal(await p.evaluate(()=>wg.game.hero.root.name),'ron')
  await click('market')
  assert.equal(await p.locator('.place .cash').innerText().then(s=>s.replace(/\s+/g,'')),'72')
  await p.evaluate(()=>{
    const g=wg.game
    const stall=g.market.stalls.find(s=>s.id==='outfitter')
    g.p.set(stall.x,0,stall.z)
  })
  await until(()=>wg.game.activeShop?.id==='outfitter')
  await p.keyboard.press('f')
  await click('buy:parcel')
  await until(()=>!!wg.game.buddy)
  await p.keyboard.press('Escape')
  await p.evaluate(()=>wg.game.p.set(0,0,5))
  await p.keyboard.down('w');await until(()=>wg.game.atGate);await p.keyboard.up('w')
  await p.keyboard.press('f')
  await until(()=>wg.game.state==='run')
  assert.deepEqual(await p.evaluate(()=>[wg.game.lvl,wg.game.gold,wg.game.rocks,wg.game.hp]),[1,0,0,100])
  console.log('PASS  walk to Ellis, trade, reload save, and begin a fresh run from the arch')
  await p.evaluate(()=>{const g=wg.game;g.drop(g.p,'xp',g.next);g.tick(.025)})
  await until(()=>wg.game.panel==='upgrade')
  await snap('level')
  await click('roll');await click('choose:1')
  await until(()=>wg.game.panel==='')
  assert.equal(await p.evaluate(()=>Object.keys(wg.game.skills).length),1)
  await p.evaluate(()=>{
    const g=wg.game
    const elites=()=>g.foes.filter(e=>e.elite&&e.hp>0)
    const chests=()=>g.drops.filter(d=>d.kind==='chest')
    const defeat=e=>g.hit(e,1e6,0xffffff)
    g.reset('run')
    for(let i=0;i<26;i++)defeat(g.spawn()) // Cover both former 13-kill milestones.
    if(chests().length)throw Error('Ordinary kill dropped a chest')
    g.nextEliteAt=0
    const chief=g.spawn(true)
    g.tick(.025)
    if(elites().length)throw Error('Elite spawned during a boss fight')
    defeat(chief)
    defeat(g.spawn(true))
    if(chests().length||!g.drops.some(d=>d.kind==='relic'))throw Error('Expected a boss relic without a chest')

    g.reset('run')
    if(!(g.nextEliteAt>=45&&g.nextEliteAt<=55))throw Error('First elite timer did not reset')
    g.elapsed=g.nextEliteAt-.04
    g.tick(.025)
    g.show('pause');g.tick(.1);g.show()
    if(elites().length||g.elapsed>=g.nextEliteAt)throw Error('Elite timer ran early or while paused')
    g.spawnIn=0;g.tick(.025)
    const [elite]=elites()
    if(!elite||elite.boss||chests().length)throw Error('Expected a live elite before any chest')
    const arrived=g.elapsed,next=g.nextEliteAt
    g.nextEliteAt=g.elapsed;g.spawnIn=0;g.tick(.025)
    if(elites().length!==1)throw Error('Two simultaneous elites')
    g.nextEliteAt=next
    defeat(elite);defeat(elite)
    if(chests().length!==1)throw Error('Expected one chest per defeated elite')
    if(!(g.nextEliteAt>=arrived+90&&g.nextEliteAt<=g.elapsed+150))throw Error('Unexpected elite cooldown')
    g.learn('power')
    const [chest]=chests()
    chest.x=g.p.x;chest.z=g.p.z;g.collect(.025)
    if(chests().length||g.gold!==3||g.k('power')!==2)throw Error('Missing elite chest reward')
  })
  console.log('PASS  rare elite timing, exclusive chest drops, collection and boss relics')
  const companions=await p.evaluate(ids=>{
    const g=wg.game
    const snapshot=()=>[g.lvl,g.rank,g.pets.map(pet=>pet.model.root.name)]
    const grant=xp=>{g.drop(g.p,'xp',xp);g.collect(.025)}
    return ids.map(id=>{
      g.select(id)
      g.reset('run')
      const levels=[snapshot()]
      let total=0
      for(let lvl=2;lvl<=15;lvl++){
        total+=g.next
        grant(g.next)
        levels.push(snapshot())
      }
      g.reset('run')
      const reset=snapshot()
      grant(total) // One crystal crossing every flock threshold.
      return {levels,reset,jump:snapshot()}
    })
  },names)
  companions.forEach(({levels,reset,jump},i)=>{
    const expected=Array.from({length:15},(_,index)=>{
      const lvl=index+1
      const count=names[i]==='sheldon'?(lvl>=4?3:lvl>=2?2:1):1
      return [lvl,Math.min(lvl,10),Array(count).fill(pets[i])]
    })
    assert.deepEqual(levels,expected,names[i]+' companion progression')
    assert.deepEqual(reset,expected[0],names[i]+' companion reset')
    assert.deepEqual(jump,expected.at(-1),names[i]+' multi-level reward')
  })
  console.log('PASS  three-Frankie limit, solo companions, rank 10, reset and multi-level XP')
  await p.evaluate(()=>{
    const g=wg.game
    g.reset('run')
    g.spawnIn=g.shootIn=g.pets[0].cd=100
    g.elapsed=g.nextAmbushAt-.04
    g.tick(.025)
    const scouts=()=>g.foes.filter(e=>e.id==='scout')
    if(scouts().length)throw Error('Early scout pack')
    g.tick(.025)
    const pack=scouts()
    if(pack.length!==3||pack[1].timer<=pack[0].timer)throw Error('Missing staggered ambush')
    const e=pack[0]
    e.x=g.p.x;e.z=g.p.z-5;e.timer=0
    g.enemies(.025)
    if(!e.mark?.parent||e.windup<=0)throw Error('Missing charge warning')
    const {x,z,dx,dz}=e
    g.p.x+=2
    for(let i=0;i<20;i++)g.enemies(.025)
    if(e.x!==x||e.z!==z||e.dx!==dx||e.dz!==dz)throw Error('Charge moved or retargeted during warning')
    for(let i=0;i<12;i++)g.enemies(.025)
    if(e.mark||e.charge<=0||e.z<=z)throw Error('Expected charge after warning')

    for(const sidestep of [false,true]){
      g.reset('run')
      g.stick.z=-1
      g.barrage()
      const hp=g.hp
      if(g.patches.length!==3||g.patches.some(a=>!a.falling||a.ttl<.9))throw Error('Missing barrage warning')
      if(sidestep)g.p.x+=3
      for(let i=0;i<46;i++)g.abilities(.025)
      if(g.patches.length||(g.hp===hp)!==sidestep)throw Error('Barrage must hit only inside the marked circles')
    }
  })
  console.log('PASS  staggered scouts, locked charge lanes and avoidable acorn volleys')
  // Every hero / companion pair receives at least one natural upgrade and reaches a real defeat.
  const plays=await p.evaluate(count=>{
    const {ui,game:g}=wg
    const data=[]
    for(let k=0;k<count;k++){
      ui.action('hero:'+k)
      g.reset('run')
      let levels=0,kills=0,t=0
      for(;t<6000&&g.state==='run';t++){
        if(g.panel==='upgrade'){levels++;g.choose(g.offers.findIndex(skill=>skill!=='health'&&skill!=='ward')>=0?g.offers.findIndex(skill=>skill!=='health'&&skill!=='ward'):0)}
        g.tick(.025)
        kills=Math.max(g.kills,kills)
      }
      data.push({levels,kills,sec:t/40,end:g.state,menu:g.panel})
    }
    return data
  },names.length)
  console.log('Simulated runs',plays)
  assert.ok(plays.every(a=>a.kills>=3&&a.levels&&a.menu===''))
  const bosses=await p.evaluate(()=>{
    const g=wg.game
    g.reset('run')
    const orders=[]
    g.hp=g.maxHp=1e5
    for(let k=0;k<6;k++){
      g.due=g.elapsed
      g.tick(.02)
      const e=g.boss
      orders.push(e.id)
      for(let j=0;j<4;j++){
        e.timer=-1;e.x=g.p.x;e.z=g.p.z-4
        for(let i=0;i<74;i++){
          if(g.panel==='upgrade')g.choose(0)
          g.tick(.025)
        }
        if(!g.boss)break
      }
      if(g.boss)g.hit(e,999999,0xff0000)
      for(const d of g.drops){d.x=g.p.x;d.z=g.p.z}
      g.tick(.025)
      if(g.panel==='upgrade')g.choose(0)
      while(g.panel==='upgrade')g.choose(0)
      if(g.boss||g.due-g.elapsed<58)throw Error('schedule')
    }
    if(!g.k('crown'))throw Error('relic')
    g.inv=0;g.hp=1;g.barrier=4
    g.patch('danger',g.p,2,.01,35)
    g.tick(.025)
    return [...orders,g.state,g.panel]
  })
  assert.deepEqual(bosses,['chief','oven','stag','kingFrankie','king','siltbeak','market',''])
  console.log('PASS  upgrade, reroll, six boss fights, relic, and lethal boss hazard')
  await p.evaluate(async()=>{
    const {ground,river,waterLevel}=await import('/src/world.ts')
    const g=wg.game
    g.reset('run')
    g.learn('spore')
    const [inside,outside]=g.foes
    for(const e of [inside,outside]){
      e.x=e.radius+(e===inside?1.17:1.19);e.z=0;e.hp=1000
    }
    const step=()=>{g.time+=.025;g.abilities(.025)}
    g.speed=1;step();g.speed=0
    const first=g.patches[0].obj
    for(let i=0;i<130;i++)step()
    if(Math.abs(1000-inside.hp-7*17*g.power)>.001||outside.hp!==1000)throw Error('Spore damage or reach changed')
    if(first.parent||g.patches.length)throw Error('Expired spore patch still active')

    // Reuse the same visual on low dry ground and then over water after reset.
    g.p.set(-7,0,7);g.speed=1;step()
    if(g.patches[0].obj!==first||first.position.y!==ground(-7,7))throw Error('Floating or unrecycled spore patch')
    g.reset('run')
    if(first.parent)throw Error('Spore patch carried over between runs')
    g.p.set(-6,0,river(-6));g.learn('spore');g.speed=1;step()
    if(g.patches[0].obj!==first||first.position.y!==waterLevel)throw Error('Submerged or unrecycled spore patch')
    g.reset('run')
    g.foes.length=0
    g.p.set(-5,0,river(-5))
    const scout=Object.assign(g.spawn(false,0,4,'scout'),{x:-9,z:river(-9),timer:0})
    g.enemies(.025)
    const lane=scout.mark
    if(!lane||lane.renderOrder<=0||lane.children.some(m=>m.position.y<=waterLevel))
      throw Error('Submerged charge lane')
    g.barrage()
    const warning=g.patches[0].obj
    if(warning.position.y<=waterLevel||warning.renderOrder<=0)throw Error('Submerged impact warning')
    g.reset('market')
  })
  console.log('PASS  Spore Trail damage, reach, reuse and visible river warnings')
  await p.evaluate(async()=>{
    const {profile}=await import('/src/data.ts')
    const {MAX_WILD}=await import('/src/difficulty.ts')
    const g=wg.game
    profile.hero='sheldon';profile.weapon='spell'
    g.reset('run')
    g.p.set(45,0,-9)
    g.drop(g.p,'xp',g.next)
    g.collect(.025)
    const bird=g.pets[1]
    if(!bird||Math.hypot(bird.x-g.p.x,bird.z-g.p.z)>1.5)throw Error('Companion left at the origin')

    profile.hero='ron'
    g.reset('run')
    g.foes.length=0
    const foe=g.spawn(false,0,8,'brown')
    g.learn('ribbon');g.learn('flurry')
    g.abilities(.025)
    if(g.lastCast.ribbon||g.lastCast.flurry)throw Error('Bard attacks fired out of range')
    Object.assign(foe,{hp:1000,x:0,z:-2})
    g.abilities(.025)
    if(!g.lastCast.ribbon||g.lastCast.flurry||foe.hp!==948)throw Error('Flurry ignored Ribbon knockback')
    foe.z=-2
    g.abilities(.025)
    if(!g.lastCast.flurry||foe.hp!==916)throw Error('Missing in-range Flurry')

    for(const weapon of ['spell','lantern','crossbow','boomerang']){
      profile.weapon=weapon
      g.reset('run')
      g.foes.length=0
      const a=g.spawn(false,0,3,'brown'),b=g.spawn(false,Math.PI,4,'brown')
      g.fire(.025)
      const shot=g.shots[0],direction=shot.dz
      if(shot.target!==a)throw Error('Incorrect initial target')
      g.hit(a,1000,0xffffff)
      g.fire(.025)
      if(weapon==='spell'||weapon==='lantern'){
        if(shot.target!==b||shot.dz<=0||shot.left!==0)throw Error('Failed to recover a lost target')
        b.z=50;g.enemies(.025);g.fire(.025)
        if(g.shots.length||shot.obj.parent)throw Error('Homing shot chasing a despawned foe')
      }else if(shot.dz!==direction||!shot.obj.parent)throw Error('Non-homing shot changed course')
    }
    profile.weapon='spell'
    for(const index of [0,1]){
      g.reset('run')
      g.bossIndex=index
      const boss=g.spawn(true,0,5)
      while(g.foes.length<MAX_WILD-1)g.spawn(false,0,15,'brown')
      boss.hp=boss.max*.4;boss.timer=0;boss.move=1
      g.enemies(.025)
      if(g.foes.length!==MAX_WILD)throw Error('Summons did not respect remaining space')
      boss.timer=boss.charge=boss.windup=0;boss.move=3
      g.enemies(.025)
      if(g.foes.length!==MAX_WILD)throw Error('Summons exceeded the crowd cap')
    }
    g.reset('market')
  })
  console.log('PASS  companion spawn, bard range, lost targets, projectile paths and boss summon cap')
  await p.evaluate(async()=>{
    const {game:g,ui}=wg
    const {skills,profile}=await import('/src/data.ts')
    profile.hero='ron' // All bard cards and both projectile charms are eligible.
    profile.weapon='spell'
    profile.sound=false
    g.reset('run')
    const keys=Object.keys(skills)
    for(const k of keys)for(let i=0;i<99;i++)g.learn(k)
    g.bossIndex=1
    const defeatBoss=()=>g.hit(g.spawn(true),1e8,0xffffff)
    defeatBoss()
    const relic=g.drops.find(d=>d.kind==='relic')
    if(!relic)throw Error('Missing relic at rank 99')
    relic.x=g.p.x;relic.z=g.p.z;g.collect(0)
    g.relicQueue+=2
    g.queue=keys.length-3
    g.roll()
    for(let i=0;i<keys.length;i++){
      if(g.panel!=='upgrade'||g.offers.some(k=>g.k(k)!==99)||!ui.dialog().includes('Rank 100/100'))
        throw Error('Expected only final rank offers')
      g.choose(0)
    }
    if(g.panel||g.available().length)throw Error('Maxed abilities still offered')
    defeatBoss()
    if(g.drops.some(d=>d.kind==='relic'))throw Error('Relic dropped after all relics maxed')
    g.drop(g.p,'chest');g.collect(0)
    for(const k of keys){
      g.learn(k)
      if(g.k(k)!==100)throw Error(k+' rank limit failed')
    }
    if(g.maxHp!==2100||g.orbits.length!==11)throw Error('Unexpected health or firefly count')
    g.fire(.025)
    if(g.shots.length!==5||g.shots.some(s=>!Number.isFinite(s.damage)||s.damage<=0))
      throw Error('Unbounded or invalid rank 100 volley')
    g.hurtPlayer(100)
    if(g.hp!==g.maxHp||g.barrier<=g.inv||g.barrier>=3)throw Error('Invalid rank 100 ward')
    g.reset('market')
  })
  console.log('PASS  rank 100 cards, relics, chests, bounded volleys and ward cooldown')
  await p.evaluate(async()=>{
    const {game:g,ui}=wg
    const {goods,profile,cost,load}=await import('/src/data.ts')
    const upgrades={edge:'+600%',trigger:'+500%',heart:'+1000',spring:'+100',boots:'+58%',cloak:'+71%',clover:'+100',stone:'+545%',pet:'+1500%'}
    g.reset('market')
    profile.gold=profile.rocks=10000
    for(const [key,item] of Object.entries(goods)){
      if(!(key in upgrades)&&item.max!==1)throw Error(key+' should be a single unlock')
    }
    for(const [key,total] of Object.entries(upgrades)){
      const item=goods[key],currency=item.rock?'rocks':'gold'
      g.activeShop=g.market.stalls.find(s=>s.id===item.shop)
      g.show('shop')
      profile.rank[key]=99
      const balance=profile[currency]-cost(key)
      ui.action('buy:'+key)
      const saved=load()
      if(saved.rank[key]!==100||saved[currency]!==balance)throw Error(key+' rank 100 purchase was not saved')
      ui.redraw()
      const row=document.querySelector('[data-action="buy:'+key+'"]')
      if(!row.disabled||!row.textContent.includes('100/100'))throw Error(key+' should show as maxed')
      if(!row.querySelector('small').textContent.endsWith(total))throw Error(key+' incorrect total bonus')
      ui.action('buy:'+key)
      if(profile.rank[key]!==100||profile[currency]!==balance)throw Error(key+' exceeded the purchase limit')
    }
    g.reset('run')
    if(g.maxHp!==1100||g.rerolls!==101)throw Error('Missing rank 100 starting bonuses')
    g.hurtPlayer(100)
    if(!(g.hp<g.maxHp&&g.hp>g.maxHp-100))throw Error('Max cloak should reduce damage without granting immunity')
    g.reset('market')
  })
  console.log('PASS  single unlocks, saved rank 100 purchases, cap enforcement and cloak protection')
  if(existsSync('Play Wilderness Gnomes.html')){
    await p.context().setOffline(true)
    await p.goto(pathToFileURL('Play Wilderness Gnomes.html').href)
    await wait()
    assert.equal(await p.evaluate(()=>typeof window.wg),'undefined')
    await click('hero:4')
    await until(()=>document.querySelector('.selected .face.jared img')?.naturalWidth>0)
    await click('start')
    assert.equal(await p.locator('#buddy').textContent(),'Leo')
    await p.waitForFunction(()=>Number(document.getElementById('kills')?.innerText)>0,null,{timeout:7000})
    await snap('offline-combat')
    await p.keyboard.press('Escape')
    await click('exit')
    await p.waitForSelector('.place')
    assert.equal(await p.locator('#panel').isVisible(),false)
    console.log('PASS  packaged HTML opens offline, plays, and returns to market')
  }
  assert.deepEqual(checks,[])
}finally{
  await b.close()
  await server.close()
}
