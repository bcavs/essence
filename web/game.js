import {items,essences,recipes,infuse,reaction,trace,strength} from './alchemy.js'
import {Motes} from './motes.js'
import {audio} from './sound.js'

const $ = id=>document.getElementById(id)
const game=$('game'), wheel=$('wheel'), shelf=$('shelf'), nameplate=$('name')
const fx=new Motes($('fx'))
let current=0, layers=items.map(()=>[]), draw=null, pointer=null, rects=[], dial
let selected=0, muted=false, found={}
const storage='essence-journal-v1'
try{
  const saved=JSON.parse(localStorage.getItem(storage)||'{}')
  muted=!!saved.muted
  found=saved.found||{}
}catch{}
function save(){
  try{localStorage.setItem(storage,JSON.stringify({muted,found}))}catch{}
}

for (const [i,label] of items.entries()) {
  const el=document.createElement('button')
  el.className='slot'
  el.innerHTML='<img draggable="false" alt="" src="art/'+label.toLowerCase()+'.webp"><span>'+label+'</span><i></i>'
  el.onclick=()=>{
    if(pointer!==null) return
    if(draw && i!==current) return transfer(i)
    if(draw) cancel()
    else { audio.pick(i); display(i) }
  }
  shelf.appendChild(el)
}
const slots=Array.from(shelf.children)
function measure(){
  const b=wheel.getBoundingClientRect()
  dial={x:b.x+b.width/2,y:b.y+b.height/2,r:b.width/2}
  fx.resize(game.clientWidth,game.clientHeight,dial)
  rects=slots.map(el=>el.getBoundingClientRect())
}
function message(line,tip){
  if($('line').textContent!==line) $('line').textContent=line
  if($('tip').textContent!==tip) $('tip').textContent=tip
}

function styleObject(el,layer,magic){
  el.style.filter=''
  if(!layer)return
  const pct=layer.power/100
  const glow=magic?.color||essences[layer.id].color
  const effects=[
    'brightness('+(1+.31*pct)+')',
    'sepia('+pct+') saturate(2)',
    'brightness('+(1-.32*pct)+')',
    'contrast('+(1+pct*.52)+')',
    'sepia(.6) saturate(2.6) hue-rotate(-58deg)',
    'hue-rotate(-35deg)',
    'brightness(1.12)',
    'blur('+(pct*.85)+'px)',
    'sepia(.5) hue-rotate(152deg) saturate(1.5)',
    'brightness(1.22) contrast(.9)'
  ]
  const special={
    Moonlight:'grayscale(.8) brightness(1.43) sepia(.35) hue-rotate(168deg) saturate(1.8)',
    Steam:'saturate(.42) brightness(1.2)',
    Magma:'sepia(.9) saturate(5) hue-rotate(-21deg)',
    Frostbloom:'sepia(.5) hue-rotate(166deg) brightness(1.2)',
    Diamond:'saturate(.27) contrast(1.2) brightness(1.5)'
  }
  el.style.filter=(special[magic?.name]||effects[layer.id])+' drop-shadow(0 0 '+(2+pct*11)+'px '+glow+')'
}

function renderShelf(){
  slots.forEach((el,i)=>{
    el.classList.toggle('active',i===current)
    el.classList.remove('over')
    el.setAttribute('aria-pressed',String(i===current))
    el.querySelector('i').innerHTML=layers[i].map(l=>'<b style="color:'+essences[l.id].color+'"></b>').join('')
    el.setAttribute('aria-label',[items[i],...layers[i].map(l=>essences[l.id].name+' '+l.power+'%')].join(', '))
    styleObject(el.querySelector('img'),layers[i].at(-1),reaction(i,layers[i]))
  })
}

