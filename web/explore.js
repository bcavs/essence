import * as T from './vendor/three.module.js'
import {buildShop} from './shop-room.js'
import {spawn,move,canStand,area} from './walking.js'
import {tend,crop,normalizeGarden} from './cultivation.js'
import {order,patrons,assess} from './orders.js'
import {audio} from './sound.js'
import {signal} from './platform.js'

const $=id=>document.getElementById(id)
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const {PI,sin,cos,hypot}=Math
const names={hall:'Old Apothecary',garden:'Herb garden',cellar:'Cellar'}
const landmarks=[
  // id, area, anchor in world space, interaction distance
  ['counter','hall',-.43,1.14,-3.19,2.44],
  ['bench','hall',-3.38,1.1,.34,2.47],
  ['garden','hall',3,1.7,-5,0],
  ['cellar','hall',3.43,1.08,-1.12,0],
  ['mint','garden',4.82,.91,-8.65,2.91],
  ['lavender','garden',1.16,.91,-8.65,2.91],
  ['still','cellar',-2.12,-1.87,-3.75,2.5],
  ['ice','cellar',1.41,-1.91,-3.76,2.5]
]
// Optional shortcuts also make every workstation accessible without a drag.
const jumps={
  hall:[0,0,3.65,0,-.12],counter:[-.44,0,-1.94,0,-.11],
  bench:[-2.24,0,.24,PI/2,-.38],garden:[3,0,-5.82,0,-.16],
  cellar:[-.26,-3,.76,0,-.1]
}

