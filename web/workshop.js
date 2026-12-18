import {artwork} from './platform.js'
import * as T from './vendor/three.module.js'
import {makeFlower,makeFeather} from './botanicals.js'
import {makeStone,makeIce} from './minerals.js'
import {makeCandle} from './candle.js'
import {essences} from './alchemy.js'
import {fresh,placed,kind,focus,activeRecipe,select,TANK,isTank} from './stock.js'
import {makeTank} from './tank.js'

const {sin,cos,PI}=Math
const vec=(...v)=>new T.Vector3(...v)
const color=c=>new T.Color(c)
const lambert=(tint,metalness=0,roughness=.66)=>new T.MeshStandardMaterial({color:tint,metalness,roughness})
const brass=lambert(0xe4ad52,.48,.32)
const ebony=lambert(0x3a1d12)
const tau=PI*2
function add(parent,geometry,material,x=0,y=0,z=0) {
  const mesh=new T.Mesh(geometry,material)
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
}
function horizontal(parent,geometry,material,x,y,z){
  const mesh=add(parent,geometry,material,x,y,z)
  mesh.rotation.x=-PI/2
  return mesh
}

export function loadMaps(){
  const loader=new T.TextureLoader()
  return ['oak','dial'].map(key=>{
    const t=loader.load(artwork(key))
    t.colorSpace=T.SRGBColorSpace
    t.anisotropy=4
    return t
  })
}

// Soft ambient contact retained even on devices without shadow filtering.
function softMap(){
  const s=64,data=new Uint8Array(4*s*s)
  for(let y=0;y<s;y++)for(let x=0;x<s;x++){
    const r=Math.hypot(x-31.5,y-31.5)/32
    data.set([255,255,255,255*Math.pow(Math.max(0,1-r*r),3)],4*(y*s+x))
  }
  const map=new T.DataTexture(data,s,s)
  map.magFilter=T.LinearFilter; map.needsUpdate=true
  return map
}
function shadow(parent,map){
  const material=new T.MeshBasicMaterial({map,color:0x190c0c,transparent:true,depthWrite:false})
  return horizontal(parent,new T.PlaneGeometry(1,1),material,0,.008,0)
}

// The added vessel carries an enamel maker's mark on its collar. Leave
// the stopper and glass free to show the colour of the current essence.
function fitCrest(group){
  const enamel=lambert(0x342660,.23,.29)
  const trim=lambert(0xffda83,.33,.21)
  trim.emissive.setHex(0x6b3a08)
  const mount=add(group,new T.OctahedronGeometry(.16),enamel,0,1.297,.449)
  mount.scale.set(.86,1,.36)
  const star=new T.Shape()
  for(let i=0;i<8;i++){
    const r=i%2?.043:.116,a=i*PI/4
    if(!i)star.moveTo(0,r)
    else star.lineTo(r*.8*sin(a),r*cos(a))
  }
  star.closePath()
  add(group,new T.ShapeGeometry(star),trim,0,1.297,.51)
  horizontal(group,new T.TorusGeometry(.253,.022,6,32),trim,0,1.382,0)
}

function apparatus(scene,[oak,leather],soft){
  const wood=lambert(0xdcbca0,.015,.69)
  wood.map=oak;wood.bumpMap=oak;wood.bumpScale=.035
  oak.wrapS=oak.wrapT=T.MirroredRepeatWrapping
  const desk=horizontal(scene,new T.PlaneGeometry(1,1),wood,0,0,0)
  desk.receiveShadow=true

  const inlay=new T.Group()
  const foot=shadow(inlay,soft)
  foot.scale.set(4,4,1);foot.material.opacity=.78
  const rim=add(inlay,new T.CylinderGeometry(1.465,1.5,.086,96),brass,0,.046)
  rim.receiveShadow=true
  const top=horizontal(inlay,new T.CircleGeometry(1.505,96),new T.MeshStandardMaterial({
    map:leather,alphaTest:.28,roughness:.73,color:0xfff8e8
  }),0,.092,0)
  top.receiveShadow=true
  const fasten=horizontal(inlay,new T.TorusGeometry(1.47,.024,8,96),brass,0,.09,0)
  fasten.castShadow=true
  const energy=horizontal(inlay,new T.RingGeometry(1.215,1.25,128),new T.MeshBasicMaterial({
    transparent:true,opacity:.86,color:0xffc35b,depthWrite:false,blending:T.AdditiveBlending
  }),0,.102,0)
  energy.rotation.order='XYZ'
  energy.rotation.z=PI/2
  const target=horizontal(scene,new T.RingGeometry(.89,.92,64),new T.MeshBasicMaterial({
    transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending
  }),0,.014,0)
  target.visible=false
  scene.add(inlay)
  const edge=add(scene,new T.BoxGeometry(34,.18,.23),ebony)
  const band=add(scene,new T.BoxGeometry(34,.025,.036),brass)
  const dust=new T.InstancedMesh(new T.OctahedronGeometry(.012),brass,165)
  const pose=new T.Object3D()
  let seed=75
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<dust.count;i++){
    const angle=roll()*tau,r=1.55+roll()**2*2.3
    pose.position.set(cos(angle)*r,.012,sin(angle)*r)
    pose.rotation.y=roll()*tau
    pose.scale.set(roll()*1.6+.45,roll()*.82+.3,roll()*2+.48)
    pose.updateMatrix(); dust.setMatrixAt(i,pose.matrix)
  }
  scene.add(dust)
  return {desk,energy,target,edge,band}
}

