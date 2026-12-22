import * as T from './vendor/three.module.js'
import {kit,finishes} from './joinery.js'
import {buildFittings} from './fittings.js'
import {buildGarden} from './garden.js'
import {buildCellar} from './cellar.js'
import {patrons} from './orders.js'
import {crop} from './cultivation.js'

const {PI,cos,sin}=Math
const mix=(a,b,t)=>a+(b-a)*t
const clamp=x=>Math.max(0,Math.min(1,x))

function joinWalls(k){
  const {box,rod,mesh}=k
  // Split the slab around the open stairwell. The brass rail follows its
  // exact footprint in walking.js and also fences the drop on the south side.
  for(const [x,z,w,d] of [[-.875,0,7.25,10],[3.625,-3.06,1.75,3.88],[3.625,4.275,1.75,1.45]]){
    box('boards',x,-.08,z,w,.16,d)
    box('stone',x,-.179,z,w,.042,d)
  }
  box('tile',0,-3.09,0,9,.18,10)
  box('stone',4.6,-.10,1.215,.2,.21,4.69)
  box('stone',2.75,-1.5,1.215,.138,3,4.67)
  box('stone',3.625,-1.5,-1.12,1.75,3,.13)
  for(let i=0;i<18;i++){
    const z=-1.12+(i+.5)*4.67/18,y=-(i+1)*3/18
    box('wood',3.625,y-.095,z,1.75,.19,4.67/18)
    box('brass',3.625,y+.003,z+.113,1.74,.009,.027)
  }
  for(const [x1,z1,x2,z2,count] of [[2.75,-1.12,2.75,3.55,17],[2.75,3.55,4.5,3.55,7]]){
    for(const y of [.085,.96])rod('wood',x1,y,z1,x2,y,z2,.072)
    for(let i=0;i<count;i++){
      const u=i/count,x=mix(x1,x2,u),z=mix(z1,z2,u)
      if(!i){
        box('darkwood',x,.54,z,.17,1.08,.17)
        box('brass',x,1.06,z,.186,.035,.186)
        k.ball('wood',x,1.17,z,.11)
      }else{
        k.cyl('wood',x,.52,z,.03,.042,.86,7)
        k.cyl('wood',x,.29,z,.06,.044,.26,7)
        k.cyl('brass',x,.43,z,.049,.049,.02,7)
      }
    }
  }
  box('darkwood',0,4.29,0,9.4,.18,10.3)
  box('plaster',0,2.15,5.1,9.4,4.3,.2)
  for(const x of [-4.6,4.6])box('plaster',x,2.1,0,.2,4.2,10)
  for(const z of [-4.9,-2.38,0,2.38,4.9]){
    box('wood',0,4,z,9,.29,.25)
    for(const sign of [-1,1]){
      const x=sign*4.39
      box('wood',x,2,z,.22,4,.24)
      box('darkwood',sign*3.97,3.51,z,1.25,.21,.18,0,0,sign*-.87)
    }
  }
  for(const x of [-3.7,-1.82,0,1.82,3.7])box('wood',x,4.1,0,.13,.18,10)
  // North shopfront. A real open arch (not a portal) leads out to the beds.
  for(const [l,r,h] of [[-4.5,2.05,4.3],[3.95,7.15,4.3]])box('plaster',(l+r)*.5,h*.5,-5.1,r-l,h,.2)
  box('wood',3,3.92,-5.1,1.9,.82,.2)
  for(const x of [-4.31,-2.56,1.62,2.02,3.98,4.4]){
    box('wood',x,2,-4.95,.14,4,.18)
    box('darkwood',x,2,-5.26,.18,4,.18)
    for(const y of [.18,2.48])box('brass',x,y,-5.1,.19,.04,.56)
  }
  for(const z of [-4.93,-5.27]){
    mesh('darkwood',new T.TorusGeometry(.968,.1,7,28,PI),3,2.53,z)
    mesh('brass',new T.TorusGeometry(.898,.016,5,28,PI),3,2.53,z+.04)
  }
  for(const side of [-1,1])for(let i=0;i<16;i++){
    const u=(i+.5)/16,h=1-Math.sqrt(1-u*u)
    box('wood',3+side*u*.95,3.54-.5*h,-5.1,.061,h+.092,.25)
  }
  // A sunlit harbor seen through individual leaded panes.
  const windowMat=new T.MeshBasicMaterial({map:k.texture('harbor'),color:0xfff4df})
  const pane=new T.Shape()
  pane.moveTo(-1.8,0)
  pane.lineTo(1.8,0)
  pane.lineTo(1.8,1.42)
  pane.absellipse(0,1.42,1.8,1.32,0,PI,false)
  pane.closePath()
  const geo=new T.ShapeGeometry(pane),uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/3.6+.5,uv.getY(i)/2.74)
  const cx=-.46
  mesh(windowMat,geo,cx,1.02,-4.98)
  for(const [r,t,material] of [[1.825,.116,'wood'],[1.73,.02,'brass']]){
    mesh(material,new T.TorusGeometry(r,t,8,36,PI).scale(1,.733,1),cx,2.44,-4.92)
    for(const d of [-1,1])box(material,cx+d*r,1.74,-4.92,t*2,1.46,.12)
  }
  for(let i=-5;i<=5;i++){
    const h=1.42+1.32*Math.sqrt(1-i*i/36)
    box('darkwood',cx+i*.30,1.02+h/2,-4.936,i%3?.019:.065,h,.045)
  }
  for(let i=0;i<7;i++){
    const y=1.045+.407*i,w=y<=2.44?3.6:3.6*Math.sqrt(1-((y-2.44)/1.32)**2)
    box('darkwood',cx,y,-4.93,w,.024,.045)
  }
  box('wood',cx,1,-4.9,3.88,.14,.24)
  box('wood',0,.18,4.92,9,.36,.12)
  box('wood',-1.24,.18,-4.92,6.52,.36,.12)
  box('wood',4.23,.18,-4.92,.54,.36,.12)
  box('tile',3,-.061,-5.14,1.96,.119,.34)
  // Solid wall above the stair, visible on the way down.
  for(let i=0;i<5;i++)box('wood',4.46,1.46,i*.96-.67,.09,2.92,.055)
  for(let i=0;i<3;i++)box('darkwood',4.46,.13+i*1.38,1.2,.092,.105,4.65)
  mesh(new T.MeshLambertMaterial({map:k.texture('runner')}),new T.PlaneGeometry(2.16,6.33),-.39,.009,.544,-PI/2)
  k.shadow(-.4,.009,-2.98,5.3,1.33)
  k.shadow(-3.16,0,0,2.2,5)
  box('wood',4.43,1.5,1.05,.099,1.22,1.26)
  mesh(new T.MeshLambertMaterial({map:k.texture('dial'),alphaTest:.38}),new T.CircleGeometry(.49,44),4.356,1.5,1.05,0,-PI/2)
}

