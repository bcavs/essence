import {isApp,journalKey,readProgress,signal,writeProgress} from './platform.js'
import * as T from './vendor/three.module.js'
import {items,essences,recipes,trace,strength} from './alchemy.js'
import {Motes} from './motes.js'
import {audio} from './sound.js'

const $=id=>document.getElementById(id)
const game=$('game')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches

import {explore} from './explore.js'
import {shopCounter} from './shop.js'
import {shopState,restock,pourLimit} from './orders.js'
import {inventory} from './drawer.js'
import {kind,name,native,isTank,TANK,SAVE,restore,activeRecipe,units,quote,transfer,fresh,validate} from './stock.js'

export function play(world,renderer){
  let shopWalk
  const fx=new Motes($('fx'))
  fx.spatial=true
  const snapshot=readProgress()
  let muted=false,found={},added=false
  let width,height,gesture=null,draw=null,finished=-1,points=[],last=0,elapsed=0
  world.load(isApp() ? (validate(snapshot?.workshop) ? snapshot.workshop : fresh()) : restore())
  const state=()=>world.state
  state().shop=shopState(state().shop)
  const current=()=>world.current
  const available=i=>isTank(i)?i<TANK+state().tanks.length:world.slots[i]>=0

  try{
    const saved=isApp() ? snapshot?.journal || {} : JSON.parse(localStorage.getItem(journalKey)||'{}')
    muted=!!saved.muted
    for(const {name} of recipes){
      const best=saved.found?.[name]
      if(Number.isInteger(best)&&best>0&&best<=100)found[name]=best
    }
  }catch{}
  function save(){
    try{
      writeProgress(SAVE,state(),{muted,found})
    }catch{ $('storedCount').textContent='!'; $('handle').title='Storage unavailable in this browser' }
  }

  const hits=Array.from({length:TANK+4},(_,i)=>{
    const btn=document.createElement('button')
    btn.className=isTank(i)?'reservoir':'pick'
    btn.dataset.item=i
    btn.dataset.label=name(i)
    if(isTank(i))btn.appendChild(document.createElement('span'))
    $('field').appendChild(btn)
    return btn
  })
  const drawer=inventory(world,(line,tip)=>{
    added=false
    fx.effect=null;finished=-1
    refresh()
    render(0)
    save()
    if(current()>=0)message(line,tip)
  },()=>{
    if(gesture)return false
    cancel()
    return true
  })

  const counter=shopCounter(state,()=>{
    if(gesture)return false
    cancel()
    return true
  },event=>{
    if(event==='tank'){
      world.load(state())
      render(0)
    }
    refresh()
    save()
  })

  function resize(){
    if(shopWalk?.active)return shopWalk.resize()
    width=game.clientWidth;height=game.clientHeight
    if(!width||!height)return
    const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(1800000/(width*height)))
    renderer.setPixelRatio(ratio)
    renderer.setSize(width,height,false)
    world.layout(width,height)
    fx.resize(width,height,{x:width/2,y:height/2,r:world.unit*1.45})
    render(0)
  }
  function render(dt){
    if(shopWalk?.active)return shopWalk.paint(dt)
    world.step(elapsed,dt)
    renderer.render(world.scene,world.camera)
    points=hits.map((btn,i)=>{
      if(!available(i))return null
      const p=world.locate(i)
      const r=isTank(i)?Math.max(22,p.r*1.16):Math.max(26,p.r*1.05)
      const ry=isTank(i)?Math.max(23,p.ry):kind(i)===0?r*1.22:r
      const size=Math.round(r*2)+'px',high=Math.round(ry*2)+'px'
      if(btn.style.width!==size)btn.style.width=size
      if(btn.style.height!==high)btn.style.height=high
      btn.style.transform='translate('+Math.round(p.x-r)+'px,'+Math.round(p.y-ry)+'px)'
      return p
    })
    fx.dial=points[draw?.from??current()]||{x:width/2,y:height/2,r:world.unit}
    if(finished>=0&&fx.effect)fx.effect.center=points[finished]
  }
  function loop(now){
    requestAnimationFrame(loop)
    if(document.hidden)return
    if(document.querySelector('dialog[open]')){
      if(shopWalk?.active&&$('shop').open)shopWalk.conversation()
      return
    }
    const diff=now-last
    if(diff<(gesture||world.travel?14:30))return
    const dt=Math.min(.062,diff/1000)
    elapsed+=dt;last=now
    render(dt)
  }
  function message(title,tip=''){
    if($('line').textContent!==title)$('line').textContent=title
    if($('tip').textContent!==tip)$('tip').textContent=tip
  }
  const record=i=>state().objects[i]
  const tank=i=>state().tanks[i-TANK]
  const choices=()=>current()<0?[]:added?record(current()).layers.map(l=>l.id):native(current())
  function describe(){
    const i=current()
    if(i<0)return message('The bench is clear.','Open Inventory to place an object.')
    const doses=record(i).layers,magic=activeRecipe(state(),i)
    if(doses.length){
      const details=doses.map(d=>essences[d.id].name+' '+d.power).join('  ·  ')
      message(magic?magic.name+'  ·  '+details:details,added?'Drag an infusion to draw it back out.':'Tap Infusions to draw out added essences.')
    }else if(record(i).reserve.every(x=>!x)){
      message('Both essences are depleted.','Pour from a tank or infuse this object.')
    }else if(kind(i)===1&&units(state(),i,2)>0){
      message('Drag Weight to a tank or object.','Circle the dial first to draw more.')
    }else{
      message('Drag an essence to a tank or object.','Tap a filled tank to use its contents.')
    }
  }
  function focusLabel(){
    $('focus').textContent=current()<0?'Empty bench':name(current())
  }
  function refresh(){
    const i=current(),hasAdded=i>=0&&record(i).layers.length>0
    if(!hasAdded)added=false
    focusLabel()
    $('flip').hidden=!hasAdded
    $('flip').textContent=added?'Native':'Infusions · '+(hasAdded?record(i).layers.length:'')
    const opts=choices()
    while($('essences').children.length>opts.length)$('essences').lastElementChild.remove()
    opts.forEach((id,j)=>{
      const e=essences[id],amount=units(state(),i,id)
      const btn=$('essences').children[j]||document.createElement('button')
      btn.className='draw'+(amount?'':' empty');btn.dataset.id=id
      btn.style.setProperty('--accent',e.color);btn.style.setProperty('--deep',e.shade)
      btn.style.setProperty('--level',amount+'%')
      btn.innerHTML='<b class="gem"><svg viewBox="0 0 32 32" aria-hidden="true">'+e.icon+'</svg></b><span>'+e.name+'<strong>'+amount+'</strong></span>'
      btn.setAttribute('aria-label','Draw '+e.name+', '+amount+' units left')
      btn.setAttribute('aria-disabled',String(amount===0))
      if(!btn.isConnected)$('essences').appendChild(btn)
    })
    hits.forEach((btn,j)=>{
      btn.hidden=!available(j)
      if(btn.hidden)return
      if(isTank(j)){
        const t=tank(j),e=t&&essences[t.id]
        btn.classList.toggle('full',!!t)
        btn.style.setProperty('--tone',e?.color||'#edd398')
        btn.firstElementChild.innerHTML=t?e.name+' <b>'+t.power+'</b>':'Empty'
        btn.setAttribute('aria-label',name(j)+(t?', '+t.power+' units of '+e.name:', empty'))
      }else{
        btn.setAttribute('aria-pressed',String(j===i))
        btn.setAttribute('aria-label',[name(j),...record(j).layers.map(l=>essences[l.id].name+' '+l.power)].join(', '))
      }
    })
    drawer.count()
    game.classList.toggle('four',state().tanks.length===4)
    counter.update()
    describe()
  }

  function inspect(i){
    if(i===current()){
      if(!reduced)world.objects[i].spin+=Math.PI*.5
      describe()
      return
    }
    audio.pick(kind(i))
    added=false;world.select(i)
    fx.effect=null;finished=-1
    refresh();save()
  }
  function halt(){
    game.classList.remove('dragging','measuring')
    $('measures').hidden=true
    fx.drag=world.drag=draw=null
    hits.forEach(h=>h.classList.remove('hot','armed','bad'))
    for(const btn of $('essences').children)btn.classList.remove('active')
    focusLabel()
  }
  function cancel(){
    gesture=null
    if(draw){halt();audio.cancel();describe()}
  }
  $('flip').onclick=()=>{
    if(gesture)return
    cancel();added=!added;audio.pick(1);refresh()
  }
  function amount(){
    const limit=units(state(),draw.from,draw.id)
    return Math.min(limit,isTank(draw.from)?pourLimit(state()):strength(draw.charge))
  }
  $('measures').onclick=e=>{
    const button=e.target.closest('[data-dose]')
    if(!button||gesture||!isTank(draw?.from)||!state().shop.valve)return
    state().shop.dose=Number(button.dataset.dose)
    audio.pick(0);save();feedback()
  }
  function feedback(){
    const {from,target,id}=draw
    const pouring=isTank(from),request=amount()
    const measuring=pouring&&state().shop.valve
    game.classList.toggle('measuring',measuring)
    $('measures').hidden=!measuring
    if(measuring){
      for(const btn of $('measures').querySelectorAll('button')){
        btn.setAttribute('aria-pressed',String(+btn.dataset.dose===state().shop.dose))
      }
    }
    const q=target<0?null:quote(state(),from,target,id,request)
    const qty=q?.amount??request
    world.drag={from,id,power:qty/100,target:q?.error?-1:target}
    const essence=essences[id].name
    hits.forEach((btn,i)=>{
      btn.classList.toggle('hot',i===target)
      btn.classList.toggle('bad',i===target&&!!q?.error)
      btn.classList.toggle('armed',isTank(i)&&i===from)
    })
    $('focus').textContent=essence+' · '+qty
    if(q?.error)return message(q.error,'Choose another target or tap the source.')
    if(target>=0)return message('Release to move '+qty+' to '+name(target)+'.',qty<request?'The excess stays at the source.':isTank(target)?'Store this essence for later.':'Infuse this object.')
    if(pouring)return message(measuring?'Choose a dose, then tap a target.':'Pour into an object or matching tank.','Tap the same tank to cancel.')
    const remaining=units(state(),from,id)-qty
    message(remaining?'Circle the dial to draw more.':'All available '+essence+' gathered.',
      gesture?'Release on an object or tank.':'Tap a target or the source to cancel.')
  }
  function begin(from,id,point){
    if(id==null||!units(state(),from,id)){
      cancel()
      message(isTank(from)?'This tank is empty.':essences[id].name+' is depleted.',
        isTank(from)?'Drag an essence here to fill it.':'Return it from a tank or use another copy.')
      return false
    }
    const initial=draw?.id===id&&draw.from===from?draw.charge:0
    draw={from,point,id,initial,charge:initial,angle:null,travel:0,target:-1}
    fx.effect=null;finished=-1
    fx.grab(point)
    fx.drag=gesture?draw:null
    audio.grab(id)
    game.style.setProperty('--magic',essences[id].color)
    game.classList.add('dragging')
    for(const btn of $('essences').children)btn.classList.toggle('active',!isTank(from)&&+btn.dataset.id===id)
    feedback()
    return true
  }
  function deliver(to){
    const {from,id}=draw
    const requested=amount()
    const result=transfer(state(),from,to,id,requested)
    if(result.error){
      draw.target=-1;fx.drag=null
      feedback();audio.cancel()
      message(result.error,'Choose another target or tap the source.')
      return
    }
    const {discovery,amount:qty,total,remaining}=result
    const fresh=discovery&&!found[discovery.name]
    if(discovery){
      if(fresh)$('journal').classList.add('fresh')
      found[discovery.name]=Math.max(found[discovery.name]||0,total)
    }
    halt()
    const e=essences[id],color=discovery?.color||e.color
    if(!isTank(to)){
      finished=to
      fx.effect={id,power:total,color,name:discovery?.name,center:points[to]}
    }
    fx.burst(points[to],color,Math.round(20+qty*.4))
    signal(fresh?'discovery':'transfer')
    if(isTank(to))audio.bottle(true,total/100)
    else if(isTank(from)&&!fresh)audio.bottle(false,remaining/100)
    else audio.release(qty,!!fresh)
    refresh();save()
    const overflow=qty<requested?remaining+' left in '+name(from)+'.':''
    if(isTank(to))message(name(to)+' · '+total+' '+e.name,overflow||'Tap the tank, then tap an object to pour.')
    else if(discovery)message((fresh?'Discovered ':'')+discovery.name+' · '+total,overflow||discovery.description)
    else message(qty+' '+e.name+' into '+name(to),overflow||
      (id===2&&!isTank(from)&&kind(from)===1?'The stone floats as it loses weight.':'Tap the object to inspect it.'))
  }

  const ray=new T.Raycaster()
  const ndc=new T.Vector2()
  function hit(x,y,exclude=-1){
    ndc.set(2*x/width-1,1-2*y/height)
    ray.setFromCamera(ndc,world.camera)
    let closest=-1,best=Infinity
    for(const [i,p] of points.entries()){
      if(i===exclude||!p)continue
      if(isTank(i)){
        const dx=Math.abs(x-p.x)/Math.max(23,p.r*1.25)
        const dy=(y-p.y)/Math.max(22,p.ry)
        if(dx<=1&&dy>=-1.1&&dy<=1.24&&dx+Math.abs(dy)*.35<best){
          best=dx+Math.abs(dy)*.35;closest=i
        }
        continue
      }
      const d=Math.hypot(x-p.x,(y-p.y)/(kind(i)===0?1.28:1))/Math.max(27,p.r)
      if(d>1.34)continue
      const meshHit=ray.intersectObject(world.objects[i].root,true).some(h=>h.object.isMesh)
      const score=d-(meshHit?.5:0)
      if(score<best&&(meshHit||d<1.08)){closest=i;best=score}
    }
    return closest
  }
  function tap(i){
    if(draw){if(i===draw.from)cancel();else deliver(i)}
    else if(isTank(i))begin(i,tank(i)?.id,points[i])
    else inspect(i)
  }
  function onHandle(x,y){
    const rect=$('handle').getBoundingClientRect()
    return rect.height>0&&y>=rect.top&&x>=rect.left&&x<=rect.right
  }
  function sample(e){
    if(gesture?.pointer!==e.pointerId)return
    const x=e.clientX,y=e.clientY
    const dx=x-gesture.start.x,dy=y-gesture.start.y
    if(Math.hypot(dx,dy)>6)gesture.moved=true
    const i=gesture.item
    if(gesture.type==='tap'&&gesture.moved){
      if(draw||isTank(i)||(i===current()&&choices().some(id=>units(state(),i,id)))){
        gesture.type='pull'
        const from=draw?.from??i
        const id=draw?.id??(isTank(i)?tank(i)?.id:choices().find(n=>units(state(),i,n)>0)??choices()[0])
        if(!begin(from,id,gesture.start))return
      }else gesture.type='look'
    }
    const canStow=gesture.moved&&i>=0&&!isTank(i)&&!gesture.wasDrawing
    gesture.stowing=canStow&&onHandle(x,y)
    $('handle').classList.toggle('over',gesture.stowing)
    if(gesture.stowing){message('Put away '+name(i),'Release over Inventory.');return}
    if(gesture.type==='look'&&(i<0||i!==current())){
      const limit=width<height?.07:.12
      world.aim.x=Math.max(-limit,Math.min(limit,gesture.pan.x+dx/width*.68))
      world.aim.y=Math.max(-.047,Math.min(.05,gesture.pan.y+dy/height*.35))
    }
    if(gesture.type!=='pull'||!draw)return
    const old=amount()
    draw.point={x,y}
    if(!isTank(draw.from))trace(draw,x-width/2,y-height*.5,world.unit*1.57)
    const target=hit(x,y,draw.from)
    if(target!==draw.target||amount()!==old){
      draw.target=target
      if(amount()>=units(state(),draw.from,draw.id)&&old<amount())fx.burst(points[draw.from],essences[draw.id].color)
      audio.charge(amount()===100?1:draw.charge);feedback()
    }
  }
  game.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||gesture||e.target.closest('header,#explore,#handle,#shopBell,#flip,#measures'))return
    e.preventDefault()
    const start={x:e.clientX,y:e.clientY}
    const orb=e.target.closest('.draw'),tankBtn=e.target.closest('.reservoir')
    const item=orb?-1:tankBtn?+tankBtn.dataset.item:hit(start.x,start.y)
    const type=orb?'pull':item>=0?'tap':draw?'pull':'look'
    gesture={pointer:e.pointerId,type,start,item,pan:{...world.aim},moved:false,wasDrawing:!!draw}
    game.setPointerCapture(e.pointerId)
    if(type==='pull'){
      if(begin(orb?current():draw.from,orb?+orb.dataset.id:draw.id,start))sample(e)
    }
  })
  game.addEventListener('pointermove',sample)
  game.addEventListener('pointerup',e=>{
    if(e.pointerId!==gesture?.pointer)return
    sample(e)
    if(!gesture)return
    const {type,item,stowing}=gesture
    gesture=null
    if(stowing){
      $('handle').classList.remove('over')
      halt();drawer.putAway(item);return
    }
    if(type==='tap')tap(item)
    else if(type==='pull'&&draw){
      fx.drag=null
      if(draw.target>=0)deliver(draw.target)
      else feedback()
    }else if(!draw)describe()
  })
  for(const event of ['pointercancel','lostpointercapture']){
    game.addEventListener(event,e=>{if(gesture?.pointer===e.pointerId){$('handle').classList.remove('over');cancel()}})
  }
  const interrupt=()=>{ $('handle').classList.remove('over');cancel() }
  window.addEventListener('blur',interrupt)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()})
  game.addEventListener('contextmenu',e=>e.preventDefault())
  game.addEventListener('click',e=>{
    if(e.detail!==0||gesture)return
    const btn=e.target.closest('button')
    if(btn?.classList.contains('draw'))begin(current(),+btn.dataset.id,points[current()])
    if(btn?.dataset.item!==undefined)tap(+btn.dataset.item)
  })
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]'))return
    if(e.key==='Escape')cancel()
    if(draw&&!isTank(draw.from)&&e.key==='ArrowRight'){
      e.preventDefault()
      draw.charge=Math.min(1,draw.charge+.2)
      audio.charge(draw.charge);feedback()
    }
  })