// A little clutter at the far edges of the bench, outside the playable area.
function furnishings(scene,map){
  function book(parent,x,y,z,angle,tint){
    const group=new T.Group(),hide=lambert(tint,.07,.56)
    parent.add(group);group.position.set(x,y,z);group.rotation.y=angle
    const pages=add(group,new T.BoxGeometry(1.72,.28,2.18),lambert(0xc99557),0,.19)
    pages.castShadow=true
    for(const h of [.04,.34])add(group,new T.BoxGeometry(1.85,.078,2.3),hide,0,h)
    add(group,new T.BoxGeometry(.11,.38,2.3),hide,-.89,.19)
    for(const i of [-1,1]){
      add(group,new T.BoxGeometry(1.57,.012,.023),brass,0,.385,i*.98)
      add(group,new T.BoxGeometry(.021,.012,1.96),brass,i*.78,.385)
      add(group,new T.BoxGeometry(.17,.4,.09),brass,-.89,.19,i*.8)
    }
    horizontal(group,new T.RingGeometry(.49,.51,48),brass,0,.39,0)
    horizontal(group,new T.RingGeometry(.29,.3,48),brass,0,.39,0)
    horizontal(group,new T.CircleGeometry(.23,4),brass,0,.39,0)
  }
  function bottle(parent,x,z,scale,tint){
    const group=new T.Group()
    parent.add(group)
    group.position.set(x,0,z);group.scale.setScalar(scale)
    const outline=[[0,0],[.36,0],[.46,.05],[.48,.19],[.49,.51],[.47,.74],[.41,.86],[.21,.98],[.18,1.06],[.18,1.28],[.23,1.29],[.23,1.39],[.16,1.41],[0,1.41]]
    const jewel=lambert(tint,.26,.16)
    jewel.emissive.set(tint);jewel.emissiveIntensity=.1
    const glass=add(group,new T.LatheGeometry(outline.map(p=>new T.Vector2(...p)),32),jewel)
    glass.castShadow=true
    add(group,new T.CylinderGeometry(.184,.154,.19,16),lambert(0xa06632),0,1.5)
    for(const [r,h] of [[.477,.13],[.46,.76],[.19,1.12],[.23,1.35]])
      horizontal(group,new T.TorusGeometry(r,.023,6,32),brass,0,h,0)
    add(group,new T.OctahedronGeometry(.136),brass,0,.49,.49).scale.set(.77,1.33,.41)
    const shade=shadow(group,map);shade.scale.set(1.7,1.38,1)
  }
  const a=new T.Group(),b=new T.Group()
  scene.add(a,b)
  book(a,.05,0,.4,-.32,0x642824)
  book(a,0,.39,.48,-.09,0x104746)
  bottle(a,.14,-1.91,1.27,0x09877e)
  bottle(a,.91,-1.29,.87,0x9e3e28)
  bottle(b,-.1,-.23,1.04,0x59833a)
  bottle(b,-.62,.46,.87,0x165567)
  bottle(b,.33,.62,.74,0x6d295c)
  return {a,b}
}

const heights=[.84,.54,.45,.2,.60]
const centers=[1.05,1.12,1.11,1.13,1.03]
const small=[1.01,.85,.95,.93,.83]
const factories=[makeCandle,makeStone,makeFlower,makeFeather,makeIce]
const slide=(v,d,dt)=>v+(d-v)*(1-Math.exp(-dt*9))


