import { buzzard, siltbeak } from './creatures/birds'
import { cat, deer, roller, squirrel } from './creatures/mammals'
import { oven, tobias } from './creatures/special'
import type { Rig } from './creatures/rig'

export type CreatureId =
  | 'mystery' | 'midnight' | 'frankie' | 'tobias'
  | 'brown' | 'grey' | 'scout' | 'hedgehog' | 'doe' | 'fawn' | 'buck' | 'armadillo' | 'buzzard'
  | 'chief' | 'oven' | 'stag' | 'kingFrankie' | 'king' | 'siltbeak'

function sculpt(id: CreatureId) {
  switch (id) {
    case 'mystery': case 'midnight': return cat(id === 'midnight')
    case 'frankie': case 'kingFrankie': case 'buzzard': return buzzard(id)
    case 'tobias': return tobias()
    case 'brown': case 'grey': case 'scout': case 'chief': return squirrel(id)
    case 'doe': case 'fawn': case 'buck': case 'stag': return deer(id)
    case 'hedgehog': case 'armadillo': case 'king': return roller(id)
    case 'oven': return oven()
    case 'siltbeak': return siltbeak()
  }
}

const cache = new Map<CreatureId, ReturnType<Rig['bake']>>()

/** +Z forward, Y up. Geometries and materials are shared by all appearances. */
export function makeCreature(id: CreatureId) {
  let create = cache.get(id)
  if (!create) {
    create = sculpt(id).bake()
    cache.set(id, create)
  }
  const creature = create()
  creature.root.name = id
  return creature
}
