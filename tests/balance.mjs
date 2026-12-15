import {open} from '../scripts/inspect.mjs'
const {p,b}=await open('http://127.0.0.1:5186/',960,600)
try{
 await p.waitForSelector('#loading',{state:'detached'})
 for(let i=0;i<4;i++){
  const log=await p.evaluate(n=>{
    const {game:g,ui}=window.wg
    ui.action('hero:'+n)
    g.reset('run')
    let log=[],rate=0,seed=441
    const rnd=Math.random
    Math.random=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
    while(g.state==='run'&&g.elapsed<150){
      if(g.panel==='upgrade')g.choose(0)
      if(g.elapsed>=rate){log.push([rate,g.hp,g.lvl,g.kills,g.foes.length,g.boss?.hp.toFixed(),g.gold]);rate+=15}
      if(n===2||n===3){
        const t=g.elapsed
        g.stick.x=Math.cos(.69*t);g.stick.z=Math.sin(.69*t)
      }
      g.tick(.025)
    }
    Math.random=rnd
    return {log,skills:g.skills}
  },i)
  console.log(i,log)
 }
}finally{await b.close()}
