import {open} from './inspect.mjs'
import {pathToFileURL} from 'node:url'
const local=process.argv.includes('offline')
const {p,b}=await open(local?pathToFileURL('Play Wilderness Gnomes.html').href:'http://127.0.0.1:5186/',1440,900)
try{
  await p.waitForSelector('#loading',{state:'detached',timeout:14000})
  const snap=async id=>{
    await p.waitForTimeout(400)
    await p.screenshot({path:'artifacts/'+id+'.jpg',quality:94})
  }
  await snap('title')
  const count=await p.locator('.portraits button').count()
  for(let i=2;i<=count;i++){
    await p.keyboard.press(String(i));await snap('title'+i)
  }
  await p.keyboard.press('1')
  await p.keyboard.press('m');await snap('market')
  await p.locator('[data-action="start"]:visible').click()
  await snap('fight')
  await p.waitForTimeout(2300)
  if(!local)console.log(await p.evaluate(()=>[wg.game.elapsed,wg.game.hp,wg.game.kills,wg.stage.renderer.info.render]))
  await snap('run')
  await p.keyboard.press('Escape');await snap('pause')
}finally{await b.close()}
