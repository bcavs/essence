import * as THREE from './vendor/three.module.js'

const {Mesh,Group,Vector3,Color,MeshStandardMaterial:Standard,Float32BufferAttribute:Attribute}=THREE
function randomStream(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
function surface(w,h){
  const el=document.createElement('canvas')
  el.width=w; el.height=h
  return el.getContext('2d')
}
function paint(ctx){
  const texture=new THREE.CanvasTexture(ctx.canvas)
  texture.colorSpace=THREE.SRGBColorSpace
  texture.anisotropy=2
  return texture
}
function meshData(p,uv,idx,tint){
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new Attribute(p,3))
  geo.setAttribute('uv',new Attribute(uv,2))
  if(tint)geo.setAttribute('color',new Attribute(tint,3))
  if(idx)geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}
function fit(group,x,y,z){
  const box=new THREE.Box3().setFromObject(group)
  const size=box.getSize(new Vector3())
  const center=box.getCenter(new Vector3())
  const scale=new Vector3(x/size.x,y/size.y,z/size.z)
  const out=new Group()
  group.position.set(-center.x,-box.min.y,-center.z).multiply(scale)
  group.scale.copy(scale)
  out.add(group)
  return out
}
// Midpoint displacement preserves endpoints at each fork of a mineral vein.
function fissure(points,random,jaggedness=.16){
  const path=new Path2D()
  function segment(a,b,depth){
    const x=b[0]-a[0],y=b[1]-a[1]
    if(!depth || x*x+y*y<36){path.lineTo(...b);return}
    const n=(random()-.5)*jaggedness*2,t=.36+random()*.28
    const mid=[a[0]+x*t-y*n,a[1]+y*t+x*n]
    segment(a,mid,depth-1);segment(mid,b,depth-1)
  }
  path.moveTo(...points[0])
  points.slice(1).forEach((p,i)=>segment(points[i],p,5))
  return path
}
function stroke(ctx,path,color,width){
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(path)
}

function stoneTextures(uv,idx,random){
  const w=1024,h=640
  const c=surface(w,h),gold=surface(w,h)
  const bed=c.createLinearGradient(0,0,0,h)
  for (const [pos,color] of [[0,'#7684a0'],[.25,'#626f86'],[.49,'#424e66'],[.7,'#2b3042'],[1,'#201e31']])bed.addColorStop(pos,color)
  c.fillStyle=bed;c.fillRect(0,0,w,h)
  // Bands of sediment and scattered mica inclusions on the slate.
  const px=c.getImageData(0,0,w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const phase=y+.23*x+13*Math.sin(.028*x+y*.014)+3*Math.cos(.045*y+.05*x)
    const value=(random()-.5)*20+Math.sin(phase*.4)*2+Math.sin(phase*.17)*3+
      Math.sin(phase*.052)*4+Math.pow(.5+.5*Math.cos(.08*phase),24)*10
    const i=(y*w+x)*4
    for(let j=0;j<3;j++)px.data[i+j]+=value
  }
  c.putImageData(px,0,0)
  for(let i=0;i<7500;i++){
    c.fillStyle=i%6?'#19243765':'#b5d4f265'
    c.fillRect(random()*w,random()*h,.5+random()*2.3,.5+random()*1.5)
  }
  // A few pale, chipped facet edges.
  for(let i=0;i<idx.length;i+=3){
    if(random()<.47)continue
    const a=idx[i]*2,b=idx[i+1]*2
    const edge=new Path2D()
    edge.moveTo(uv[a]*w,(1-uv[a+1])*h)
    edge.lineTo(uv[b]*w,(1-uv[b+1])*h)
    stroke(c,edge,'#e2e3ec44',1.8)
  }
  const lines=[
    [13,[[196,147],[309,135],[394,198],[454,208],[488,264],[472,309],[490,372],[464,434],[483,534]]],
    [9,[[454,208],[555,157],[648,177],[710,116],[774,77]]],
    [6,[[488,264],[535,284],[578,258],[631,289],[655,342],[719,369],[753,447]]],
    [4,[[535,284],[553,373],[598,433]]],
    [3,[[631,289],[689,258],[793,267],[826,216]]],
    [4,[[472,309],[409,344],[379,322],[292,381],[217,363],[140,406]]],
    [3,[[409,344],[417,390],[374,452]]],
    [5,[[394,198],[345,213],[301,265],[253,252]]],
    [4,[[648,177],[651,222],[689,258]]],
    [3,[[309,135],[312,79],[380,45]]],
    [2,[[555,157],[537,95],[437,83]]],
    [3,[[490,372],[507,398],[511,450]]],
    [8,[[788,67],[862,138],[855,235],[927,300],[871,428],[886,496]]],
    [4,[[855,235],[826,216]]],
    [6,[[140,406],[126,359],[155,280],[128,179],[45,142]]],
    [3,[[155,280],[253,252]]]
  ]
  gold.lineJoin=c.lineJoin='round'
  for(const [width,points] of lines){
    const path=fissure(points,random,.15)
    stroke(c,path,'#251929c0',width+5)
    stroke(gold,path,'#a64d0c',width+1)
    stroke(gold,path,'#f8bc42',width*.84)
    gold.setLineDash([8,5,12,1,2,2])
    stroke(gold,path,'#ffed98',width*.45)
    gold.setLineDash([])
    for(const [x,y] of points)for(let j=0;j<14;j++){
      gold.fillStyle=random()<.4?'#ffed99':'#c67f15'
      gold.fillRect(x+(random()-.5)*32,y+(random()-.5)*36,1+random()*4,1+random()*3)
    }
  }
  return [paint(c),paint(gold)]
}

