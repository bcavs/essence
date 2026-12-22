import {essences} from './alchemy.js'
import {native,units} from './stock.js'

const growTime=12000
const dose=35
const herb=id=>id==='mint'||id==='lavender'
const count=value=>Number.isSafeInteger(value)&&value>=0?value:0

// Each bed is empty, planted but dry, or stores the time it was watered.
// A value of 0 is a valid timestamp. Loading never advances an action.
function bed(value){
  if(value==='dry')return value
  return Number.isSafeInteger(value)&&value>=0&&value<=8.64e15?value:null
}
export function normalizeGarden(data){
  return {
    mint:count(data?.mint),lavender:count(data?.lavender),
    beds:{mint:bed(data?.beds?.mint),lavender:bed(data?.beds?.lavender)}
  }
}

export function crop(s,id,now=Date.now()){
  if(!herb(id))return {label:'',growth:0}
  const start=bed(s.garden?.beds?.[id])
  if(start===null)return {label:'Plant '+id,growth:0}
  if(start==='dry'||start>now)return {label:'Water '+id,growth:.05}
  const elapsed=now-start
  if(elapsed>=growTime)return {label:'Harvest '+id,growth:1}
  const seconds=Math.ceil((growTime-elapsed)/1000)
  return {label:(id==='mint'?'Mint':'Lavender')+' · '+seconds+'s',growth:.05+.95*elapsed/growTime}
}

function collect(s,garden,still){
  if(still&&(!garden.mint||!garden.lavender))return 'Harvest one mint and one lavender first.'
  const id=still?5:8 // Fragrance from flowers, Cold from ice
  const label=essences[id].name
  const tank=s.tanks.findIndex(t=>t===null||(t.id===id&&t.power+dose<=100))
  if(tank<0)return 'Make room for 35 '+label+' in a tank.'

  // Unlike a bench transfer, the cellar can draw from stowed copies too.
  // Keep the active order intact where possible and reserve a complete
  // dose before touching any object, tank or herb count.
  const sources=s.objects.map((_,i)=>i).filter(i=>native(i).includes(id))
  sources.sort((a,b)=>Number(s.slots[a]>=0)-Number(s.slots[b]>=0))
  if(sources.reduce((total,i)=>total+units(s,i,id),0)<dose)
    return 'Restock the bench for more '+label+'.'
  let left=dose
  for(const i of sources){
    const draw=Math.min(left,units(s,i,id))
    s.objects[i].reserve[id%2]-=draw
    left-=draw
    if(!left)break
  }
  s.tanks[tank]={id,power:(s.tanks[tank]?.power??0)+dose}
  if(still){
    garden.mint--
    garden.lavender--
    s.garden=garden
  }
  return 'Added 35 '+label+' to tank '+(tank+1)+'.'
}

export function tend(s,id,now=Date.now()){
  const garden=normalizeGarden(s.garden)
  if(id==='still'||id==='ice')return collect(s,garden,id==='still')
  if(!herb(id))return 'Choose a garden bed.'
  const start=garden.beds[id]
  let message
  if(start===null){
    garden.beds[id]='dry'
    message='Planted '+id+'. Water it to start growth.'
  }else if(start==='dry'||start>now){
    garden.beds[id]=now
    message='Watered '+id+'. Ready in 12 seconds.'
  }else if(now-start<growTime)return crop(s,id,now).label
  else{
    if(garden[id]===Number.MAX_SAFE_INTEGER)return 'Use some '+id+' before harvesting.'
    garden[id]++
    garden.beds[id]=null
    message='Harvested '+id+'.'
  }
  s.garden=garden
  return message
}