export class Workshop{
  constructor(maps,reduced=false){
    this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(38,1,.15,80)
    this.reduced=reduced
    this.map=softMap()
    this.aim={x:0,y:0};this.pan={x:0,y:0}
    this.drag=null
    const scene=this.scene,map=this.map
    const sky=new T.HemisphereLight(0xfff2dc,0xad806e,1.52)
    const sun=new T.DirectionalLight(0xffdfa6,2.18)
    sun.position.set(-4.6,7.2,-3.2)
    sun.castShadow=true
    Object.assign(sun.shadow.camera,{near:.25,far:22,left:-6,right:6,top:6,bottom:-6})
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.mapSize.set(1024,1024)
    sun.shadow.bias=-.00038
    sun.shadow.normalBias=.018
    sun.shadow.radius=3
    const cool=new T.DirectionalLight(0xc8eaff,1.14)
    cool.position.set(3,4,4)
    this.flame=new T.PointLight(0xff8e27,2.2,4.4)
    this.spell=new T.PointLight(0xffcc64,0,3.6)
    scene.add(sky,sun,cool,this.flame,this.spell)
    this.surface=apparatus(scene,maps,map)
    this.sides=furnishings(scene,map)
    this.objects=[]
    this.vessels=[]
    // A brass-edged walnut stand connects the reservoirs.
    this.plinth=add(scene,new T.BoxGeometry(1,.145,1),ebony)
    this.plinth.receiveShadow=this.plinth.castShadow=true
    this.lip=add(scene,new T.BoxGeometry(1,.029,.04),brass)
    this.reset()
  }
  // Build each individual copy only when first taken out of the drawer.
  makeCopy(id){
      const model=factories[kind(id)](),scene=this.scene,map=this.map
      const root=new T.Group(),s=shadow(scene,map)
      root.add(model)
      const materials=new Map()
      model.traverse(part=>{
        if(!part.isMesh || !part.material.isMeshStandardMaterial)return
        if(!part.material.transparent && part.material.name!=='Gold veins')part.castShadow=true
        if(!part.material.transparent)part.receiveShadow=true
        const m=part.material
        materials.set(m,{color:m.color.clone(),glow:m.emissive.clone(),intensity:m.emissiveIntensity})
      })
      scene.add(root)
      const glow=horizontal(scene,new T.PlaneGeometry(3.25,3.25),new T.MeshBasicMaterial({
        map,transparent:true,blending:T.AdditiveBlending,depthWrite:false
      }),0,.014,0)
      const object={model,root,materials,glow,shadow:s,id,lift:0,velocity:0,position:vec(),scale:1,spin:0,rotation:0}
      if(kind(id)===1)this.addDust(object)
      if(kind(id)===2){
        const petals=model.getObjectByName('petals').geometry.attributes.color
        object.pigment={petals,original:petals.array.slice(),amount:0}
      }
      return object
  }
  addDust(stone){
    stone.gravityDust=new T.InstancedMesh(new T.OctahedronGeometry(1),
      new T.MeshBasicMaterial({color:0xffe599}),44)
    stone.gravityDust.frustumCulled=false
    stone.sparkPose=new T.Object3D()
    this.scene.add(stone.gravityDust)
  }
  setPigment(pigment,amount){
    const {petals,original,amount:previous}=pigment
    if(previous===amount)return
    for(let j=0;j<original.length;j+=3){
      const ivory=original[j]*.86+.14
      for(let k=0;k<3;k++){
        const x=original[j+k]
        petals.array[j+k]=x+(ivory*(1-.045*k)-x)*amount
      }
    }
    petals.needsUpdate=true
    pigment.amount=amount
  }
  liftDust(stone,t){
    const gap=stone.lift
    const dust=stone.gravityDust,pose=stone.sparkPose
    dust.visible=gap>.025
    if(!dust.visible)return
    dust.position.copy(stone.position)
    dust.scale.setScalar(stone.scale)
    for(let j=0;j<dust.count;j++){
      const f=(j*.786+t*.48)%1
      const a=j*2.48+t*.74+f*1.2
      const r=.37+.62*((j*.38)%1)
      const size=.017*sin(f*PI)*Math.min(gap*2.4,1)
      pose.position.set(r*cos(a),.1+gap*f*1.32/stone.scale,r*sin(a))
      pose.scale.set(size,size*(1.8+j%3),size)
      pose.rotation.y=a
      pose.updateMatrix()
      dust.setMatrixAt(j,pose.matrix)
    }
    dust.instanceMatrix.needsUpdate=true
  }
  reset(){
    this.aim.x=this.aim.y=this.pan.x=this.pan.y=0
    this.load(fresh())
    for(const o of this.objects)if(o){o.spin=o.rotation=o.lift=o.velocity=0}
  }
  get current(){return focus(this.state)}
  get slots(){return this.state.slots}
  get layers(){return this.state.objects.map(o=>o.layers)}
  get pigment(){return this.objects[2].pigment}
  load(state){
    this.state=state
    this.drag=null;this.travel=null
    // Retain meshes between saves, but render and project only owned tanks.
    while(this.vessels.length<state.tanks.length){
      const group=makeTank(),shade=shadow(this.scene,this.map)
      group.name='Tank '+(this.vessels.length+1)
      if(this.vessels.length===3)fitCrest(group)
      this.scene.add(group)
      this.vessels.push({group,shade,fill:0})
    }
    this.tanks=this.vessels.slice(0,state.tanks.length)
    this.vessels.forEach(({group,shade},i)=>{
      group.visible=shade.visible=i<this.tanks.length
    })
    for(const i of placed(state))this.objects[i]??=this.makeCopy(i)
    this.objects.forEach((o,i)=>{
      o.root.visible=o.shadow.visible=this.slots[i]>=0
      o.glow.visible=false
      if(o.gravityDust)o.gravityDust.visible=false
    })
    if(this.w)this.layout(this.w,this.h)
  }
  locateTank(i){
    const g=this.tanks[i].group
    const {x,y,z}=g.position
    const mid=this.point(x,y+g.scale.y*.76,z)
    const r=Math.abs(this.point(x+g.scale.x*.51,y+g.scale.y*.76,z).x-mid.x)
    const top=this.point(x,y+g.scale.y*1.58,z)
    return {...mid,r,ry:Math.max(mid.y-top.y,r*1.15)}
  }
  point(x,y,z=0){
    const v=vec(x,y,z).project(this.camera)
    return {x:(v.x+1)*this.w*.5,y:(1-v.y)*this.h*.5}
  }
  locate(i){
    if(isTank(i))return this.locateTank(i-TANK)
    const o=this.objects[i],p=o.root.position
    return {...this.point(p.x,p.y+heights[kind(i)]*o.scale,p.z),r:o.scale*this.unit*.9}
  }
  layout(w,h){
    this.w=w;this.h=h
    const wide=w/h>1.1
    const unit=this.unit=Math.min(w/6.18,h/7.75)
    this.distance=h/(2*unit*Math.tan(this.camera.fov*PI/360))
    this.pitch=wide?.63:.705
    this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
    this.orient(0,0)
    // Convert a desired screen anchor to a point on a horizontal world plane.
    const planeAt=(px,py,y=0)=>{
      const dir=vec(px*2/w-1,1-py*2/h,.5).unproject(this.camera).sub(this.camera.position)
      return this.camera.position.clone().addScaledVector(dir,(y-this.camera.position.y)/dir.y)
    }
    const back=planeAt(w/2,h*.183).z
    const {desk,edge,band}=this.surface
    desk.scale.set(34,10-back,1);desk.position.z=(10+back)*.5
    desk.material.map.repeat.set(34/13,(10-back)/9)
    desk.material.map.offset.set(.5-17/13,.16)
    edge.position.set(0,.038,back);band.position.set(0,.132,back+.055)
    const reach=Math.min(w*.323,h*.344)
    const count=this.tanks.length,extended=count===4,tall=h>2*w
    const tankWidth=extended?Math.min(w*.113,h*.062):Math.min(w*.142,h*.078)
    // Keep room for four separate touch targets and the longest nameplate.
    const gap=extended?Math.min(w*.195,Math.max(68,h*.15)):Math.min(w*.211,h*.166)
    const tankY=extended ? h*(tall || h<350 ? .22 : .204) : h*(wide?.187:.197)
    const seat=planeAt(w*.5,tankY,0)
    // Account for perspective when sizing the vessel platform.
    const scale=tankWidth*(1-seat.z*cos(this.pitch)/this.distance)/unit
    const tankPos=planeAt(w*.5,tankY,.165+scale*.76)
    const spacing=gap*(1-tankPos.z*cos(this.pitch)/this.distance)/unit
    this.tanks.forEach(({group,shade},n)=>{
      group.position.set((n-(count-1)/2)*spacing,.165,tankPos.z)
      group.scale.setScalar(scale)
      shade.position.copy(group.position)
      shade.scale.setScalar(scale*1.62)
    })
    const length=spacing*(count-1)+scale*1.47
    this.plinth.position.set(0,.086,tankPos.z)
    this.plinth.scale.set(length,1,scale*1.38)
    this.lip.position.set(0,.116,tankPos.z+scale*.69)
    this.lip.scale.set(length,1,1)
    // Keep the back pair of objects clear of the outside nameplates.
    const rear=tall ? .377 : wide ? .39 : .412
    const rearReach=extended ? Math.min(w*.329,h*(h<360 ? .493 : .445)) : reach
    this.stations=[[-1,extended?rear:.349],[0,.5],[1,extended?rear:.348],[-1,.591],[1,.578]].map(([side,sy],i)=>{
      if(i===1)return vec(0,.095,0)
      const span=i===0||i===2 ? rearReach : reach
      const p=planeAt(w/2+span*side,sy*h,[.67,0,.39,.19,.5][i])
      p.y=.003;return p
    })
    const {a,b}=this.sides
    a.visible=b.visible=w/h>1.22
    a.position.copy(planeAt(Math.min(w*.03,w*.5-h*.62),h*.54))
    b.position.copy(planeAt(Math.max(w*.97,w*.5+h*.62),h*.475))
    this.travel=null
    this.objects.forEach((o,i)=>{
      if(this.slots[i]<0)return
      o.position.copy(this.stations[this.slots[i]])
      o.scale=this.size(i)
    })
  }
  size(i){
    const s=this.slots[i]
    if(s===1)return centers[kind(i)]
    // Compensate for perspective so nearer objects don't crowd their neighbours.
    const z=this.stations[s].z
    return small[kind(i)]*(1-z*cos(this.pitch)/this.distance)*.87
  }
  orient(x,y){
    const a=this.pitch+y, d=this.distance
    this.camera.position.set(sin(x)*cos(a)*d,sin(a)*d,cos(x)*cos(a)*d)
    this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld()
  }
  select(i){
    if(i===this.current)return
    select(this.state,i)
    this.travel={fraction:0,from:this.objects.map(o=>({pos:o.position.clone(),scale:o.scale}))}
  }
  step(time,dt){
    const t=this.reduced?0:time
    const {energy,target}=this.surface
    const pick=this.drag
    this.pan.x=slide(this.pan.x,this.aim.x,dt)
    this.pan.y=slide(this.pan.y,this.aim.y,dt)
    this.orient(this.pan.x,this.pan.y)
    if(this.travel){
      const f=this.travel.fraction=Math.min(1,this.travel.fraction+(this.reduced?1:dt*1.91))
      const ease=f*f*(3-2*f)
      this.objects.forEach((o,i)=>{
        if(this.slots[i]<0)return
        const start=this.travel.from[i],end=this.stations[this.slots[i]]
        o.position.lerpVectors(start.pos,end,ease)
        if(start.pos.distanceToSquared(end)>.03){
          const arc=sin(PI*f),dir=end.clone().sub(start.pos).normalize()
          o.position.y+=arc*(i===this.current?1.42:.22)
          o.position.x+=dir.z*.65*arc;o.position.z-=dir.x*.65*arc
        }
        o.scale=start.scale+(this.size(i)-start.scale)*ease
      })
      if(f===1)this.travel=null
    }
    const power=pick?.power||0
    const hue=essences[pick?.id??Math.max(0,kind(this.current))*2].color
    energy.material.color.set(pick?hue:'#ffc85e')
    energy.material.opacity=pick?.96:.20+.1*sin(t*1.9)
    energy.geometry.setDrawRange(0,6*Math.round(128*(pick?power:1)))
    this.tanks.forEach((vessel,n)=>{
      const tank=this.state.tanks[n]
      const amount=(tank?.power||0)/100
      const hot=pick?.target===TANK+n||pick?.from===TANK+n
      vessel.fill=this.reduced?amount:slide(vessel.fill,amount,dt)
      if(Math.abs(vessel.fill-amount)<.003)vessel.fill=amount
      vessel.group.userData.update(t,vessel.fill,tank?essences[tank.id].color:hue,tank?.id??-1,hot)
    })
    target.visible=pick?.target>=0&&!isTank(pick.target)
    if(target.visible){
      const p=this.objects[pick.target].position
      target.position.set(p.x,p.y+.017,p.z)
      target.material.color.set(hue);target.scale.setScalar(1+.05*sin(t*7))
    }
    this.flame.intensity=0
    this.objects.forEach(o=>{
      const {id:uid,root,model,position,scale}=o
      if(this.slots[uid]<0)return
      const id=kind(uid),record=this.state.objects[uid],layers=record.layers
      const active=pick&&(pick.from??this.current)===uid
      const drain=key=>Math.min(1,1-record.reserve[key%2]/100+(active&&pick.id===key?power:0))
      if(o.pigment)this.setPigment(o.pigment,drain(4))
      const received=key=>(layers.find(l=>l.id===key)?.power||0)/100
      const last=layers.at(-1),result=activeRecipe(this.state,uid)
      const tone=result?.color||essences[last?.id]?.color
      const floating=Math.max(0,(id===1?drain(2):0)+received(6)-received(2))
      const goal=Math.min(1.18,floating)*(uid===this.current?1.05:.77)
      // Damped vertical motion with contact at the desk. Substep on slow frames.
      for(let left=dt;left>0;left-=1/120){
        const h=Math.min(left,1/120)
        o.velocity+=((goal-o.lift)*102-o.velocity*14)*h
        o.lift=Math.max(0,o.lift+o.velocity*h)
      }
      const hover=o.lift*(1+.065*sin(2.1*t+id))
      root.position.copy(position);root.position.y+=hover
      const heavy=received(2)
      const disappear=id===4?drain(8)*.2:0
      root.scale.setScalar(scale*(1-disappear))
      root.scale.y*=1-heavy*.18-(id===1?drain(3)*.16:0)
      root.rotation.x=hover*.08*sin(t*1.32)
      root.rotation.z=hover*.13*cos(t*1.65)
      o.rotation=this.reduced?o.spin:slide(o.rotation,o.spin,dt)
      const away=1-Math.max(0,1-position.length()*.5)
      root.rotation.y=o.rotation+hover*.27*sin(t*.85)+(id===3?away*.34:0)
      const contact=this.slots[uid]===1?.10:.01
      o.shadow.position.set(position.x,contact,position.z)
      const diameter=scale*([1.78,2.43,2.42,2.27,2.26][id]+hover*.44)
      o.shadow.scale.set(diameter,diameter*(id===3?.63:.86),1)
      o.shadow.material.opacity=.84/(1+hover*2+Math.max(position.y-contact,0))
      if(o.gravityDust)this.liftDust(o,t)
      const aura=color(active?hue:tone||(id===1?'#76ffe0':'#ffc073'))
      const level=active?power:(last?.power||0)/100
      o.glow.visible=level>0||hover>.001
      o.glow.position.set(position.x,contact+.004,position.z)
      o.glow.material.color.copy(aura);o.glow.material.opacity=Math.min(.65,.48*level+.23*hover)
      if(id===0){
        const intensity=1-drain(0)
        model.userData.update(t,intensity)
        const light=intensity*(1.92+.14*sin(9*t))
        if(light>this.flame.intensity){
          this.flame.intensity=light
          this.flame.position.copy(root.position);this.flame.position.y+=model.userData.flameY*root.scale.y
        }
      }
      for(const [m,base] of o.materials){
        m.color.copy(base.color);m.emissive.copy(base.glow);m.emissiveIntensity=base.intensity
        if(m.name==='Gold veins'){m.emissiveIntensity+=hover*1.8+received(1)*3;continue}
        if(id===3 && m.name==='vanes')m.color.multiplyScalar(1-drain(6)*.52)
        if(id===4 && m.name==='Frost')m.opacity=1-drain(9)*.36
        if(level){
          m.color.lerp(aura,level*.36)
          m.emissive.multiplyScalar(base.intensity).add(aura.clone().multiplyScalar(level*(active?.18:.32)))
          m.emissiveIntensity=1
        }
      }
    })
    this.spell.color.set(hue);this.spell.intensity=isTank(pick?.from)?0:power*3.4
    this.spell.position.set(.16,1.28+(this.objects[this.current]?.lift||0),.72)
    this.scene.updateMatrixWorld()
  }
}