export function makeStone(){
  const body=new Group(),random=randomStream(73482)
  const p=[],uv=[],idx=[],sectors=11
  const rings=[
    [1.13,0,0],[1.05,.52,.10],[.83,.80,.23],[.42,1,.24],[.12,.94,.12],[0,.72,0],[0,0,0]
  ]
  rings.forEach(([height,radius,jitter],row)=>{
    for(let col=0;col<=sectors;col++){
      const u=col/sectors,theta=(u-.5)*Math.PI*2
      const i=p.length/3
      const a=theta+.13*Math.cos(row*2.7)+.055*Math.sin(col*5)+(random()-.5)*.075
      const r=radius*(1+.073*Math.sin(theta*3+.22*row)+(random()-.5)*.13)
      const offset=(height-.5)*.16
      if(col===sectors)p.push(...p.slice((i-sectors)*3,(i-sectors+1)*3))
      else p.push(r*Math.sin(a)+offset, height+(random()-.5)*jitter,r*Math.cos(a)-offset)
      uv.push(u,1-row/(rings.length-1))
      if(row && col){
        const tl=i-sectors-2,tr=tl+1,bl=i-1,br=i
        if(row>1&&row<6&&row%2===0)idx.push(tl,bl,tr,bl,br,tr)
        else {
          if(row<6)idx.push(tl,bl,br)
          if(row>1)idx.push(tl,br,tr)
        }
      }
    }
  })
  const [map,gold]=stoneTextures(uv,idx,random)
  const geo=meshData(p,uv,idx)
  const slate=new Mesh(geo,new Standard({name:'Slate',map,flatShading:true,roughness:.78,metalness:.09}))
  const veins=new Mesh(geo,new Standard({name:'Gold veins',map:gold,emissive:0xffb02a,emissiveMap:gold,emissiveIntensity:.48,
    flatShading:true,roughness:.32,metalness:.42,alphaTest:.22,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
  slate.castShadow=slate.receiveShadow=true
  body.add(slate,veins)
  return fit(body,1.75,1.12,1.5)
}

function iceShell(){
  // A rounded box with deliberate chips at the corners. All six grids sample
  // the same 3D displacement field to keep the bevels watertight.
  const p=[],uv=[],idx=[],color=[]
  const steps=[-1,-.978,-.91,-.79,-.6,-.35,0,.35,.60,.79,.91,.978,1]
  const n=steps.length
  for(const [axis,sign] of [[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const id=p.length/3
      const point=[]
      point[axis]=sign
      point[(axis+1)%3]=steps[i]*sign
      point[(axis+2)%3]=steps[j]
      const xyz=new Vector3(...point)
      const base=xyz.clone().clampScalar(-.77,.77)
      const dir=xyz.clone().sub(base).normalize()
      xyz.copy(base).addScaledVector(dir,.23)
      const {x,y,z}=xyz
      const grain=.004*Math.cos(31*x-35*y+z*9)+.004*Math.sin(48*y+z*6-x*15)
      const chip=Math.max(0,x+y+z-2.16,-x+y+z-2.43,-x-y+z-2.4,x+y-z-2.45)
      xyz.addScaledVector(dir,grain-chip*.47)
      p.push(xyz.x,xyz.y,xyz.z)
      uv.push((steps[i]+1)/2,(steps[j]+1)/2)
      const tint=new Color('#3499dd').lerp(new Color('#8effff'),(y+1)*.5)
      tint.lerp(new Color('#e5ffff'),Math.min(1,chip*3+.24*Math.abs(x*z)+.20*Math.abs(y*x)))
      color.push(tint.r,tint.g,tint.b)
      if(i&&j)idx.push(id-n-1,id-n,id,id-n-1,id,id-1)
    }
  }
  return meshData(p,uv,idx,color)
}
function frostTexture(random){
  const ctx=surface(512,512)
  const inner=ctx.createLinearGradient(0,0,84,512)
  inner.addColorStop(0,'#ffffffce');inner.addColorStop(.19,'#aff9ff70')
  inner.addColorStop(.52,'#38ceff52');inner.addColorStop(.84,'#86f2ff5e')
  inner.addColorStop(1,'#ccfaffae')
  ctx.fillStyle=inner;ctx.fillRect(0,0,512,512)
  const rim=ctx.createLinearGradient(0,0,0,80)
  rim.addColorStop(0,'#ddfffff0');rim.addColorStop(.45,'#acfcffa8');rim.addColorStop(1,'#c2ffff00')
  for(let edge=0;edge<4;edge++){
    ctx.fillStyle=rim;ctx.fillRect(0,0,512,80)
    const y=edge*5+22
    const gleam=fissure([[60,y+1],[130,y],[428,y+3]],random,.02)
    ctx.setLineDash([23,10,4,2,54,11])
    stroke(ctx,gleam,'#ffffffd6',3)
    ctx.setLineDash([])
    for(let j=0;j<1700;j++){
      const x=random()*512
      const y=(1+Math.sin(x*.071)*.4)*Math.pow(random(),2)*85
      ctx.fillStyle=random()<.8?'#ffffff8a':'#237dc679'
      ctx.fillRect(x,y,random()*3.2,random()*4)
    }
    // A web of partial cracks running in from the rim.
    for(let j=0;j<3;j++){
      const x=random()*512
      const p=[x+random()*52-26,60+random()*90]
      const q=[x+random()*120-60,p[1]+random()*155]
      const path=fissure([[x,5],p,q],random,.10)
      stroke(ctx,path,'#1f9ed450',4)
      stroke(ctx,path,'#ffffffb0',1.7)
      stroke(ctx,fissure([p,[p[0]+random()*95-48,p[1]+random()*52]],random),'#e8ffffa0',1.2)
    }
    ctx.translate(512,0);ctx.rotate(Math.PI/2)
  }
  return paint(ctx)
}
function iceInclusions(random){
  const p=[],uv=[],color=[]
  for(let i=0;i<52;i++){
    const angle=random()*Math.PI*2
    const root=new Vector3(.74*Math.sin(angle),random()*1.5-.75,.74*Math.cos(angle))
    const x=Math.cos(angle),z=-Math.sin(angle)
    const tip=root.clone().multiplyScalar(.42+random()*.47)
    tip.y=Math.min(.85,tip.y+.28+random()*.26)
    const end=new Vector3(root.x+x*.16,root.y-.12,root.z+z*.16)
    const tint=new Color(i%4?'#9deeff':'#f0ffff')
    for(const a of [root,tip,end]){
      p.push(a.x,a.y,a.z)
      color.push(tint.r,tint.g,tint.b)
      uv.push(0,0)
      tint.lerp(new Color('#278ecc'),.42)
    }
  }
  return new Mesh(meshData(p,uv,null,color),new Standard({name:'Crystal planes',vertexColors:true,roughness:.3,
    side:THREE.DoubleSide,transparent:true,opacity:.5,depthWrite:false,emissive:0x125db2,emissiveIntensity:.4}))
}
function iceBubbles(random){
  const p=[],idx=[],uv=[]
  for(let k=0;k<32;k++){
    const radius=.012+Math.pow(random(),2)*.069
    const x=(random()-.5)*1.42,y=(random()-.5)*1.5,z=random()*1.23-.5
    for(let i=0;i<=5;i++)for(let j=0;j<=8;j++){
      const a=i*Math.PI/5,b=j*Math.PI/4,id=p.length/3
      p.push(x+radius*Math.sin(a)*Math.sin(b),y+radius*1.15*Math.cos(a),z+radius*Math.sin(a)*Math.cos(b))
      uv.push(j/8,i/5)
      if(i&&j)idx.push(id-10,id-1,id,id-10,id,id-9)
    }
  }
  return new Mesh(meshData(p,uv,idx),new Standard({name:'Trapped air',color:0xb5ffff,roughness:.15,
    transparent:true,opacity:.78,emissive:0x62c7ff,emissiveIntensity:.46,depthWrite:false}))
}
export function makeIce(){
  const body=new Group(),random=randomStream(15238)
  const shell=iceShell()
  const core=new Mesh(shell,new Standard({name:'Glacial core',vertexColors:true,side:THREE.BackSide,
    color:0x81daff,roughness:.38,emissive:0x086ac7,emissiveIntensity:.50}))
  core.castShadow=true
  const frost=new Mesh(shell,new Standard({name:'Frost',map:frostTexture(random),roughness:.20,metalness:.06,
    transparent:true,emissive:0x4496ca,emissiveIntensity:.27,depthWrite:false}))
  const shards=iceInclusions(random),air=iceBubbles(random)
  shards.renderOrder=1;air.renderOrder=2;frost.renderOrder=3
  body.add(core,shards,air,frost)
  const out=fit(body,1.30,1.20,1.30)
  out.rotation.y=-.27
  return out
}
