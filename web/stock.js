import {items,essences,recipes} from './alchemy.js'

// The position of a copy in stock is its permanent identity. Slots are world
// positions, never identities. 1 is the pad, -1 means the copy is in the drawer.
export const COPIES=3, COUNT=items.length*COPIES, TANK=COUNT, PAD=1
export const isTank=i=>i>=TANK
export const kind=i=>i%items.length
export const numeral=i=>['I','II','III'][Math.floor(i/items.length)]
export const name=i=>isTank(i)?'Tank '+(i-TANK+1):items[kind(i)]+' '+numeral(i)
export const native=i=>[2*kind(i),2*kind(i)+1]
export const SAVE='essence-workshop-v3'

export function fresh(){
  return {
    version:3,
    slots:Array.from({length:COUNT},(_,i)=>i<5?i:-1),
    objects:Array.from({length:COUNT},()=>({reserve:[100,100],layers:[]})),
    tanks:[null,null,null]
  }
}

export const focus=s=>s.slots.indexOf(PAD)
export const placed=s=>s.slots.flatMap((n,i)=>n<0?[]:[i])
export function select(s,i){
  if(s.slots[i]<0)return
  const old=focus(s)
  if(old===i)return
  if(old>=0)s.slots[old]=s.slots[i]
  s.slots[i]=PAD
}
export function stow(s,i){
  s.slots[i]=-1
  const next=placed(s)[0]
  if(focus(s)<0&&next!==undefined)select(s,next)
}
export function place(s,i){
  if(s.slots[i]>=0){select(s,i);return -1}
  const old=focus(s)
  const free=[0,2,3,4].find(slot=>!s.slots.includes(slot))
  if(old>=0)s.slots[old]=free??-1
  s.slots[i]=PAD
  return free===undefined?old:-1
}

export function units(s,i,id){
  if(isTank(i)){
    const t=s.tanks[i-TANK]
    return t?.id===id?t.power:0
  }
  const o=s.objects[i]
  if(kind(i)===Math.floor(id/2))return o.reserve[id%2]
  return o.layers.find(l=>l.id===id)?.power||0
}

export function activeRecipe(s,i,latest){
  if(isTank(i))return null
  const extra=s.objects[i].layers
  if(!extra.length)return null
  const trigger=latest??extra.at(-1).id
  return recipes.find(r=>(r.a===trigger||r.b===trigger)&&units(s,i,r.a)>0&&units(s,i,r.b)>0)||null
}

// All transfers use a quote first. Reject mixed tanks or a third infusion
// before mutating either side. Any surplus stays at the source.
export function quote(s,from,to,id,want){
  if(![from,to].every(i=>Number.isInteger(i)&&i>=0&&i<TANK+s.tanks.length)||!Number.isInteger(id)||!essences[id])return {error:'Choose a valid target.'}
  if(from===to)return {error:'Choose a different destination.'}
  if(!isTank(from)&&!(s.slots[from]>=0)||!isTank(to)&&!(s.slots[to]>=0))return {error:'Place the object on the bench first.'}
  const available=units(s,from,id)
  if(!available)return {error:'That source is empty.'}
  if(isTank(to)){
    const t=s.tanks[to-TANK]
    if(t&&t.id!==id)return {error:'This tank holds '+essences[t.id].name+'. Choose another.'}
  }else if(kind(to)!==Math.floor(id/2)&&s.objects[to].layers.length>=2&&!units(s,to,id)){
    return {error:'Both infusions are full. Draw one out first.'}
  }
  const room=100-units(s,to,id)
  if(room<=0)return {error:name(to)+' is full of '+essences[id].name+'.'}
  const amount=Math.min(available,room,Math.floor(want))
  if(!(amount>0))return {error:'Choose an amount.'}
  return {amount}
}

function setUnits(s,i,id,n,withdraw=false){
  if(isTank(i)){
    s.tanks[i-TANK]=n?{id,power:n}:null
  }else if(kind(i)===Math.floor(id/2)){
    s.objects[i].reserve[id%2]=n
  }else{
    const o=s.objects[i]
    if(withdraw&&n){o.layers.find(l=>l.id===id).power=n;return}
    o.layers=o.layers.filter(l=>l.id!==id)
    if(n)o.layers.push({id,power:n})
  }
}
export function transfer(s,from,to,id,want){
  const q=quote(s,from,to,id,want)
  if(q.error)return q
  const remaining=units(s,from,id)-q.amount
  const total=units(s,to,id)+q.amount
  setUnits(s,from,id,remaining,true)
  setUnits(s,to,id,total)
  return {...q,remaining,total,discovery:activeRecipe(s,to,id)}
}

export function validate(s){
  if(!s||![s.slots,s.objects,s.tanks].every(Array.isArray)||s.version!==3||s.slots?.length!==COUNT||s.objects?.length!==COUNT||![3,4].includes(s.tanks.length))return false
  const seats=s.slots.filter(x=>x!==-1)
  if(!seats.every(n=>Number.isInteger(n)&&n>=0&&n<5)||new Set(seats).size!==seats.length||(seats.length&&!seats.includes(PAD)))return false
  const level=x=>Number.isInteger(x)&&x>=0&&x<=100
  const valid=l=>l&&Number.isInteger(l.id)&&!!essences[l.id]&&level(l.power)&&l.power>0
  if(!s.tanks.every(t=>t===null||valid(t)))return false
  if(!s.objects.every((o,i)=>Array.isArray(o?.reserve)&&o.reserve.length===2&&o.reserve.every(level)&&Array.isArray(o.layers)&&o.layers.length<=2&&
    o.layers.every(l=>valid(l)&&!native(i).includes(l.id))&&new Set(o.layers.map(l=>l.id)).size===o.layers.length))return false
  return essences.every(({id})=>{
    let sum=0
    for(let i=0;i<COUNT+s.tanks.length;i++)sum+=units(s,i,id)
    return sum===100*COPIES
  })
}
export function restore(){
  try{
    const data=JSON.parse(localStorage.getItem(SAVE))
    if(validate(data))return data
  }catch{}
  return fresh()
}