function lamp(k,x,y,z,chain){
  const {ring,rod,cyl}=k
  if(chain>0)rod('iron',x,y,z,x,y+chain,z,.012)
  ring('brass',x,y+.32,z,.065,.013)
  cyl('brass',x,y+.225,z,.061,.205,.12,8)
  cyl('darkwood',x,y-.203,z,.17,.112,.074,8)
  for(const a of [0,PI/2,PI,-PI/2]){
    const u=x+cos(a)*.143,v=z+sin(a)*.143
    rod('brass',u,y-.19,v,u,y+.2,v,.012,6)
  }
  cyl('flame',x,y,z,.08,.096,.29,8)
  k.glow(x,y,z,.98,0xffa849,.75)
}

// Late sunlight through the leaded panes. A static pool of warm light on
// the wood, with a soft penumbra, costs one transparent draw instead of a
// second shadow pass on every frame.
function afternoon(k){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d')
  for(let i=0;i<12;i++)for(let j=0;j<7;j++){
    const h=1.42+1.32*Math.sqrt(1-((i-5.5)/6)**2)
    const w=i%3?2:6
    const y=485-j*66
    if(j*.4>h)continue
    c.shadowBlur=12
    c.shadowColor='#ffdfa0'
    c.fillStyle='#ffdc9f'
    c.fillRect(14+i*40+w,y-61,39-w,60)
  }
  c.globalCompositeOperation='destination-in'
  const g=c.createRadialGradient(235,260,12,235,260,240)
  g.addColorStop(0,'#fff')
  g.addColorStop(.7,'#ffffffb0')
  g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,512,512)
  const tex=new T.CanvasTexture(canvas)
  const patch=new T.PlaneGeometry(4.7,5.8)
  const pos=patch.attributes.position
  for(let i=0;i<pos.count;i++)pos.setX(i,pos.getX(i)+.42*pos.getY(i))
  k.mesh(new T.MeshBasicMaterial({map:tex,color:0xffb558,transparent:true,opacity:.29,
    depthWrite:false,blending:T.AdditiveBlending}),patch,-.16,.017,-.44,-PI/2)
  // Dried herbs suspended from the joists.
  for(const [x,z] of [[-2.71,-2.32],[-2.97,-2.32],[-1.88,.06],[1.65,.03],[1.94,.04],[2.23,.03]]){
    const y=3.47+.12*sin(11*x)
    k.rod('paper',x,y,z,x,4,z,.006,4)
    for(let j=0;j<13;j++){
      const angle=j*2.4,r=.08+.064*cos(3.3*j)
      const u=x+r*cos(angle),v=z+r*sin(angle),h=y-.32-.12*sin(j*5)
      k.rod(0x77733a,x,y+.06,z,u,h,v,.012,4)
      k.ball(j%3?0x66642c:x>0?0xa880aa:0xb47530,u,h,v,.036,.104,.027,5)
    }
    k.cyl('brass',x,y-.04,z,.032,.055,.045,6)
  }
}

