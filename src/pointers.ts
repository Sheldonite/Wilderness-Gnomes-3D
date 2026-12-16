import {MathUtils} from 'three'
import type {Game} from './game'

export function bindPointers(canvas:HTMLCanvasElement,game:Game){
  const pad=document.getElementById('stick')!
  const thumb=pad.querySelector('i')!
  let movement:PointerEvent|undefined,view:PointerEvent|undefined
  let axis:'turn'|'zoom'|undefined
  const zoom=(delta:number)=>{game.zoom=MathUtils.clamp(game.zoom+delta,.58,1.39)}

  // Assign a thumb on contact. Crossing the middle never switches its role.
  canvas.addEventListener('pointerdown',e=>{
    if(!game.walking)return
    const touch=e.pointerType==='touch'
    if(touch&&e.clientX<innerWidth*.5){
      if(movement)return
      movement=e
      pad.style.left=e.clientX+'px'
      pad.style.top=e.clientY+'px'
      pad.classList.add('held')
    }else{
      if(view)return
      view=e
      axis=touch?undefined:'turn'
    }
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove',e=>{
    // An existing thumb can change direction while choosing an upgrade.
    // New contacts belong to the overlay. Don't accumulate camera movement.
    if(movement?.pointerId===e.pointerId){
      const x=e.clientX-movement.clientX,z=e.clientY-movement.clientY
      const distance=Math.hypot(x,z),scale=Math.min(1,32/(distance||1))
      game.stick.x=distance<7?0:x
      game.stick.z=distance<7?0:z
      thumb.style.transform='translate('+x*scale+'px,'+z*scale+'px)'
    }else if(view?.pointerId===e.pointerId){
      if(!game.walking){view=e;return}
      const dx=e.clientX-view.clientX,dy=e.clientY-view.clientY
      if(!axis){
        if(Math.hypot(dx,dy)<5)return
        axis=Math.abs(dx)>=Math.abs(dy)?'turn':'zoom'
      }
      if(axis==='zoom')zoom(dy*.004)
      else game.yaw-=dx*(e.pointerType==='touch'?.012:.006)
      view=e
    }
  })
  function release(e?:PointerEvent){
    if(movement&&(!e||e.pointerId===movement.pointerId)){
      movement=undefined
      game.stick.x=game.stick.z=0
      pad.classList.remove('held')
      pad.style.left=pad.style.top=thumb.style.transform=''
    }
    if(!e||e.pointerId===view?.pointerId)view=undefined
  }
  canvas.addEventListener('pointerup',release)
  canvas.addEventListener('pointercancel',release)
  canvas.addEventListener('lostpointercapture',release)
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('wheel',e=>{if(game.walking)zoom(e.deltaY*.0007)})
  return ()=>release()
}
