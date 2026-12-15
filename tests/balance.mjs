import {createServer} from 'vite'
import {chromium} from 'playwright-core'

// Run the real simulation in an isolated profile. Set the seed before importing game.ts,
// which caches Math.random, and restart it for each character and scenario.
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
try{
  const page=await browser.newPage({viewport:{width:960,height:600}})
  await page.addInitScript(()=>{
    let seed=0
    window.seedRun=value=>{seed=value}
    Math.random=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#loading',{state:'detached'})
  const seeds=Number(process.argv[2]||3)
  for(const scenario of ['idle','circle','dodge','geared']){
    const runs=await page.evaluate(async ({scenario,seeds})=>{
      const {profile,newProfile,ids,goods}=await import('/src/data.ts')
      const {game:g}=window.wg,rows=[]
      for(let seed=0;seed<seeds;seed++)for(const id of ids){
        Object.assign(profile,newProfile(),{hero:id,sound:false})
        if(scenario==='geared'){
          for(const k of ['edge','trigger','heart','spring','boots','cloak','pet','stone'])profile.rank[k]=goods[k].max
          profile.weapon='lantern'
        }
        // Movement and companion orbits also depend on time spent on the title screen.
        g.time=0
        window.seedRun(441+seed*139)
        g.reset('run')
        let t=0,level=1,kills=0,bosses=0,hits=0,birds=0,firstHit=null
        const limit=scenario==='idle'?90:150
        for(;t<40*limit&&g.state==='run';t++){
          while(g.panel==='upgrade'){
            const order=['storm','crown','phoenix',...(g.hp<.65*g.maxHp?['health']:[]),'split','power','haste','firefly','ward','spore','bounce']
            const best=order.find(k=>g.offers.includes(k))
            g.choose(Math.max(0,g.offers.indexOf(best)))
          }
          if(scenario!=='idle'){
            g.stick.x=Math.cos(.69*g.elapsed)
            g.stick.z=Math.sin(.69*g.elapsed)
          }
          if(scenario==='dodge'&&g.dashCD<=0&&g.inv<=0){
            const near=(e,r)=>Math.hypot(e.x-g.p.x,e.z-g.p.z)<r
            if(g.foes.some(e=>near(e,e.radius+1.1))||
              g.patches.some(a=>a.type==='danger'&&a.ttl<.25&&near(a,a.r+.45)))g.evade()
          }
          const hp=g.hp
          g.tick(.025)
          if(g.hp<hp||g.state==='market'){hits++;firstHit??=Math.round(t/40)}
          level=Math.max(level,g.lvl)
          kills=Math.max(kills,g.kills)
          bosses=Math.max(bosses,g.bossIndex)
          birds=Math.max(birds,g.pets.length)
        }
        rows.push({id,seconds:t/40,level,kills,hits,firstHit,bosses,birds})
      }
      return rows
    },{scenario,seeds})
    const mean=k=>+(runs.reduce((n,r)=>n+r[k],0)/runs.length).toFixed(1)
    console.log(scenario,{runs:runs.length,seconds:mean('seconds'),kills:mean('kills'),hits:mean('hits'),reachedChief:runs.filter(r=>r.seconds>=60).length,beatChief:runs.filter(r=>r.bosses>0).length,maxFlock:Math.max(...runs.map(r=>r.birds))})
    if(process.argv.includes('--details'))console.table(runs)
  }
}finally{await browser.close();await server.close()}