export function buildShop(){
  const scene=new T.Scene(),surfaces=finishes()
  scene.background=new T.Color(0xc6ddec)
  scene.fog=new T.FogExp2(0xe5b980,.023)
  function section(){
    const root=new T.Group()
    scene.add(root)
    return kit(root,surfaces)
  }
  const shell=section(),inside=section(),garden=section(),below=section()
  joinWalls(shell)
  afternoon(shell)
  buildFittings(inside)
  buildCellar(below)
  const grow=buildGarden(garden)
  lamp(shell,-2.46,2.19,-3.04,1.81)
  lamp(shell,1.47,2.19,-3.04,1.81)
  lamp(shell,3.36,2.62,-1.17,1.38)
  lamp(shell,3.08,-.73,3.88,.53)
  lamp(shell,-1.86,2.6,2.02,1.45)
  shell.light(-1.12,2.65,-2.10,0xffbe6f,7,6)
  shell.light(3.73,.91,2.88,0xffb054,4.5,5)
  for(const part of [shell,inside,garden,below])part.finish()
  const hemi=new T.HemisphereLight(0xffefda,0xb68463,1.22)
  const sun=new T.DirectionalLight(0xffe1a4,1.6)
  sun.position.set(4,8,-8)
  scene.add(hemi,sun)
  const portraits=patrons.map(([name])=>surfaces.texture(name.toLowerCase()))
  const patron=new T.Mesh(new T.PlaneGeometry(.876,1.095),new T.MeshBasicMaterial({alphaTest:.26,transparent:true,side:T.DoubleSide,map:portraits[0]}))
  patron.position.set(-.44,1.302,-4.12)
  scene.add(patron)
  const camera=new T.PerspectiveCamera(64,1,.047,32)
  camera.rotation.order='YXZ'
  let last=-1
  function update(player,s,bob,visitor=s.shop.visitor){
    const {x,y,z,yaw,pitch}=player
    camera.position.set(x,y+1.59+bob,z)
    camera.rotation.set(pitch,yaw,0)
    camera.updateMatrixWorld()
    const out=clamp((-z-4.2)/1.45),depth=clamp(-y/2.8)
    hemi.intensity=1.35+out*.72-depth*.67
    sun.intensity=1.65+out*.95-depth*1.24
    garden.root.visible=y>-.3
    inside.root.visible=y> -2.6
    below.root.visible=z>-5.1
    patron.visible=inside.root.visible
    if(visitor!==last){
      last=visitor
      patron.material.map=portraits[last]
    }
    if(garden.root.visible)grow(crop(s,'lavender').growth,crop(s,'mint').growth)
  }
  return {camera,scene,update,hasPortrait:i=>!!portraits[i]?.image}
}
