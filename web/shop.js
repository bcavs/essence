import {essences,items} from './alchemy.js'
import {name} from './stock.js'
import {artwork,signal} from './platform.js'
import {audio} from './sound.js'
import {patrons,assess,buy,order,prices,serve,visit} from './orders.js'

const $=id=>document.getElementById(id)
const coin=n=>'<b class="money">'+n+'</b>'
const bounds=([,min,max])=>max===100?(min===100?'100':min+'+') : min?min+'–'+max:max===0?'0':'≤'+max
const emblem=id=>'<svg class="element" aria-hidden="true" viewBox="0 0 32 32">'+essences[id].icon+'</svg>'
const badge=(i)=>'<div class="cameo" aria-hidden="true"><img alt="" src="'+artwork(patrons[i][0].toLowerCase())+'"></div>'
function costIcon(type){
  return '<svg aria-hidden="true" class="fitting" viewBox="0 0 60 60">'+
    (type==='valve'?
      '<path d="M6 24h9l6-6h13l6 6h7q8 0 8 10v4H42v-4H32l-5 4-6-4H6zM6 20v19m20-21V9m-9 0h20M47 43q-10 12 0 12t0-12Z"/><circle cx="27" cy="27" r="5"/>':
      '<path d="M15 15h30v32H15zM11 10h38v5H11zM11 47h38v6H11zM21 10V6h18v4M17 33q8-6 14-1t12-1M39 21h5m-5 5h5M22 19v8M22 37v6"/><circle cx="30" cy="12" r="4" fill="#47cdb6"/>')+'</svg>'
}
function requirement(need,i,m){
  const [id]=need,ess=essences[id],level=m.levels[i]??0
  return '<div class="requirement '+(m.passed[i]?'met':'')+'" style="--tone:'+ess.color+';--fill:'+level+'%">'+
    '<span>'+emblem(id)+'</span><div><b>'+ess.name+'</b> <small>'+bounds(need)+'</small><i></i></div>'+
    '<strong>'+(m.item<0?'–':level)+'</strong><em aria-label="'+(m.passed[i]?'Met':'Needed')+'">'+(m.passed[i]?'✓':'○')+'</em></div>'
}

