// Times use active gameplay seconds. Pausing and choosing an upgrade stop the clock.
export const MAX_FRANKIES=3
export const MAX_WILD=46
export const CHARGE_SPEED=15

export function waveInterval(time:number,bossActive:boolean){
  return Math.max(.19,.58/(1+time*.008))*(bossActive?1.16:1)
}

export function enemyStats(hp:number,speed:number,damage:number,time:number,level:number,bossIndex?:number){
  // Give advanced builds sturdier opponents while leaving early upgrades impactful.
  const veteran=Math.max(0,level-7)
  const bonus=Math.min(2.5,.006*veteran**2)
  if(bossIndex!==undefined){
    return {
      // Encounter order already scales boss health. Cap the extra level bonus.
      health:Math.ceil(2150*(1+bossIndex*.84)**1.35*(1+Math.min(1.65,.026*(level-1)+bonus))),
      speed:Math.min(4.9,3.55+.18*bossIndex),
      damage:33+3*bossIndex+Math.min(22,veteran)
    }
  }
  const minutes=time/60
  return {
    health:Math.ceil(hp*(1+.054*level+.23*minutes)*(1+bonus)),
    speed:speed*Math.min(1.85,1.16+.17*minutes),
    damage:Math.round(damage*(1.28+Math.min(1.55,.16*minutes+.046*veteran)))
  }
}