document.addEventListener('pointerdown',()=>audio.unlock(),true)
document.addEventListener('pointerup',()=>audio.unlock(),true)
document.addEventListener('click',()=>audio.unlock(),true)

function soundState(){
  audio.setEnabled(!muted)
  $('sound').classList.toggle('off',muted)
  $('sound').setAttribute('aria-label',muted?'Enable sound':'Mute sound')
}
if(muted) soundState()
$('sound').onclick=()=>{
  muted=!muted
  soundState()
  if(!muted)audio.pick(2)
  save()
}
$('reset').onclick=()=>{
  if(gesture)return
  audio.flip();$('restart').showModal()
}
$('confirm').onclick=()=>{
  const refill=restock(state())
  halt();world.reset();world.load(refill);fx.effect=null;finished=-1;added=false;save()
  $('restart').close();refresh();audio.flip()
}
document.querySelectorAll('#book,#restart').forEach(dialog=>{
  dialog.querySelector('.close').onclick=()=>dialog.close()
  dialog.onclick=e=>{ if(e.target===dialog)dialog.close() }
  dialog.onclose=()=>audio.flip()
})
function journal(notes){
  audio.flip()
  $('notes').classList.toggle('current',notes)
  $('guide').classList.toggle('current',!notes)
  $('notes').setAttribute('aria-pressed',notes)
  $('guide').setAttribute('aria-pressed',!notes)
  const count=Object.keys(found).length
  const entries=[...recipes].sort((a,b)=>Number(!!found[b.name])-Number(!!found[a.name]))
  const pages=$('pages')
  if(notes){
    $('journal').classList.remove('fresh')
    pages.innerHTML='<p>'+count+' of '+recipes.length+' reactions discovered</p>'+entries.map(r=>found[r.name]?
    '<section><b>'+r.name+'</b>'+essences[r.a].name+' + '+essences[r.b].name+'<br><small>Best strength '+found[r.name]+'%</small></section>':
    '<section><b>Undiscovered</b>'+r.hint+'</section>').join('')
  }else{
    pages.innerHTML=`
    <section><b>Run the charm shop</b>Walk up to the front counter or tap Shop to meet four customers each day. Use the arrows to switch orders. Match all the requested properties on one object on the bench. A plus means at least that much. A tick means you’ve met that part.</section>
    <section><b>Make a sale</b>When the shop bell glows, tap Shop and seal the charm. You sell a wax imprint and keep the original. Earn tips for special requests. Spend your coins in Upgrades on a valve for measured pours or a fourth tank.</section>
    <section><b>Draw an essence</b>Tap an object to centre it. Drag one of its essences to any empty tank or another object. You can also tap the essence, then the target. Tap the source to cancel.</section>
    <section><b>Control how much you take</b>Each copy starts with 100 units of both properties. A straight pull takes up to 35. Circle the dial to take more, up to the amount left. Lift to pause. With a keyboard, use the right arrow to increase a draw.</section>
    <section><b>Save it for later</b>Each glass tank holds 100 units of one essence. Drag from a filled tank onto an object to pour, or tap both in turn. Anything that won’t fit stays in the tank.</section>
    <section><b>Change an object</b>Taking Weight makes a stone float. Pour it back to bring the stone down. Objects keep their shape even when both properties run out.</section>
    <section><b>Discover reactions</b>Try Light on Ice. Each object has space for two extra properties. Tap Infusions to draw them back out. A depleted property can’t react until you restore it.</section>
    <section><b>Open the drawer</b>Tap Inventory or swipe up on the handle. Drag a stored copy up onto the bench when the drawer fits on screen, or select a copy and use the button to put it away or place it. If the bench is full, swap with the centre object. The two bars show native quantities and dots mark infusions.</section>
    <section><b>Explore the shop</b>Tap the doorway on the bench. Drag the left stick to walk and swipe to look. Walk to a station and tap its action or use the map. The garden door is beside the counter. The stairs on the right lead down to the cellar.</section>
    <section><b>Grow and distill</b>Plant and water mint and lavender. After twelve seconds, harvest both. The copper still uses a sprig of each to draw 35 Fragrance from your flowers into a tank. The ice chest draws 35 Cold from ice. Stowed copies are drawn from first.</section>
    <section><b>Keep experimenting</b>Your objects and tanks are saved on this device. The reset button restocks the workshop and preserves discoveries.</section>`
  }
  pages.scrollTop=0
}
$('journal').onclick=()=>{
  if(gesture)return
  journal($('journal').classList.contains('fresh'))
  $('book').showModal()
}
$('notes').onclick=()=>journal(true)
$('guide').onclick=()=>journal(false)

  refresh()
  if(!state().shop.seen&&current()>=0)message('Mara is waiting at the counter.','Tap Shop to see her request.')
  resize()
  new ResizeObserver(resize).observe(game)
  if(renderer.isWebGLRenderer){
    try{
      shopWalk=explore(renderer,{
        state,save,changed(){refresh();save()},
        mute:()=>$('sound').click(),
        leave(){if(gesture)return false;cancel();audio.flip();return true},
        bench(){refresh();resize();audio.flip()},
        counter:()=>$('shopBell').click()
      },reduced)
    }catch(error){
      console.warn('Unable to open shop floor',error)
      game.removeAttribute('inert')
      game.classList.remove('roaming')
      $('walk').hidden=$('explore').hidden=true
      resize()
    }
  }
  requestAnimationFrame(loop)
}
