import { Group, MathUtils } from 'three'
import { Part, type HeroId, sin, cos } from './wanderers/model'
import { makeHead } from './wanderers/head'
import { makeArm, makeLeg } from './wanderers/limbs'
import { makeTorso, pants } from './wanderers/torso'
import { shadeCreases } from './wanderers/ambient'

export type { HeroId }

// The rig is +Z forward with a ground-level origin. Movement, the spell
// envelope and dash are normalized inputs; the clock is measured in seconds.
export function makeWanderer(id: HeroId) {
  const root = new Group()
  root.name = id
  const hips = new Part(root)
  hips.ball(id === 'hailey' ? 0x1f202e : pants[id],0,.008,0,.214,.127,.16,0,20)
  const chest = new Part(hips)
  makeTorso(chest,id)
  const head = makeHead(chest,id)
  const legs = [-1,1].map(s => makeLeg(hips,id,s))
  const arms = [-1,1].map(s => makeArm(chest,id,s))
  hips.finish()

  let previous = 0, phase = 0, run = 0
  function animate(time:number, speed:number, attack:number, dash:number) {
    const dt = Math.min(.08, Math.max(0,time-previous))
    previous = time
    run = MathUtils.damp(run, MathUtils.clamp(speed,0,1),24,dt)
    phase += dt*(7+7*run)
    dash = MathUtils.clamp(dash,0,1)
    const cast = sin(Math.PI*MathUtils.clamp(attack,0,1)**1.65)
    const tilt = .115*run*sin(phase) + cast*.24
    const lean = .166*run+dash*.27+cast*.083
    const height = .616-run*(.026-.028*cos(2*phase))-.064*dash
    hips.position.set(.024*cos(phase)*run,height,0)
    chest.position.y = .006*sin(2.66*time)
    chest.rotation.set(lean,tilt,-.033*run*sin(phase)+.008*cos(1.34*time))
    head(time,run,tilt,dash)
    for (const leg of legs) leg(phase,run,height,dash)
    for (const arm of arms) arm(time,phase,run,cast,lean,dash)
  }
  animate(0,0,0,0)
  shadeCreases(root)
  return { root, animate }
}
