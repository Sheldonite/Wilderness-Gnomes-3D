import type {HeroId} from './wanderers'
import type {CreatureId} from './creatures'

export const touch=globalThis.matchMedia?.('(pointer: coarse)').matches??false

export const heroes:Record<HeroId,{name:string;pet:CreatureId;buddy:string;trait:string;accent:string}>={
  wizard:{name:'Nick',pet:'mystery',buddy:'Mystery',trait:'+15% spell and ability power',accent:'#b3462c'},
  hailey:{name:'Hailey',pet:'midnight',buddy:'Midnight',trait:'+10% speed and +35% crystal reach',accent:'#75559f'},
  sheldon:{name:'Sheldon',pet:'frankie',buddy:'Frankie',trait:'+25 health and one extra reroll',accent:'#3f7c78'},
  ron:{name:'Ron',pet:'tobias',buddy:'Tobias',trait:'Three exclusive bard abilities',accent:'#ab722c'},
  jared:{name:'Jared',pet:'leo',buddy:'Leo',trait:'Leo fetches nearby loot',accent:'#a64367'}
}
export const ids=Object.keys(heroes) as HeroId[]
export const asset = (globalThis as typeof globalThis & { wgAsset?: (path:string)=>string }).wgAsset ?? ((path:string)=>path)
export const portrait=(id:HeroId)=>asset('./ui/portrait-'+heroes[id].name.toLowerCase()+'.png')
export const bosses=[
  ['chief','Squirrel Chief','chief'],['oven','Oven','oven'],['stag','Wonky','stag'],
  ['kingFrankie','King Frankie','buzzard'],['king','King Rumbles','king'],['siltbeak','Siltbeak, Keeper of the Crossing','stag']
] as const
export const gear={
  spell:['Spell Charm','Cast a homing bolt at the closest foe.',0x58dcff, .85,36],
  crossbow:['Heartwood Crossbow','Pierce through two foes in a line.',0xffb44d,1.15,56],
  boomerang:['Timber Boomerang','Cut through a pack and circle back.',0xff923b,1.05,30],
  lantern:["Will-o’-Wisp Lantern",'Burst into a cloud of sparks on impact.',0xff7c32,1.2,48],
  sword:['Briarblade Sword','Sweep nearby enemies and recover health.',0x64ffb8,.75,52]
} as const
export type Gear=keyof typeof gear
export const merchant={
  forge:['Ellis','Weapons'],apothecary:['June','Upgrades'],outfitter:['Moss','Cosmetics'],curios:['Wren','Curios & Charms']
}
export type Shop=keyof typeof merchant
export const MAX_UPGRADE_RANK=100
export const MAX_SHOTS_PER_CAST=5

// Keep the original gains through the old caps. Smaller steps beyond them
// keep running slower than dashing, damage positive and loot within range.
export function scaled(rank:number,limit:number,early:number,late:number){
  return Math.min(rank,limit)*early+Math.max(0,rank-limit)*late
}
type Bonus=(rank:number)=>number
type Product={name:string;desc:string;price:number;max:number;shop:Shop;rock?:boolean;bonus?:Bonus;unit?:string}
const upgrade=(shop:Shop,name:string,desc:string,price:number,bonus:Bonus,unit='')=>
  ({shop,name,desc,price,bonus,unit,max:MAX_UPGRADE_RANK,rock:shop==='curios'})