export function explore(renderer,api,reduced){
  const {state,save}=api
  const room=buildShop(),camera=room.camera
  const hud=$('walk'),map=$('shopMap'),pad=$('stick'),knob=$('thumb'),action=$('interact')
  const restored=state().walker
  const p=spawn()
  if(restored&&canStand(restored.x,restored.y,restored.z)&&Number.isFinite(restored.yaw)&&Number.isFinite(restored.pitch)){
    Object.assign(p,{x:restored.x,y:restored.y,z:restored.z,yaw:restored.yaw%(2*PI),pitch:clamp(restored.pitch,-1.24,1.18)})
  }
  state().garden=normalizeGarden(state().garden)
  const markers=landmarks.map(([id,place,x,y,z,range])=>{
    const tag=document.createElement('button')
    tag.className='waypoint'
    $('signs').appendChild(tag)
    tag.onclick=()=>{
      if(tag.classList.contains('nearby'))use(id)
      else if(jumps[id])jump(id)
      else show('Walk closer to use this station.')
    }
    return {id,place,x,y,z,range,tag}
  })
  let near=null,active=false,dirty=false,seen=false,clock=0,lastStep=0,lastSaved=0,until=0
  let width,height,joystick=null,look=null,stickX=0,stickY=0,steps=0
  const keys=new Set(),pos=new T.Vector3()
  function write(){
    if(!dirty)return
    dirty=false
    state().walker={...p}
    save()
    lastSaved=performance.now()
  }
  function stop(){
    keys.clear();look=null;joystick=null;stickX=stickY=0
    knob.style.transform=''
    write()
  }
  function resize(){
    width=hud.clientWidth;height=hud.clientHeight
    if(!width||!height)return
    camera.aspect=width/height
    camera.fov=clamp(75-13*(camera.aspect-.5),54,76)
    camera.updateProjectionMatrix()
    const ratio=Math.min(window.devicePixelRatio||1,1.65,Math.sqrt(930000/(width*height)))
    renderer.setPixelRatio(ratio)
    renderer.setSize(width,height,false)
    talking=-1
    paint(0)
  }
  function mode(walk){
    stop()
    active=walk
    hud.hidden=!walk
    $('game').classList.toggle('roaming',walk)
    $('game').inert=walk
    $('explore').hidden=walk
    $('walkNote').textContent=''
    until=0
    if(walk)resize()
    else api.bench()
  }
  function show(line){
    $('walkNote').textContent=line
    until=performance.now()+2900
  }
  function use(id){
    if(!active||!id||document.querySelector('dialog[open]'))return
    stop()
    if(id==='counter')return api.counter()
    if(id==='bench')return mode(false)
    if(!['mint','lavender','still','ice'].includes(id))return
    const text=tend(state(),id)
    show(text)
    if(text.startsWith('Added')){
      audio.bottle(true,.35);signal('transfer')
    }else if(text.startsWith('Watered'))audio.bottle(false,.32)
    else audio.pick(id==='mint'?2:3)
    api.changed()
    labels(area(p))
  }
  let talking=-1
  function conversation(){
    const guest=Number($('shop').dataset.guest)
    if(talking===guest)return
    if(room.hasPortrait(guest))talking=guest
    const tall=width<height
    camera.fov=tall?58:46
    camera.updateProjectionMatrix()
    room.update({x:-.44,y:0,z:-2.63,yaw:tall?0:-.377,pitch:tall?-.292:-.087},state(),0,guest)
    renderer.render(room.scene,camera)
  }
  $('shop').addEventListener('close',()=>{
    if(!active)return
    talking=-1
    resize()
  })
  function openMap(){
    stop()
    $('herbs').textContent='Lavender × '+state().garden.lavender+'    ·    Mint × '+state().garden.mint
    audio.flip()
    map.showModal()
  }
  map.onclick=e=>{
    const id=e.target.closest('button')?.dataset.goto
    if(e.target===map||e.target.closest('#foldMap'))map.close()
    if(!Object.hasOwn(jumps,id))return
    map.close()
    jump(id)
  }
  function jump(id){
    stop()
    ;[p.x,p.y,p.z,p.yaw,p.pitch]=jumps[id]
    dirty=true;write()
    paint(0)
    if(id==='bench'||id==='counter')use(id)
  }
  $('showMap').onclick=openMap
  $('walkSound').onclick=()=>{api.mute();updateSound()}
  function updateSound(){
    const muted=$('sound').classList.contains('off')
    $('walkSound').setAttribute('aria-label',muted?'Enable sound':'Mute sound')
    $('walkSound').classList.toggle('silent',muted)
  }
  $('explore').onclick=()=>{if(api.leave()){updateSound();mode(true)}}
  action.onclick=()=>use(near)
  function labels(place){
    const s=state(),visitor=patrons[s.shop.visitor][0]
    const text={bench:'Workbench',counter:visitor,garden:'Garden',cellar:'Cellar stairs',ice:'Ice chest',still:'Copper still',mint:'Mint',lavender:'Lavender'}
    const title=p.y<0&&p.y>-3?'Cellar stairs':names[place]
    const hint=place==='garden'?'Lavender × '+s.garden.lavender+'   ·   Mint × '+s.garden.mint:
      place==='cellar'?'Distill herbs or collect Cold':
        assess(s).ready?'Seal charm for '+visitor:s.shop.seen?order(s).title+' · '+visitor:visitor+' is at the counter'
    for(const [id,word] of [['walkTitle',title],['walkDay','Day '+s.shop.day],['walkCoins',String(s.shop.coins)],['quest',hint]]){
      if($(id).textContent!==word)$(id).textContent=word
    }
    let candidate=null,best=Infinity
    for(const m of markers){
      const {x,y,z,range,id,tag}=m
      if(m.place!==place||p.y!==0&&p.y!==-3){tag.hidden=true;continue}
      // A long raised bed is reachable along its full length, even when
      // the center of the row is behind the player's shoulder.
      const aimZ=place==='garden'?clamp(p.z-1.55*cos(p.yaw),-10.38,-7.04):z
      const dx=x-p.x,dz=aimZ-p.z,d=hypot(dx,dz)
      const dot=(-sin(p.yaw)*dx-cos(p.yaw)*dz)/Math.max(.01,d)
      const delta=d+1.55*(1-dot)
      if(d<range&&dot>.49&&delta<best){
        best=delta;candidate=id
      }
      pos.set(x,y,aimZ).project(camera)
      const show=pos.z<1&&pos.z>0&&Math.abs(pos.x)<(width>height?1.07:.94)&&pos.y>-.54&&pos.y<.62&&d>.8
      tag.hidden=!show
      if(!show)continue
      if(tag.textContent!==text[id])tag.textContent=text[id]
      tag.style.left=clamp((pos.x+1)*width*.5,57,width-57)+'px'
      tag.style.top=(1-pos.y)*height*.5+'px'
      tag.classList.toggle('nearby',d<range)
    }
    near=candidate
    action.hidden=!near
    if(near){
      const label=near==='lavender'||near==='mint'?crop(s,near).label:
       ({bench:'Use workbench',counter:'Talk to '+visitor,still:'Distill herbs',ice:'Collect Cold'})[near]
      if(action.textContent!==label)action.textContent=label
    }
    if(until&&performance.now()>until){until=0;$('walkNote').textContent=''}
  }
  let lastView='',lastDraw=-1
  function paint(dt){
    clock+=dt
    const key=(...list)=>Number(list.some(k=>keys.has(k)))
    const forward=key('w','arrowup')-key('s','arrowdown')-stickY
    const right=key('d')-key('a')+stickX
    const turn=key('arrowleft','q')-key('arrowright','e')
    if(turn){p.yaw=(p.yaw+turn*dt*1.91)%(PI*2);dirty=true}
    const length=hypot(forward,right)
    let bob=0
    if(length>.1){
      const dist=dt*2.38/Math.max(1,length)
      const oldX=p.x,oldZ=p.z
      move(p,(right*cos(p.yaw)-forward*sin(p.yaw))*dist,(-right*sin(p.yaw)-forward*cos(p.yaw))*dist)
      const taken=hypot(oldX-p.x,oldZ-p.z)
      if(taken>0){
        dirty=true;steps+=taken
        if(!reduced)bob=.018*sin(steps*8.9)
        if(steps-lastStep>.76){lastStep=steps;audio.step()}
      }
    }
    if(dirty&&(!length&&!turn&&!look||performance.now()-lastSaved>2400))write()
    if(!seen&&(dirty||steps>.14||clock>11||near)){
      seen=true;$('lookHelp').hidden=true
    }
    const place=area(p)
    // When standing still, leave the canvas composited. Keep the developing
    // beds and late-loading textures fresh without running the GPU at 30 Hz.
    const frame=[p.x,p.y,p.z,p.yaw,p.pitch,width,height,state().shop.visitor,bob].join('/')
    if(!dt||frame!==lastView||clock-lastDraw>(place==='garden'?.15:.7)){
      lastView=frame;lastDraw=clock
      room.update(p,state(),bob)
      renderer.render(room.scene,camera)
      labels(place)
    }
  }
  const press=e=>{
    if(e.target.closest('button')||e.button!==0)return
    const stick=e.target.closest('#stick')
    if(stick&&!joystick){
      const r=pad.getBoundingClientRect()
      joystick={pointer:e.pointerId,x:r.left+r.width/2,y:r.top+r.height/2,r:r.width*.37}
    }else if(!stick&&!look)look={pointer:e.pointerId,x:e.clientX,y:e.clientY}
    else return
    hud.setPointerCapture(e.pointerId)
    drag(e)
  }
  function drag(e){
    if(e.pointerId===joystick?.pointer){
      const dx=e.clientX-joystick.x,dy=e.clientY-joystick.y,m=Math.max(joystick.r,hypot(dx,dy))
      stickX=dx/m;stickY=dy/m
      knob.style.transform='translate('+stickX*joystick.r+'px,'+stickY*joystick.r+'px)'
    }
    if(e.pointerId===look?.pointer){
      const speed=3.1/Math.min(660,Math.max(370,width))
      p.yaw=(p.yaw-(e.clientX-look.x)*speed)%(PI*2)
      p.pitch=clamp(p.pitch-(e.clientY-look.y)*speed*.74,-1.24,1.18)
      dirty=true
      look.x=e.clientX;look.y=e.clientY
    }
  }
  function release(e){
    if(e.pointerId===joystick?.pointer){
      joystick=null;stickX=stickY=0;knob.style.transform=''
    }
    if(e.pointerId===look?.pointer)look=null
    if(!look&&!joystick)write()
  }
  hud.addEventListener('pointerdown',press)
  hud.addEventListener('pointermove',drag)
  for(const ev of ['pointerup','lostpointercapture','pointercancel'])hud.addEventListener(ev,release)
  hud.oncontextmenu=e=>e.preventDefault()
  window.addEventListener('blur',stop)
  window.addEventListener('pagehide',stop)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  document.addEventListener('keydown',e=>{
    if(!active||document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey)return
    const k=e.key.toLowerCase()
    if(!e.repeat&&k==='m')openMap()
    else if(!e.repeat&&k==='f')use(near)
    else if(['w','s','a','d','q','e','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){
      e.preventDefault();keys.add(k)
    }
  })
  document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
  updateSound()
  mode(true)
  return {paint,resize,conversation,get active(){return active}}
}
