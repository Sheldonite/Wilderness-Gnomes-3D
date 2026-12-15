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
  const names=['wizard','hailey','sheldon','ron'],pets=['mystery','midnight','frankie','tobias']
  for(let i=0;i<4;i++){
    await click('hero:'+i)
    await p.waitForFunction(n=>wg.game.hero.root.name===n,names[i])
    assert.equal(await p.evaluate(()=>wg.game.pets[0].model.root.name),pets[i])
  }
  await click('start')
  await until(()=>wg.game.kills>0)
  await p.keyboard.down('w');await p.keyboard.press('Space')
  await until(()=>wg.game.p.z< -1)
  await p.keyboard.up('w')
  await p.keyboard.press('Escape')
  assert.equal(await p.evaluate(()=>wg.game.panel),'pause')
  await p.keyboard.press('Escape')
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
  // Every hero / companion pair receives at least one natural upgrade and reaches a real defeat.
  const plays=await p.evaluate(()=>{
    const {ui,game:g}=wg
    const data=[],original=Math.random
    let seed=4288
    Math.random=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
    for(let k=0;k<4;k++){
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
    Math.random=original
    return data
  })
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
  if(existsSync('Play Wilderness Gnomes.html')){
    await p.context().setOffline(true)
    await p.goto(pathToFileURL('Play Wilderness Gnomes.html').href)
    await wait()
    assert.equal(await p.evaluate(()=>typeof window.wg),'undefined')
    await click('hero:1')
    await click('start')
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