const upgrades={
  edge:upgrade('forge','Embersteel Edge','Starting damage',4,r=>.06*r,'%'),
  trigger:upgrade('forge','Clockwork Trigger','Attack speed',6,r=>.05*r,'%'),
  heart:upgrade('apothecary','Peach Heart','Maximum health',3,r=>10*r),
  spring:upgrade('apothecary','Springwater Flask','Health every 4 seconds',7,r=>r),
  boots:upgrade('apothecary','Trail Boots','Movement speed',5,r=>scaled(r,5,.04,.004),'%'),
  cloak:upgrade('apothecary','Quilted Cloak','Damage reduction',5,r=>scaled(r,6,.04,.005),'%'),
  clover:upgrade('curios','Clover Charm','Rerolls per run',1,r=>r),
  stone:upgrade('curios','Wayfinder Stone','Crystal reach',2,r=>scaled(r,3,.2,.05),'%'),
  pet:upgrade('curios','Companion Charm','Companion damage',1,r=>.15*r,'%')
}
const tool=(key:Gear,price:number):Product=>({name:gear[key][0],desc:gear[key][1],price,max:1,shop:'forge'})
export const goods:Record<string,Product>={
  spell:tool('spell',0),crossbow:tool('crossbow',15),boomerang:tool('boomerang',20),lantern:tool('lantern',25),sword:tool('sword',30),
  ...upgrades,
  honey:{name:'Honey Glow',desc:'Surround yourself with golden light',price:5,max:1,shop:'outfitter'},
  violet:{name:'Violet Glow',desc:'Wear a lavender halo',price:5,max:1,shop:'outfitter'},
  trail:{name:'Glitter Trail',desc:'Leave a trail of sparkling dust',price:5,max:1,shop:'outfitter'},
  parcel:{name:'UPS Buddy',desc:'A little parcel in walking boots',price:5,max:1,shop:'outfitter'},
  wanderer:{name:'Wandering Buddy',desc:'A hooded friend with glowing eyes',price:5,max:1,shop:'outfitter'}
}
export const skills={
  crown:['Crownfire','Unleash a ring of fire every four seconds.','spark'],
  storm:['Stormcall','Arc lightning between nearby creatures.','bounce'],
  phoenix:['Phoenix Heart','Heal and release a fiery pulse every ten seconds.','heart'],
  firefly:['Firefly Orbit','Summon orbiting fireflies that burn hotter each rank.','spark'],
  ward:['Barkskin Ward','Block a hit and recharge the ward faster each rank.','shield'],
  snare:['Bramble Snare','Summon roots to slow a pack and deal damage.','leaf'],
  spore:['Spore Trail','Drop poisonous mushrooms as you move.','cap'],
  acorn:['Acorn Shower','Drop an explosive acorn on the nearest foe.','acorn'],
  magnet:['Woodland Magnet','Draw distant crystals and gold to you in pulses.','gem'],
  bounce:['Ricochet Charm','Hit more targets and keep more damage on later bounces.','bounce'],
  split:['Split Charm','Launch one more projectile per cast.','star'],
  power:['Sharper Spell','Deal 20% more damage with your starting arm.','sword'],
  haste:['Quicker Hex','Increase your attack speed by 15%.','wind'],
  health:['Wild Heart','Gain 20 maximum health and heal 35 health.','heart'],
  ribbon:['Ribbon Sweep','Sweep a ribbon forward to knock foes back.','wind'],
  shout:['Inspiring Shout','Rally to raise your speed and attack rate in bursts.','spark'],
  flurry:['Dizzying Flurry','Spin your staff to strike every enemy nearby.','star']
} as const
export type Skill=keyof typeof skills
export function newProfile(){
  return {hero:'wizard' as HeroId,weapon:'spell' as Gear,gold:0,rocks:0,rank:{spell:1} as Record<string,number>,aura:'',buddy:'',trail:false,sound:true,high:!touch}
}
const key='wilderness-gnomes-3d:1'
export function load(){
  const fresh=newProfile()
  try{
    const data=JSON.parse(localStorage.getItem(key)||'{}')
    if(data.hero in heroes && data.weapon in gear && data.rank?.spell)return Object.assign(fresh,data) as typeof fresh
  } catch { /* A blocked storage API only disables persistence. */ }
  return fresh
}
export const profile=load()
export function save(){
  try{localStorage.setItem(key,JSON.stringify(profile));return true}catch{return false}
}
export const level=(k:string)=>profile.rank[k]||0
export const bonus=(k:keyof typeof upgrades)=>upgrades[k].bonus(level(k))
export const cost=(k:string)=>goods[k].price+level(k)*(goods[k].rock?1:2)
export const fmt=(s:number)=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