export function shopCounter(state,prepare,onChange){
  const bell=$('shopBell'),dialog=$('shop'),paper=$('shopPaper')
  let receipt=null,page='visits',highlight=null
  function update(){
    const s=state(),shop=s.shop,ord=order(s),match=assess(s)
    $('purse').textContent=shop.coins
    let summary=patrons[ord.visitor][0]+' is here'
    if(match.ready)summary='Seal charm'
    else if(shop.seen){
      const index=Math.max(0,match.passed.findIndex(ok=>!ok))
      const need=ord.needs[index]
      summary=items[ord.kind]+' · '+essences[need[0]].name+' '+bounds(need)
    }
    $('errand').textContent=summary
    bell.classList.toggle('waiting',!shop.seen)
    bell.classList.toggle('ready',match.ready)
    bell.setAttribute('aria-label','Shop, '+summary+', '+shop.coins+' coins')
  }
  function note(ord,m){
    const [who,job]=patrons[ord.visitor], [bonus,value,low]=ord.bonus
    const next=state().shop.served.length<3
    return '<div class="letter">'+
      '<div class="caller">'+
      '<button class="turn" data-go="back" aria-label="Previous customer" '+(next?'':'disabled')+'>‹</button>'+
      badge(ord.visitor)+'<button class="turn" data-go="forward" aria-label="Next customer" '+(next?'':'disabled')+'>›</button></div>'+
      '<div class="intro">'+who+' · '+job+'</div><h2>'+ord.title+'</h2>'+
      '<p class="appeal">“'+ord.story+'”</p>'+
      '<div class="sample"><img alt="" src="'+artwork(items[ord.kind].toLowerCase())+'"><div><strong>'+
      (m.item<0?items[ord.kind]+' needed':name(m.item))+'</strong><small>'+
      (m.item<0?'Place one from Inventory.':m.ready?'Ready to imprint':'On your bench')+'</small></div>'+
      '<div class="earn">'+coin(ord.reward)+'</div></div>'+
      '<div class="demands">'+ord.needs.map((need,i)=>requirement(need,i,m)).join('')+'</div>'+
      '<p class="bonus '+(m.tip?'won':'')+'">'+(m.tip?'✓ ':'')+'Tip '+coin('+3')+' for '+essences[bonus].name+' '+(low?'at ':'')+value+(low||value===100?'':'+')+'</p>'+
      (m.ready?'<p class="shopExplain">Press the magic into wax. You keep '+name(m.item)+' and its essences.</p>':
       '<details class="hint"><summary>Show a hint</summary><p>'+(m.item<0?'Bring a '+items[ord.kind].toLowerCase()+' out of Inventory first. ':'')+
       ord.hint+(ord.extra?' Check today’s higher amounts.':'')+'</p></details>')+
      '</div><div class="shopFoot">'+
      (m.ready?'<button class="shopAction finish" data-go="sell" data-key="'+ord.key+'">Seal &amp; sell · '+coin(ord.reward+m.tip)+'</button>':
       '<button class="shopAction" data-go="bench">Back to workbench</button>')+'</div>'
  }
  function completed(s){
    const {visitor,thanks,title,item,tip,earned,endOfDay,needs}=receipt
    const canSpend=(!s.shop.valve&&s.shop.coins>=prices.valve)||(s.tanks.length<4&&s.shop.coins>=prices.tank)
    return '<div class="letter receipt"><div class="sealed">'+
      '<div class="wax">'+emblem(needs[0][0])+'</div></div>'+
      '<div class="intro">Charm sold · '+name(item)+'</div><h2>'+title+'</h2>'+
      '<p class="appeal">“'+thanks+'”</p><div class="intro">'+patrons[visitor][0]+'</div>'+
      '<p class="profit">'+coin('+'+earned)+(tip?'<small>Includes a '+tip+' coin tip</small>':'')+'</p>'+
      (endOfDay?'<p class="closing">All four customers served. Day '+s.shop.day+' begins.</p>':'')+
      (canSpend?'<button class="buyPrompt" data-go="upgrade">You can afford an upgrade ›</button>':'')+
      '</div><div class="shopFoot"><button class="shopAction" data-go="next">'+(endOfDay?'Open for the day':'Next customer')+'</button></div>'
  }
  function fittings(s){
    const options=[
      ['valve','Brass valve','Pour 10, 35 or all units from a tank. Tap a filled tank to choose the dose.',s.shop.valve],
      ['tank','Fourth tank','Fit a fourth glass tank to hold another 100 units of one essence.',s.tanks.length===4]
    ]
    return '<div class="letter fittingList"><div class="intro">Workshop fittings</div><h2>Upgrades</h2>'+
      options.map(([id,title,copy,owned])=>{
        const missing=prices[id]-s.shop.coins
        return '<section class="upgrade">'+costIcon(id)+'<div><strong>'+title+'</strong><p>'+copy+'</p>'+
          (owned?'<b class="installed">✓ Installed</b>':'<button class="install" data-go="'+id+'" '+(missing>0?'disabled':'')+'>Install · '+coin(prices[id])+'</button>'+
            (missing>0?'<small>'+missing+' more needed</small>':''))+'</div></section>'
      }).join('')+
      '<p class="shopExplain" role="status">'+(highlight==='tank'?'The fourth tank is ready on your bench.':highlight==='valve'?'Valve fitted. Tap a filled tank to try it.':'Your upgrades stay when you restock.')+'</p></div>'+
      '<div class="shopFoot"><button class="shopAction" data-go="bench">Back to workbench</button></div>'
  }
  function paint(){
    const s=state(),shop=s.shop
    dialog.dataset.guest=receipt?.visitor??shop.visitor
    $('shopDay').textContent='Day '+shop.day+' · '+shop.served.length+'/4 served'
    $('balance').textContent=shop.coins
    for(const tab of ['visits','fittings'])$(tab).setAttribute('aria-pressed',String(page===tab))
    paper.innerHTML=page==='fittings'?fittings(s):receipt?completed(s):note(order(s),assess(s))
    if($('game').classList.contains('roaming')){
      const back=paper.querySelector('[data-go="bench"]')
      if(back)back.textContent='Back to shop floor'
    }
    paper.scrollTop=0
    const hint=paper.querySelector('details')
    if(hint)hint.ontoggle=()=>{
      hint.querySelector('summary').textContent=hint.open?'Hide hint':'Show a hint'
      if(hint.open)paper.scrollTop=paper.scrollHeight
    }
  }
  function change(event){
    update()
    onChange(event)
    paint()
  }
  bell.onclick=()=>{
    if(dialog.open||!prepare())return
    page='visits';receipt=highlight=null
    state().shop.seen=true
    change('view')
    audio.shop()
    dialog.showModal()
    paper.scrollTop=0
  }
  $('shutShop').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  $('visits').onclick=()=>{page='visits';highlight=null;receipt=null;audio.flip();paint()}
  $('fittings').onclick=()=>{page='fittings';audio.flip();paint()}
  paper.onclick=e=>{
    const button=e.target.closest('[data-go]')
    if(!button||!button.isConnected||button.disabled)return
    const action=button.dataset.go,s=state()
    if(action==='bench'){dialog.close();return}
    if(action==='back'||action==='forward'){
      visit(s,action==='back'?-1:1)
      audio.pick(1);change('view')
    }else if(action==='sell'){
      const sale=serve(s,button.dataset.key)
      if(!sale)return
      receipt=sale;audio.sale();signal('sale');change('sale')
    }else if(action==='next'){
      receipt=null;audio.shop();paint()
    }else if(action==='upgrade'){
      page='fittings';audio.flip();paint()
    }else if(buy(s,action)){
      highlight=action;audio.upgrade();signal('upgrade');change(action)
    }
  }
  return {update}
}
