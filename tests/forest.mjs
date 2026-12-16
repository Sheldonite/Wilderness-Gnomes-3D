import {strict as assert} from 'node:assert'
import {createServer} from 'vite'
import {open} from '../scripts/inspect.mjs'

const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'})
await server.listen()
const {p,b}=await open(server.resolvedUrls.local[0],800,450)
const wait=()=>p.waitForSelector('#loading',{state:'detached',timeout:20000})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})

// Compare the generated mesh data, ignoring object IDs, draw order and unused buffer space.
const visit=jumps=>p.evaluate(jumps=>{
  const {game:g,stage,draw}=wg
  g.reset('run');g.show('pause')
  const x=-1212,z=1440
  function collisions(){
    const hits=[]
    for(let i=x-12;i<=x+12;i++)for(let j=z-12;j<=z+12;j++){
      const point={x:i,z:j}
      g.pushOut(point,.34)
      if(point.x!==i||point.z!==j)hits.push([i,j,point.x,point.z])
    }
    return hits
  }
  function digest(a,n=a.length){
    let h=2166136261
    for(const word of new Uint32Array(a.buffer,a.byteOffset,n))h=Math.imul(h^word,16777619)
    return h
  }
  function drawAt(cx,cz){
    g.p.set(cx,0,cz);draw()
    const position=g.p.clone(),floor=[],scenery=[]
    let tiles=0,nodes=0
    g.forest.root.traverse(o=>{
      nodes++
      if(o.name==='terrain')tiles++
      else if(!o.isInstancedMesh||!o.count)return
      o.getWorldPosition(position)
      if(position.x!==cx||position.z!==cz)return
      if(o.name==='terrain')floor.push(digest(o.geometry.attributes.position.array))
      else scenery.push(digest(o.instanceMatrix.array,o.count*16))
    })
    if(floor.length!==1||!scenery.length)throw Error('Missing terrain or scenery at '+[cx,cz])
    return {map:{floor,scenery:scenery.sort()},usage:{tiles,nodes,...stage.renderer.info.memory}}
  }
  const before=collisions() // Simulation can advance several times between frames.
  if(!before.length)throw Error('No collisions in undrawn forest')
  const start=drawAt(x,z).map,samples=[]
  for(let i=1;i<=jumps;i++){
    const {map,usage}=drawAt(x+300*i,z-204*i)
    if(map.floor[0]===start.floor[0])throw Error('Identical terrain in distant regions')
    samples.push(usage)
  }
  const end=drawAt(x,z).map
  return {start,end,before,after:collisions(),samples}
},jumps)

