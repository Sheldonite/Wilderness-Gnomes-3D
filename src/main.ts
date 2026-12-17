import '@fontsource/cinzel/latin-700.css'
import '@fontsource/cinzel/latin-900.css'
import '@fontsource/alegreya/latin-500.css'
import '@fontsource/alegreya-sans/latin-500.css'
import '@fontsource/alegreya-sans/latin-700.css'
import './style.css'
import './touch.css'
import {DefaultLoadingManager} from 'three'
import {profile,ids,asset} from './data'
import {Game} from './game'
import {makeStage} from './stage'
import {UI} from './ui'
import {unlockAudio} from './effects'
import {bindPointers} from './pointers'

function boot(){
  DefaultLoadingManager.setURLModifier(asset)
  const progress=document.querySelector<HTMLProgressElement>('#progress')!
  DefaultLoadingManager.onProgress=(_url,loaded,total)=>{
    progress.max=total
    progress.value=loaded
  }
  const stage=makeStage()
  stage.quality(profile.high)
  const game=new Game(stage.scene)
  const ui=new UI(game,stage.quality)
  const canvas=stage.renderer.domElement
  const movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyQ','KeyE'])
  const keydown=(e:KeyboardEvent)=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
    if(e.repeat)return
    if(e.code==='Enter'&&document.activeElement instanceof HTMLButtonElement)return
    unlockAudio()
    if(e.code==='Escape'){
      if(game.panel==='upgrade')return
      ui.action(game.panel?'close':'settings');return
    }
    const digit=Number(e.key)-1
    // Panels freeze the simulation. Keep tracking movement until keyup so
    // the next tick uses the direction still held when play resumes.
    if(game.state!=='title'&&movementKeys.has(e.code))game.keys.add(e.code)
    if(game.panel){
      if(game.panel==='upgrade'){
        if(digit>=0&&digit<3)ui.action('choose:'+digit)
        if(e.code==='KeyR')ui.action('roll')
      }
      return
    }
    if(game.state==='title'){
      if(e.code==='Enter')ui.action('start')
      if(e.code==='KeyM')ui.action('market')
      if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
        const step=e.code==='ArrowLeft'?-1:1
        ui.action('hero:'+((ids.indexOf(profile.hero)+step+ids.length)%ids.length))
      }
      if(digit>=0&&digit<ids.length)ui.action('hero:'+digit)
      return
    }
    if(e.code==='KeyF')ui.action('use')
    if(e.code==='Space')game.evade()
  }
  window.addEventListener('keydown',keydown)
  window.addEventListener('keyup',e=>game.keys.delete(e.code))
  const release=bindPointers(canvas,game)
  function interrupt(){
    release()
    game.keys.clear()
    if(game.state==='run'&&!game.panel)game.show('pause')
  }
  window.addEventListener('blur',interrupt)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()})
  canvas.addEventListener('webglcontextlost',interrupt)
  let redraw=false,state=game.state
  window.addEventListener('resize',()=>{release();redraw=true})
  canvas.addEventListener('webglcontextrestored',()=>{redraw=true})
  function draw(){
    redraw=false
    if(state!==game.state)release()
    state=game.state
    stage.render(game.time,game.p,game.state,game.yaw,game.zoom)
    if(game.state==='market')game.market.update(game.time,stage.camera,game.p)
    else game.forest.update(game.time,stage.camera,game.p,game.state==='title',profile.high)
    stage.draw()
    ui.update(stage.camera)
  }
  if(import.meta.env.DEV)Object.assign(window,{wg:{game,stage,ui,draw}})
  let then=performance.now()
  function loop(now:number){
    let dt=Math.min(.1,(now-then)/1000);then=now
    if(!game.panel){
      do{game.tick(Math.max(0,Math.min(dt,.025)));dt-=.025}while(dt>0&&!game.panel)
      draw()
    }else if(redraw||ui.revision!==game.changes)draw()
    requestAnimationFrame(loop)
  }
  DefaultLoadingManager.onLoad=()=>{
    draw()
    document.getElementById('loading')?.remove()
    then=performance.now()
    requestAnimationFrame(loop)
    DefaultLoadingManager.onLoad=()=>{}
  }
}
try{boot()}catch(e){
  document.getElementById('loading')!.textContent='Could not start the game. Enable WebGL 2 in your browser and reload.'
  console.error(e)
}
