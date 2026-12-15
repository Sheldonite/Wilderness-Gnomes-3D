import {open} from '../scripts/inspect.mjs'
import {pathToFileURL} from 'node:url'
import {strict as assert} from 'node:assert'
const {p,b}=await open('about:blank',1280,720)
try{
  await p.context().setOffline(true)
  await p.goto(pathToFileURL('Play Wilderness Gnomes.html').href)
  await p.waitForSelector('#loading',{state:'detached'})
  await p.locator('.begin').click()
  const start=Date.now()
  let last='',levelCount=0
  while(Date.now()-start<150000){
    const state=await p.evaluate(()=>({
      scene:document.body.dataset.state,
      modal:document.querySelector('#panel:not([hidden]) h2')?.innerText,
      cards:Array.from(document.querySelectorAll('.card b'),c=>c.innerText),
      time:document.getElementById('time')?.innerText,
      hp:document.getElementById('hp')?.innerText,
      kills:document.getElementById('kills')?.innerText
    }))
    if(state.scene==='market'){
      assert.equal(state.modal,undefined)
      console.log('Real-time offline death returned to market in '+(Date.now()-start)/1000+'s. Upgrades taken: '+levelCount)
      break
    }
    if(state.time&&state.time!==last&&state.time.endsWith('0')){console.log(state);last=state.time}
    if(state.cards.length){
      const i=state.cards.findIndex(k=>/magnet|bramble|ricochet/i.test(k))
      await p.keyboard.press(String(Math.max(i,0)+1));levelCount++
    }
    await p.waitForTimeout(130)
  }
  assert.equal(await p.locator('body').getAttribute('data-state'),'market')
  const wallet=await p.locator('.cash').innerText()
  await p.keyboard.down('w');await p.waitForTimeout(450);await p.keyboard.up('w')
  await p.screenshot({path:'artifacts/offline-death.jpg',quality:92})
  await p.reload()
  await p.locator('.square').click()
  await p.waitForSelector('.cash')
  assert.equal(await p.locator('.cash').innerText(),wallet)
  console.log('Offline balance on reload',wallet)
}finally{await b.close()}
