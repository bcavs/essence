import {artwork,signal} from './platform.js'
import {items,essences} from './alchemy.js'
import {placed,stow,place,name,numeral,native,kind,activeRecipe} from './stock.js'
import {audio} from './sound.js'

const $=id=>document.getElementById(id)
export function inventory(world,onChange,beforeOpen){
  const dialog=$('inventory'),handle=$('handle')
  let selected=-1
  const state=()=>world.state
  const stored=()=>state().slots.flatMap((slot,i)=>slot<0?[i]:[])
  function count(){
    const total=stored().length
    $('storedCount').textContent=total
    handle.setAttribute('aria-label','Inventory, '+total+' objects in drawer')
  }
  function detail(){
    const i=selected,record=state().objects[i]
    const onBench=state().slots[i]>=0
    const nativeText=native(i).map((id,n)=>essences[id].name+' '+record.reserve[n]).join(' · ')
    const added=record.layers.map(l=>essences[l.id].name+' '+l.power).join(' · ')
    const magic=activeRecipe(state(),i)
    $('itemInfo').innerHTML='<b>'+name(i)+(magic?' · '+magic.name:'')+'</b><span>'+nativeText+'</span>'+
      (added?'<small>'+added+'</small>':'')
    document.querySelectorAll('.copy[data-uid]').forEach(btn=>btn.setAttribute('aria-pressed',String(+btn.dataset.uid===selected)))
    const swap=!onBench && placed(state()).length===5
    $('moveCopy').textContent=onBench?'Put away':swap?'Swap in':'Place on bench'
    $('drawerHint').textContent=onBench?'Select a copy in the drawer to bring it out.':
      swap?'Swapping puts '+name(world.current)+' back in the drawer.':'This copy will move to the centre of the bench.'
  }
  function tile(i){
    const btn=document.createElement('button')
    btn.className='copy'
    if(i<0){
      btn.classList.add('vacant')
      btn.disabled=true
      btn.setAttribute('aria-label','Free space')
      return btn
    }
    const record=state().objects[i]
    btn.dataset.uid=i
    btn.setAttribute('aria-label',name(i))
    btn.title=name(i)
    btn.innerHTML='<img draggable="false" alt="" src="'+artwork(items[kind(i)].toLowerCase())+'">'+
      '<span class="number">'+numeral(i)+'</span>'+
      '<span class="bars">'+native(i).map((id,j)=>'<i style="--level:'+record.reserve[j]+'%;color:'+essences[id].color+'"></i>').join('')+'</span>'+
      '<span class="drops">'+record.layers.map(l=>'<i style="color:'+essences[l.id].color+'"></i>').join('')+'</span>'
    if(!record.reserve.some(Boolean))btn.querySelector('img').style.filter='grayscale(.9) brightness(.87)'
    btn.onclick=()=>{selected=i;audio.pick(kind(i));detail()}
    if(state().slots[i]<0)enableDrag(btn,i)
    return btn
  }
  // Drag a stored copy up and out of an open drawer. On shorter screens,
  // preserve vertical scrolling and use the same action via the footer.
  const ghost=document.createElement('div')
  ghost.id='carry'
  ghost.hidden=true
  dialog.appendChild(ghost)
  function enableDrag(btn,i){
    let start=null,dragging=false
    btn.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||!dialog.classList.contains('fits'))return
      start=e.clientY
      btn.setPointerCapture(e.pointerId)
    })
    btn.addEventListener('pointermove',e=>{
      if(start===null)return
      if(!dragging&&e.clientY<start-15){
        dragging=true
        dialog.classList.add('lifting')
        ghost.innerHTML='<img alt="" src="'+artwork(items[kind(i)].toLowerCase())+'"><b>'+name(i)+'</b>'
        ghost.hidden=false
      }
      if(dragging)ghost.style.transform='translate('+e.clientX+'px,'+e.clientY+'px) translate(-50%,-85%)'
    })
    function release(e){
      if(start===null)return
      const drop=dragging&&e.type==='pointerup'&&e.clientY<start-28
      start=null;dragging=false
      ghost.hidden=true
      dialog.classList.remove('lifting')
      if(drop){
        selected=i
        moveCopy()
      }
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(type,release)
  }
  function fit(){
    const list=$('stockList')
    dialog.classList.toggle('fits',list.scrollHeight<=list.clientHeight+1)
  }
  function paint(){
    const bench=placed(state())
    const copies=stored()
    $('stockCount').textContent=copies.length
    $('benchCount').textContent=bench.length+' / 5'
    $('onTable').replaceChildren(...[1,0,2,3,4].map(slot=>tile(state().slots.indexOf(slot))))
    $('inStock').replaceChildren(...copies.map(tile))
    detail()
    count()
  }
  function open(){
    if(dialog.open||!beforeOpen())return
    selected=world.current>=0?world.current:stored()[0]
    paint()
    signal('drawer')
    audio.drawer(true)
    dialog.showModal()
    $('stockList').scrollTop=0
    fit()
  }
  function putAway(i){
    stow(state(),i)
    world.load(state())
    audio.place()
    onChange(name(i)+' put away.','Open Inventory to bring it back.')
    count()
  }
  function moveCopy(){
    if(state().slots[selected]>=0){
      putAway(selected)
      paint()
      fit()
      return
    }
    const old=place(state(),selected)
    world.load(state())
    count()
    onChange(name(selected)+' on the dial.',old<0?'Drag an essence to a tank or object.':name(old)+' is back in the drawer.')
    dialog.close()
    audio.place()
  }
  $('moveCopy').onclick=moveCopy
  dialog.querySelector('.close').onclick=()=>dialog.close()
  dialog.onclose=()=>{
    dialog.classList.remove('lifting')
    ghost.hidden=true
    audio.drawer(false)
  }
  window.addEventListener('resize',()=>{if(dialog.open)fit()})
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}

  // A short swipe on the brass handle works even if the thumb leaves the strip.
  function swipe(el,direction,action){
    let y=null
    el.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.target.closest('.close'))return
      y=e.clientY;el.setPointerCapture(e.pointerId)
    })
    el.addEventListener('pointerup',e=>{
      if(y!==null&&direction*(e.clientY-y)>24)action()
      y=null
    })
    el.addEventListener('pointercancel',()=>{y=null})
  }
  handle.onclick=open
  swipe(handle,-1,open)
  swipe($('drawerTop'),1,()=>dialog.close())
  count()
  return {count,open,putAway}
}
