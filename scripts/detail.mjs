import {open} from './inspect.mjs'
const {p,b}=await open('http://127.0.0.1:5186',1280,720)
try{
 await p.waitForSelector('#loading',{state:'detached'})
 const snap=async id=>{await p.waitForTimeout(240);await p.screenshot({path:'artifacts/'+id+'.jpg',quality:91})}
 await snap('wide')
 await p.evaluate(()=>{const g=wg.game;g.reset('run');g.p.set(0,.1,-8);g.zoom=.84;g.messageTime=0})
 await snap('bridge')
 await p.evaluate(()=>{const g=wg.game;g.elapsed=60;g.p.set(18,0,-4);g.learn('firefly');g.learn('ward');g.learn('snare');g.yaw=1.22})
 await snap('boss')
 await p.evaluate(()=>{const g=wg.game;g.lvl++;g.queue=1;g.roll()})
 await snap('offer')
 await p.evaluate(()=>{const g=wg.game;g.reset('market');g.gold=33;g.p.set(-3.28,0,-3.57);})
 await snap('stall')
 await p.keyboard.press('f');await snap('trade')
 await p.evaluate(()=>{wg.game.reset('title')})
 await p.setViewportSize({width:390,height:844});await snap('portrait')
 await p.setViewportSize({width:1024,height:768});await snap('square')
}finally{await b.close()}