function display(i,newNote=false){
  current=i
  selected=i*2
  const item=items[i], media=item.toLowerCase()
  const last=layers[i].at(-1), result=reaction(i,layers[i])
  const a=essences[selected], b=essences[selected+1]
  wheel.classList.remove('drawing')
  nameplate.textContent=item
  nameplate.style.color=''
  $('object').src='art/'+media+'.webp'
  $('hero').setAttribute('aria-label','Draw '+a.name+' from '+item)
  $('model').className=media
  const t=result?.color || essences[last?.id]?.color || a.color
  $('halo').style.setProperty('--tint',t)
  $('halo').style.opacity=last?.power ? .24+last.power*.004 : .21
  styleObject($('object'),last,result)
  fx.base=t; fx.candle=i===0
  fx.effect=last?{...last,color:t,name:result?.name}:null
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    $('hero').animate([{opacity:.35,transform:'scale(.87)'},{opacity:1,transform:'scale(1.03)'},{transform:'scale(1)'}],{duration:360,easing:'ease-out'})
  }
  $('orbs').replaceChildren()
  for(const e of [a,b]){
    const btn=document.createElement('button')
    btn.className='orb'
    btn.dataset.id=e.id
    btn.style.setProperty('--accent',e.color)
    btn.style.setProperty('--deep',e.shade)
    btn.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true">'+e.icon+'</svg><span>'+e.name+'</span>'
    btn.setAttribute('aria-label','Draw '+e.name)
    $('orbs').appendChild(btn)
  }
  renderShelf()
  if(last){
    const strengthLabel=last.power+'% '+essences[last.id].name
    const received=layers[i].map(o=>essences[o.id].name+' '+o.power+'%').join('  ·  ')
    if(result) message((newNote?'Discovered ':'')+result.name+'  ·  '+strengthLabel, result.description)
    else message(item+' infused with '+strengthLabel,layers[i].length>1?received:'Try adding another essence.')
  }else message('Drag '+a.name+' or '+b.name+' to another object.','Circle the '+media+' first for a stronger essence.')
}

function highlight(index){
  slots.forEach((el,i)=>el.classList.toggle('over',index===i))
}
function showPower(target=-1){
  const power=strength(draw.charge), essence=essences[draw.id]
  $('arc').setAttribute('stroke-dasharray',power+' 100')
  wheel.style.setProperty('--strength',power/100)
  nameplate.textContent=power+'%'
  nameplate.style.color=essence.color
  const label=power===100?'Pure':power>=70?'Potent':power>35?'Refining':'Diluted'
  const hint=target!==-1 ? 'Release to infuse the '+items[target].toLowerCase()+'.'
    :pointer===null ? (power===100?'Tap another object to infuse it.':'Circle the dial or tap an object to infuse it.')
    :power===100?'Drag onto another object to infuse it.':'Circle to refine, then drag to another object.'
  message(label+' '+essence.name+'  ·  '+power+'%',hint)
}
function begin(id,point){
  const keep=draw?.id===id
  selected=id
  const initial=keep ? draw.charge : 0
  draw={point,id,charge:initial,initial,angle:null,travel:0,target:-1}
  const e=essences[id]
  fx.grab(point)
  fx.drag=draw
  audio.grab(id)
  wheel.classList.add('drawing')
  for(const btn of $('orbs').children) btn.classList.toggle('active',+btn.dataset.id===id)
  game.style.setProperty('--magic',e.color)
  wheel.style.setProperty('--magic',e.color)
  $('hero').style.opacity='.8'
  showPower()
}
function finish(){
  fx.drag=draw=null
  pointer=null
  $('hero').style.opacity=''
  highlight(-1)
}
function cancel(){
  if(!draw)return
  finish()
  audio.cancel()
  display(current)
}
function transfer(i){
  const {id,charge}=draw
  const power=strength(charge)
  const {layers:next,discovery}=infuse(i,layers[i],id,power)
  layers[i]=next
  const fresh=discovery && !found[discovery.name]
  if(discovery){
    if(fresh)$('journal').classList.add('fresh')
    found[discovery.name]=Math.max(found[discovery.name]||0,power)
    save()
  }
  finish()
  const color=discovery?.color||essences[id].color
  const b=rects[i]
  fx.burst({x:b.x+b.width/2,y:b.y+b.height*.42},color,20)
  fx.burst(dial,color,Math.round(25+charge*32))
  audio.release(power,!!fresh)
  display(i,fresh)
}
function targetAt(x,y){
  // Include shelf edging and slightly above the art, where a thumb hides the target.
  if (y<rects[0].top-19 || y>rects[0].bottom+32) return -1
  const index=rects.findIndex((b,i)=>x>=b.left-(i===0?22:0) && x<=b.right+(i===4?22:0))
  return index===current?-1:index
}
function move(e){
  if(e.pointerId!==pointer || !draw)return
  const x=e.clientX, y=e.clientY
  draw.point={x,y}
  const old=strength(draw.charge)
  trace(draw,x-dial.x,y-dial.y,dial.r)
  const target=targetAt(x,y)
  if(target!==draw.target||strength(draw.charge)!==old){
    if(strength(draw.charge)===100 && old<100){
      draw.charge=1
      fx.burst(dial,essences[draw.id].color,32)
    }
    draw.target=target
    highlight(target)
    showPower(target)
    audio.charge(draw.charge)
  }
}

