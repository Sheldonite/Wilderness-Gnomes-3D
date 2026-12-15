import '@fontsource/cinzel/latin-700.css'
import '@fontsource/cinzel/latin-900.css'
import '@fontsource/alegreya/latin-500.css'
import '@fontsource/alegreya-sans/latin-500.css'
import '@fontsource/alegreya-sans/latin-700.css'
import './style.css'
import * as T from 'three'
import {profile,ids,asset} from './data'
import {Game} from './game'
import {makeStage} from './stage'
import {UI} from './ui'
import {unlockAudio} from './effects'

function boot(){
  T.DefaultLoadingManager.setURLModifier(asset)
  const progress=document.querySelector<HTMLProgressElement>('#progress')!
  T.DefaultLoadingManager.onProgress=(_url,loaded,total)=>{
    progress.max=total
    progress.value=loaded
  }
  const stage=makeStage()
  stage.quality(profile.high)
  const game=new Game(stage.scene)
  const ui=new UI(game,stage.quality)
  const canvas=stage.renderer.domElement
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
      if(e.code==='ArrowRight'||e.code==='ArrowLeft')ui.action('hero:'+((ids.indexOf(profile.hero)+(e.code==='ArrowLeft'?3:1))%4))
      if(digit>=0&&digit<4)ui.action('hero:'+digit)
      return
    }
    if(e.code==='KeyF')ui.action('use')
    if(e.code==='Space')game.evade()
    game.keys.add(e.code)
  }
  window.addEventListener('keydown',keydown)
  window.addEventListener('keyup',e=>game.keys.delete(e.code))
  window.addEventListener('blur',()=>{
    game.keys.clear()
    if(game.state==='run'&&!game.panel)game.show('pause')
  })
  let drag=-1,x=0,z=0,steer=false
  canvas.addEventListener('pointerdown',e=>{
    if(!game.walking)return
    drag=e.pointerId;x=e.clientX;z=e.clientY
    steer=e.pointerType==='touch'&&x<innerWidth*.56
    canvas.setPointerCapture(drag)
  })
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag||!game.walking)return
    if(steer){
      game.stick.x=e.clientX-x;game.stick.z=e.clientY-z
      if(Math.hypot(game.stick.x,game.stick.z)<9)game.stick.x=game.stick.z=0
    }else{
      game.yaw-=(e.clientX-x)*.006
      x=e.clientX
    }
  })
  canvas.addEventListener('lostpointercapture',()=>{drag=-1;game.stick.x=game.stick.z=0})
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('wheel',e=>{
    if(game.walking)game.zoom=T.MathUtils.clamp(game.zoom+e.deltaY*.0007,.58,1.39)
  })
  function draw(){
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
    }else if(ui.revision!==game.changes)draw()
    requestAnimationFrame(loop)
  }
  T.DefaultLoadingManager.onLoad=()=>{
    draw()
    document.getElementById('loading')?.remove()
    then=performance.now()
    requestAnimationFrame(loop)
    T.DefaultLoadingManager.onLoad=()=>{}
  }
}
try{boot()}catch(e){
  document.getElementById('loading')!.textContent='Could not start the game. Enable WebGL 2 in your browser and reload.'
  console.error(e)
}
