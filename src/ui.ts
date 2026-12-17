import * as T from 'three'
import {profile,heroes,ids,portrait,fmt,skills,gear,merchant,goods,level,cost,save,touch,MAX_UPGRADE_RANK,MAX_SHOTS_PER_CAST,type Gear,type Skill} from './data'
import {Game} from './game'
import {icon,woods} from './icons'
import {tone,track,glow,unlockAudio} from './effects'

const $=(id:string)=>document.getElementById(id)!
const button=(act:string,label:string,cls='',title='')=>`<button data-action="${act}" class="${cls}" ${title?'title="'+title+'" aria-label="'+title+'"':''}>${label}</button>`
const badge=(gold:number,rocks:number)=>`<span class="cash">${icon('coin')}${gold} ${icon('gem')}${rocks}</span>`
function shopEffect(key:string){
  const {desc,bonus,max,unit}=goods[key],rank=level(key)
  if(!bonus)return desc
  const value=(n:number)=>'+'+(unit==='%'?Math.round(bonus(n)*1000)/10+'%':bonus(n))
  return desc+' '+value(rank)+(rank<max?' → '+value(rank+1):'')
}
function mug(id:typeof profile.hero){
  return `<span class="face ${id}" style="--tone:${heroes[id].accent}"><img src="${portrait(id)}" alt="" draggable="false"></span>`
}
const close=button('close',icon('close'),'round close','Close')
const controls=touch
  ? `<div class="controls"><span>Move</span><b>Drag on the left</b><span>Dash</span><b>Tap Dash</b><span>Rotate camera</span><b>Swipe ↔ on the right</b><span>Zoom</span><b>Swipe ↕ on the right</b><span>Trade</span><b>Tap Trade near a stall</b></div>`
  : `<div class="controls"><span>Move</span><b>W A S D</b><span>Dash</span><b>Space</b><span>Rotate camera</span><b>Q / E or drag</b><span>Zoom</span><b>Scroll wheel</b><span>Trade or enter the woods</span><b>F</b><span>Pause</span><b>Esc</b></div>`
