import * as T from 'three'

// Tapered guard hairs soften the silhouette. Each root is interpolated along
// one ring, so all three corners use the same joint even during a pounce.
// Reuse the coat's normals and UVs to keep hairs in the existing draw call.
export function guardHairs(geo:T.BufferGeometry, cols:number, rows:number, region:'cheek'|'ruff'|'leg'|'tail') {
  const {position,normal,uv,skinIndex,skinWeight}=geo.attributes
  const xyz=Array.from(position.array), normals=Array.from(normal.array), coords=Array.from(uv.array)
  const index=Array.from(geo.index!.array)
  const joints=skinIndex?Array.from(skinIndex.array):[],weights=skinWeight?Array.from(skinWeight.array):[]
  const root=new T.Vector3(), n=new T.Vector3(), d=new T.Vector3(), w=new T.Vector3(), temp=new T.Vector3()
  let seed=31607
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  for(let j=1;j<rows;j++){
    if((region==='leg'&&j<5)||(region==='ruff'&&j<2))continue
    for(let i=0;i<cols;i++) {
      const k=j*(cols+1)+i
      const cheek=region==='cheek',ruff=region==='ruff'
      if(cheek && (position.getY(k)>1 || position.getY(k)<-65 ||
         (Math.abs(position.getX(k))<42 && position.getY(k)>-46)))continue
      const count=cheek?2:ruff?5:2
      for(let h=0;h<count;h++){
        const u=(h+random())/count
        root.fromBufferAttribute(position,k).lerp(temp.fromBufferAttribute(position,k+1),u)
        n.fromBufferAttribute(normal,k).lerp(temp.fromBufferAttribute(normal,k+1),u).normalize()
        const length=(.53+.65*random())*(cheek?3.2:ruff?6.6:3)
        d.set((random()-.5)*.71,-1,(random()-.5)*.52)
        if(cheek)d.z-=.57
        if(region==='tail')d.y=1
        d.addScaledVector(n,-d.dot(n)).normalize().multiplyScalar(length)
        d.addScaledVector(n,.45+random()*(ruff?2.2:1.3))
        w.crossVectors(d,n).normalize().multiplyScalar(.26+random()*.45)
        root.addScaledVector(n,-.34)
        const v=xyz.length/3
        for(const offset of [w,temp.copy(w).negate(),d]){
          xyz.push(root.x+offset.x,root.y+offset.y,root.z+offset.z)
          normals.push(n.x,n.y,n.z)
          coords.push(T.MathUtils.lerp(uv.getX(k),uv.getX(k+1),u),uv.getY(k))
          if(skinIndex){
            joints.push(skinIndex.getX(k),0,0,0)
            weights.push(1,0,0,0)
          }
        }
        index.push(v+1,v,v+2)
      }
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  if(skinIndex){
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
    geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  }
  geo.setIndex(index)
  return geo
}