wheel.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||pointer!==null)return
  e.preventDefault()
  const id=e.target.closest('.orb')?.dataset.id
  pointer=e.pointerId
  wheel.setPointerCapture(pointer)
  begin(id===undefined ? selected : +id,{x:e.clientX,y:e.clientY})
  move(e)
})
wheel.addEventListener('pointermove',move)
wheel.addEventListener('pointerup',e=>{
  if(pointer!==e.pointerId || !draw)return
  move(e)
  pointer=null
  if(draw.target!==-1) transfer(draw.target)
  else {
    fx.drag=null
    showPower()
  }
})
function interrupted(e){if(pointer===e.pointerId) cancel()}
wheel.addEventListener('pointercancel',interrupted)
wheel.addEventListener('lostpointercapture',interrupted)
wheel.addEventListener('click',e=>{
  if(e.detail!==0||pointer!==null||!e.target.closest('button'))return
  audio.unlock()
  begin(+(e.target.closest('.orb')?.dataset.id??selected),dial)
  fx.drag=null
})
window.addEventListener('blur',()=>{if(pointer!==null) cancel()})
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')) return
  if(e.key==='Escape') cancel()
  if(draw && e.key==='ArrowRight'){
    e.preventDefault()
    draw.charge=Math.min(1,draw.charge+.2)
    audio.charge(draw.charge);showPower()
  }
})
game.addEventListener('contextmenu',e=>e.preventDefault())
document.addEventListener('pointerdown',()=>audio.unlock(),true)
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
  if(pointer!==null)return
  audio.flip();$('restart').showModal()
}
$('confirm').onclick=()=>{
  finish();layers=items.map(()=>[])
  $('restart').close();display(0);audio.flip()
}
document.querySelectorAll('dialog').forEach(dialog=>{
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
    <section><b>Choose a source</b>Tap any of the five objects on the shelf. Its two natural essences appear on the dial.</section>
    <section><b>Make a quick pull</b>Drag either glowing symbol straight onto a different object for 35% strength. You can also tap the symbol, then the object.</section>
    <section><b>Refine by hand</b>Start on a symbol and trace the ring in either direction. About one and a half turns gives pure essence. Lift to pause, then tap a target or keep circling.</section>
    <section><b>Look for reactions</b>Try Light on Ice. Each object holds two infusions alongside its natural properties. A new dose of the same essence replaces the old one. A third distinct essence replaces the oldest.</section>
    <section><b>Experiment freely</b>Sources never run dry. Tap the selected object to cancel a draw. Reset clears the bench and keeps these notes. With a keyboard, select a symbol, press the right arrow to refine, then choose a target.</section>`
  }
  pages.scrollTop=0
}
$('journal').onclick=()=>{
  if(pointer!==null)return
  journal($('journal').classList.contains('fresh'))
  $('book').showModal()
}
$('notes').onclick=()=>journal(true)
$('guide').onclick=()=>journal(false)
display(0)
measure()
new ResizeObserver(measure).observe(game)