const dash=`<div id="dash">${button('dash',icon('wind')+'<span id="dashText">Dash</span> <kbd>Space</kbd>','secondary small','Dash')}</div>`
export class UI{
  home=$('home');hud=$('hud');panel=$('panel');tools=$('tools');labels=$('labels');prompt=$('prompt')
  revision=-1;lastPrompt='';tagNodes:HTMLDivElement[]=[]
  constructor(readonly g:Game,readonly quality:(high:boolean)=>void){
    const actionButton=(target:EventTarget|null)=>target instanceof Element?target.closest<HTMLButtonElement>('button[data-action]'):null
    let secondary:HTMLButtonElement|null=null
    document.addEventListener('pointerdown',e=>{
      secondary=null
      if(touch&&g.walking&&e.button===0&&actionButton(e.target)?.dataset.action==='dash'){
        e.preventDefault()
        this.action('dash')
      }
    })
    // A second thumb may never generate a click. Touch implicitly captures
    // the original target, so also check where the thumb actually lifted.
    document.addEventListener('pointerup',e=>{
      if(e.pointerType!=='touch'||e.isPrimary)return
      const btn=actionButton(e.target)
      secondary=btn
      if(!btn||btn.disabled||btn.dataset.action==='dash'||this.revision!==g.changes)return
      if(btn===actionButton(document.elementFromPoint(e.clientX,e.clientY)))this.action(btn.dataset.action!)
    })
    document.addEventListener('click',e=>{
      const btn=actionButton(e.target)
      if(!btn||btn.disabled)return
      if(e.detail&&(btn===secondary||touch&&btn.dataset.action==='dash'))return
      btn.blur()
      this.action(btn.dataset.action!)
    })
  }
  async share(){
    const url=document.querySelector<HTMLMetaElement>('meta[property="og:url"]')!.content
    if(navigator.share){
      try{await navigator.share({title:document.title,url});return}
      catch(error){if(error instanceof DOMException&&error.name==='AbortError')return}
    }
    try{
      await navigator.clipboard.writeText(url)
      this.g.notice('Game link copied')
    }catch{window.prompt('Copy the game link',url)}
  }
  action(act:string){
    const g=this.g
    unlockAudio()
    const [task,key]=act.split(':')
    switch(task){
      case 'share':void this.share();break
      case 'hero':g.select(ids[+key]);tone('select');break
      case 'start':g.reset('run');tone('buy');break
      case 'market':g.reset('market');tone('select');break
      case 'home':g.reset('title');break
      case 'gear':g.show('gear');break
      case 'close':if(g.panel!=='upgrade')g.show();break
      case 'settings':g.show(g.state==='title'?'options':'pause');break
      case 'exit':g.returnHome();break
      case 'audio':profile.sound=!profile.sound;unlockAudio();track(g.state==='title'?'':g.boss?g.nextBoss[2]:'woods');tone('coin');save();g.changes++;break
      case 'graphics':profile.high=!profile.high;this.quality(profile.high);save();g.changes++;break
      case 'dash':g.evade();break
      case 'use':
        if(!g.panel&&g.state==='market'){
          if(g.atGate)g.reset('run')
          else if(g.activeShop)g.show('shop')
        }
        break
      case 'choose':g.choose(+key);break
      case 'roll':if(g.panel==='upgrade'&&!g.relicQueue&&g.rerolls){g.rerolls--;g.roll();tone('select')}break
      case 'equip':if(level(key)&&key in gear){profile.weapon=key as Gear;save();tone('select');g.show()}break
      case 'buy':{
        const item=goods[key],cur=item.rock?'rocks':'gold'
        if(g.panel!=='shop'||item.shop!==g.activeShop?.id)return
        if(level(key)<item.max){
          if(profile[cur]<cost(key))return
          profile[cur]-=cost(key);profile.rank[key]=level(key)+1
        }else if(item.max>1)return
        if(key in gear)profile.weapon=key as Gear
        if(key==='parcel'||key==='wanderer'){
          profile.buddy=profile.buddy===key?'':key
          g.equipBuddy()
        }
        if(key==='trail')profile.trail=!profile.trail
        if(key==='honey'||key==='violet'){
          profile.aura=profile.aura===key?'':key
          g.aura.removeFromParent()
          if(profile.aura){
            g.aura=glow(key==='honey'?0xffaf2e:0xb168ff,2.4)
            g.actors.add(g.aura)
          }
        }
        tone('buy');save();g.changes++;break
      }
    }
  }
  menu(){
    const h=heroes[profile.hero]
    return `<section class="camp">
      ${woods}
      <h1><span>Wilderness</span><strong>Gnomes</strong></h1>
      <div class="divider"><i></i>${icon('acorn')}<i></i></div>
      <div class="eyebrow">Choose your wanderer</div>
      <div class="portraits">${ids.map((id,i)=>button('hero:'+i,mug(id)+'<span>'+heroes[id].name+'</span>',id===profile.hero?'selected':'','Play as '+heroes[id].name)).join('')}</div>
      <div class="perk">${h.trait}</div>
      ${button('gear',icon(profile.weapon==='sword'?'sword':'spark')+gear[profile.weapon][0]+icon('down'),'loadout','Change starting arm')}
      ${button('start','Enter the woods '+icon('enter'),'primary begin')}
      ${button('market',icon('shop')+'Market square','secondary square')}
    </section>
    <div class="pair"><span>${icon('paw')} ${h.name} <em>&amp;</em> ${h.buddy}</span></div>`
  }
  dialog(){
    const g=this.g
    let content=''
    switch(g.panel){
      case 'pause':
      case 'options':{
        const pause=g.panel==='pause'
        content=`${close}<h2>${pause?'Paused':'Settings'}</h2>
          <div class="toggles">${button('audio','Sound • '+(profile.sound?'On':'Off'),'secondary')}${button('graphics','Graphics • '+(profile.high?'High':'Light'),'secondary')}</div>
          ${controls}
          ${g.state==='run'?`<p>${Object.keys(g.skills).map(k=>skills[k as Skill][0]+' '+g.k(k as Skill)).join('  ·  ')||gear[profile.weapon][0]}</p>`:''}
          ${button('close',pause?'Resume':'Done','primary')}
          ${g.state==='run'?button('exit','Bank loot and return to Newnan','plain'):g.state==='market'?button('home','Change wanderer','plain'):''}`
        break
      }
      case 'gear':{
        content=close+'<h2>Starting arm</h2><div class="rows">'+(Object.keys(gear) as Gear[]).map(k=>{
          const [name,desc]=gear[k]
          return button(level(k)?'equip:'+k:'market',`<span><b>${name}</b><small>${desc}</small></span><strong>${!level(k)?'At Ellis’s stall':profile.weapon===k?'Equipped':'Equip'}</strong>`,'row')
        }).join('')+'</div>'
        break
      }
      case 'upgrade':{
        content=`<div class="eyebrow">Level ${g.lvl} &nbsp; ◆ &nbsp; ${heroes[profile.hero].buddy} · Rank ${g.rank}</div><h2>${g.relicQueue?'Choose a boss relic':'Choose an upgrade'}</h2>
        <div class="cards">${g.offers.map((k,i)=>{
          const [name,desc,symbol]=skills[k],rank=g.k(k)+1
          const effect=k==='split'&&rank>=MAX_SHOTS_PER_CAST?'Spread one extra shot’s damage across the volley.':
            k==='bounce'&&profile.weapon==='boomerang'?'Increase boomerang damage by 13%.':desc
          return button('choose:'+i,`<kbd>${i+1}</kbd>${icon(symbol)}<small>Rank ${rank}/${MAX_UPGRADE_RANK}</small><b>${name}</b><span>${effect}</span>`,'card')
        }).join('')}</div>
        ${g.relicQueue?'':g.rerolls?button('roll','Reroll  ·  '+g.rerolls+' left','secondary'):'<small>No rerolls left</small>'}`
        break
      }
      case 'shop':{
        const id=g.activeShop!.id,[name,title]=merchant[id]
        content=`${close}<div class="eyebrow">${name}  ·  Newnan</div><h2>${title}</h2>${badge(profile.gold,profile.rocks)}
        <div class="rows">${Object.keys(goods).filter(k=>goods[k].shop===id).map(k=>{
          const it=goods[k],owned=level(k)>=it.max,eq=k===profile.weapon||profile.buddy===k||profile.aura===k||k==='trail'&&profile.trail
          const what=owned?(k in gear?eq?'Equipped':'Equip':id==='outfitter'?eq?'Remove':'Wear':'Max'):(icon(it.rock?'gem':'coin')+cost(k))
          const disabled=owned?!(k in gear||id==='outfitter')||k===profile.weapon:cost(k)>profile[it.rock?'rocks':'gold']
          return `<button class="row" data-action="buy:${k}" ${disabled?'disabled':''}><span><b>${it.name} ${it.max>1?'· '+level(k)+'/'+it.max:''}</b><small>${shopEffect(k)}</small></span><strong>${what}</strong></button>`
        }).join('')}</div>`
      }
    }
    return '<section class="sheet '+g.panel+'">'+content+'</section>'
  }
  redraw(){
    const g=this.g,home=g.state==='title',market=g.state==='market'
    this.home.hidden=!home;this.hud.hidden=home
    this.panel.hidden=!g.panel
    const shopScroll=this.panel.querySelector('.shop')?.scrollTop
    this.panel.innerHTML=g.panel?this.dialog():''
    if(g.panel==='shop'&&shopScroll)this.panel.firstElementChild!.scrollTop=shopScroll
    this.tools.innerHTML=(home?button('share',icon('share'),'round','Share game'):'')+
      button('audio',icon(profile.sound?'sound':'mute'),'round',profile.sound?'Mute sound':'Enable sound')+
      button('settings',icon(home?'settings':'pause'),'round',home?'Settings and controls':'Pause')
    document.body.dataset.state=g.state
    this.labels.replaceChildren();this.tagNodes=[]
    if(home){this.home.innerHTML=this.menu();return}
    const h=heroes[profile.hero]
    if(market){
      this.hud.innerHTML=`<div class="place"><h2>Newnan Market Square</h2>${badge(profile.gold,profile.rocks)}</div>
        <div class="town-actions">${button('home',mug(profile.hero)+h.name,'secondary small','Change wanderer')}${button('start','Enter the woods '+icon('enter'),'primary small')}</div>${touch?dash:''}`
      if(touch)this.hud.querySelector('.town-actions')!.append(this.prompt)
      for(const [name,label] of [...g.market.stalls.map(s=>merchant[s.id]),['','Woods']]){
        const tag=document.createElement('div')
        tag.className='marker';tag.innerHTML=label+'<small>'+name+'</small>'
        this.labels.append(tag);this.tagNodes.push(tag)
      }
    }else this.hud.innerHTML=`
      <div class="stats">${mug(profile.hero)}<section>
      <div class="rowtext"><b>${h.name}</b> <span id="lvl"></span></div>
      <div class="bar life"><i id="health"></i><span id="hp"></span></div>
      <div class="bar"><i id="xp"></i></div>
      <div class="petinfo">${icon('paw')}<b id="buddy">${h.buddy}</b> <span id="rank"></span></div>
      </section></div>
      <div class="clock"><b id="time"></b><span id="boss"></span><div class="bar life" id="bossBar"><i id="bossHP"></i></div></div>
      <div id="direction" hidden>${icon('enter')}</div>
      <div id="elite" hidden>Elite<div class="bar"><i id="eliteHP"></i></div></div>
      <div class="treasury">${icon('coin')}<b id="gold"></b>${icon('gem')}<b id="rocks"></b> ${icon('sword')}<b id="kills"></b></div>
      ${dash}
      <div id="load">${icon(profile.weapon==='sword'?'sword':'spark')}${gear[profile.weapon][0]}</div>`
  }
  update(camera:T.Camera){
    const g=this.g
    if(this.revision!==g.changes){this.redraw();this.revision=g.changes}
    $('hurt').style.opacity=String(g.hurt*2.56)
    const toast=$('toast')
    if(g.messageTime>0&&toast.textContent!==g.message)toast.textContent=g.message
    toast.hidden=!!g.panel||!g.messageTime
    this.prompt.hidden=g.state!=='market'||!!g.panel||(touch&&g.atGate)
    if(g.state==='title')return
    const label=(id:string,text:string|number)=>{const el=$(id);if(el.textContent!==String(text))el.textContent=String(text)}
    if(touch||g.state==='run'){
      label('dashText',g.dashCD>0?g.dashCD.toFixed(1)+'s':'Dash')
      $('dash').classList.toggle('cooldown',g.dashCD>0)
    }
    if(g.state==='market'){
      const msg=g.atGate?'Enter the woods':g.activeShop?'Trade with '+merchant[g.activeShop.id][0]:''
      const action=msg?button('use','<kbd>F</kbd> '+msg,'secondary small'):'<div class="hint">Walk up to a stall to trade</div>'
      if(action!==this.lastPrompt){this.prompt.innerHTML=action;this.lastPrompt=action}
      const pts=[...g.market.stalls,{x:0,z:-10}]
      pts.forEach(({x,z},i)=>{
        const v=new T.Vector3(x+Math.sign(x)*.82,i===4?2.2:3.64,z-(i===4?0:1.95)).project(camera)
        const node=this.tagNodes[i]
        node.hidden=g.market.stalls[i]?.occluded||v.z>1||v.z<0||Math.abs(v.x)>.92||Math.abs(v.y)>.81
        node.style.left=50*(1+v.x)+'%';node.style.top=50*(1-v.y)+'%'
      })
      return
    }
    const projection=new T.Vector3()
    const elite=g.foes.find(e=>e.elite&&e.hp>0)
    const eliteTag=$('elite')
    eliteTag.hidden=!elite
    if(elite){
      const v=projection.copy(elite.model.root.position)
      v.y+=elite.radius*2.75
      v.project(camera)
      eliteTag.hidden=v.z>1||v.z<0||Math.abs(v.x)>1||Math.abs(v.y)>1
      eliteTag.style.left=50*(1+v.x)+'%'
      eliteTag.style.top=50*(1-v.y)+'%'
      $('eliteHP').style.width=100*elite.hp/elite.max+'%'
    }
    while(this.tagNodes.length<g.flashes.length){
      const tag=document.createElement('div')
      tag.className='damage'
      this.labels.append(tag);this.tagNodes.push(tag)
    }
    this.tagNodes.forEach((tag,i)=>{
      const f=g.flashes[i]
      if(!f){tag.hidden=true;return}
      const time=(g.time-f.birth)/.64
      const v=projection.copy(f.position)
      v.y+=.84*time;v.project(camera)
      tag.hidden=v.z>1||v.z<0
      tag.style.transform='translate(-50%,-100%) scale('+(1.18-.3*time)+')'
      tag.style.left=50*(1+v.x)+'%';tag.style.top=50*(1-v.y)+'%'
      tag.style.opacity=String(Math.min(1,(1-time)*3))
      tag.style.color=f.value>70?'#ffd26a':'#ffedc9'
      if(tag.textContent!==String(f.value))tag.textContent=String(f.value)
    })
    label('time',fmt(g.elapsed));label('hp',Math.ceil(g.hp)+' / '+g.maxHp);label('lvl','Lv. '+g.lvl)
    $('health').style.width=100*g.hp/g.maxHp+'%';$('xp').style.width=100*g.xp/g.next+'%'
    label('buddy',heroes[profile.hero].buddy+(g.pets.length>1?' ×'+g.pets.length:''))
    label('rank','Rank '+g.rank);label('gold',g.gold);label('rocks',g.rocks);label('kills',g.kills)
    label('boss',g.nextBoss[1]+(g.boss?'':' in '+fmt(Math.ceil(g.due-g.elapsed))))
    $('bossBar').hidden=!g.boss
    const arrow=$('direction')
    arrow.hidden=true
    if(g.boss){
      $('bossHP').style.width=100*g.boss.hp/g.boss.max+'%'
      const v=projection.copy(g.boss.model.root.position).project(camera)
      if(v.z>1||Math.abs(v.x)>.94||Math.abs(v.y)>.88){
        const a=Math.atan2(g.boss.x-g.p.x,g.boss.z-g.p.z)-g.yaw
        const x=Math.sin(a),y=Math.cos(a),r=Math.min(innerWidth*.43/Math.abs(x),innerHeight*.35/Math.abs(y))
        arrow.hidden=false
        arrow.style.transform='translate(-50%,-50%) translate('+r*x+'px,'+r*y+'px) rotate('+Math.atan2(y,x)+'rad)'
      }
    }
  }
}