try{
  await wait()
  await p.evaluate(()=>{
    const g=wg.game
    g.reset('run')
    for(const sign of [-1,1]){
      g.p.set(1200*sign,0,-1440*sign)
      g.stick.x=sign
      g.walk(.025)
      if(!(sign*g.p.x>1200&&Number.isFinite(g.p.y)))throw Error('Movement stopped outside the old woods')
    }
    const e=g.spawn(false,Math.PI/2,8)
    if(!(e.x>g.p.x+5&&e.x<g.p.x+11))throw Error('Spawn reflected toward the origin')
    g.drop(e,'chest')
    const [chest]=g.drops
    if(chest.x!==e.x||chest.z!==e.z)throw Error('Chest moved away from its drop site')
    const boss=g.spawn(true)
    boss.hp-=50
    g.p.x+=500;g.collect(.025);g.enemies(.025)
    if(chest.obj.parent||!g.drops.includes(chest))throw Error('Distant chest was active or lost')
    if(g.boss!==boss||boss.hp!==boss.max-50||Math.hypot(boss.x-g.p.x,boss.z-g.p.z)>34)throw Error('Boss lost')
    g.p.set(chest.x+4,0,chest.z);g.collect(.025)
    if(!chest.obj.parent)throw Error('Chest did not reappear')
    g.p.x=chest.x;g.collect(.025)
    if(g.gold!==3||g.drops.length)throw Error('Chest collection failed')
    g.reset('market')
    g.p.set(9,0,8);g.stick.x=g.stick.z=1;g.walk(.025)
    if(g.p.x>9||g.p.z>8)throw Error('Market boundary lost')
  })
  console.log('PASS  distant movement, spawns, chest retrieval, boss pursuit and market bounds')
  await p.evaluate(()=>{
    const {game:g,draw}=wg
    g.reset('run')
    // Walk straight into the tree immediately east of the starting clearing.
    const x=3.05,z=-1.48
    g.p.set(x,0,-4)
    g.keys.add('KeyS')
    for(let i=0;i<42;i++)g.walk(.025)
    g.keys.clear()
    if(Math.abs(g.p.z-(z-.77*1.29-.34))>1e-5)throw Error('Clearing tree collision changed')
    function treeHeight(yaw){
      g.yaw=yaw;draw()
      let height=0
      g.forest.root.traverseVisible(o=>{
        if(!o.isGroup||o.position.x!==x||o.position.z!==z)return
        o.traverseVisible(m=>{
          if(!m.isMesh)return
          m.geometry.computeBoundingBox()
          height=Math.max(height,m.geometry.boundingBox.max.y*m.scale.y*o.scale.y)
        })
      })
      return height
    }
    const blocked=treeHeight(0),clear=treeHeight(Math.PI)
    if(blocked<.2||blocked>.5)throw Error('Tree between camera and player needs a visible low base')
    if(clear<5||treeHeight(0)!==blocked)throw Error('Tree failed to restore on camera rotation')
  })
  console.log('PASS  foreground trunks keep a visible collision base and return when the camera turns')
  await p.evaluate(async ()=>{
    const {game:g,stage:s}=wg
    const {size,foot,wet,river}=await import('/src/world.ts')
    g.reset('run')
    g.keys.add('KeyW')
    // Move for a minute with four simulation steps per frame. Cross multiple
    // rivers, keeping the simulation and streamed surface in sync along the way.
    for(let frame=0;frame<600;frame++){
      for(let step=0;step<4;step++)g.walk(.025)
      s.render(g.time,g.p,'run',frame*.02,1.39)
      g.forest.update(g.time,s.camera,g.p,false,frame<300)
      if(g.p.y!==foot(g.p.x,g.p.z))throw Error('Player detached from ground')
    }
    if(g.p.z>-300)throw Error('Stopped during continuous travel')
    for(const z of [-13,-85,59,203]){
      if(wet(-24,z)||foot(-24,z)<.25||!wet(-18,river(-18,z)))throw Error('Bridge and water disagree')
    }
    const tiles=new Map()
    g.forest.root.traverse(o=>{
      if(o.isInstancedMesh&&o.count>o.instanceMatrix.count)throw Error('Instance buffer overflow')
      if(o.name!=='terrain')return
      const {x,z}=o.getWorldPosition(g.p.clone())
      tiles.set([x,z].join(),o.geometry)
    })
    const x=Math.round(g.p.x/size)*size,z=Math.round(g.p.z/size)*size
    const tile=(x,z)=>tiles.get([x,z].join())
    const center=tile(x,z),east=tile(x+size,z),south=tile(x,z+size)
    const n=center.parameters.widthSegments+1
    function sameEdge(other,i,j){
      for(const [name,a] of Object.entries(center.attributes)){
        const b=other.attributes[name]
        for(let k=name==='position'?1:0;k<(name==='position'?2:a.itemSize);k++){
          if(a.getComponent(i,k)!==b.getComponent(j,k))throw Error('Terrain seam in '+name)
        }
      }
    }
    for(let i=0;i<n;i++){
      sameEdge(east,i*n+n-1,i*n)
      sameEdge(south,(n-1)*n+i,i)
    }
  })
  console.log('PASS  continuous travel, repeated river crossings and matched terrain edges')
  const {start,end,before,after,samples}=await visit(12)
  assert.deepEqual(end,start)
  assert.deepEqual(after,before)
  for(const key of Object.keys(samples[0])){
    const peak=rows=>Math.max(...rows.map(row=>row[key]))
    assert.ok(peak(samples)<=2*peak(samples.slice(0,4)),key+' grew with travel distance')
  }
  await p.reload();await wait()
  const fresh=await visit(0)
  assert.deepEqual(fresh.start,start)
  assert.deepEqual(fresh.before,before)
  assert.deepEqual(errors,[])
  console.log('PASS  bounded forest resources and identical terrain, scenery and collisions on return and reload')
}finally{
  await b.close()
  await server.close()
}
