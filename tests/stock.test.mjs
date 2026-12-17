import test from 'node:test'
import assert from 'node:assert/strict'
import {items,essences} from '../web/alchemy.js'
import {fresh,place,stow,placed,focus,transfer,quote,activeRecipe,validate,
        units,TANK,COUNT,COPIES,SAVE,restore} from '../web/stock.js'

function check(s){
  assert.ok(validate(JSON.parse(JSON.stringify(s))))
  for(const {id,name} of essences){
    let sum=0
    for(let i=0;i<COUNT+3;i++)sum+=units(s,i,id)
    assert.equal(sum,COPIES*100,name)
  }
}
function move(s,from,to,id,want,expected=want){
  const before=structuredClone(s)
  assert.deepEqual(quote(s,from,to,id,want),{amount:expected})
  assert.deepEqual(s,before)
  const result=transfer(s,from,to,id,want)
  assert.equal(result.amount,expected)
  assert.equal(result.remaining,units(before,from,id)-expected)
  assert.equal(result.total,units(before,to,id)+expected)
  assert.equal(units(s,from,id),result.remaining)
  assert.equal(units(s,to,id),result.total)
  check(s)
  return result.discovery
}
function reject(s,...args){
  const before=structuredClone(s)
  assert.ok(transfer(s,...args).error)
  assert.deepEqual(s,before)
}

test('every native essence can be depleted, stored and returned without adding a layer',()=>{
  for(const {id} of essences){
    const s=fresh(),source=Math.floor(id/2)
    move(s,source,TANK,id,35)
    move(s,source,TANK+1,id,100,65)
    reject(s,source,TANK+2,id,1)
    move(s,TANK+1,TANK,id,65)
    move(s,TANK,source,id,100)
    assert.deepEqual(s,fresh())
  }
})

test('tanks refuse mixtures and leave overflow at its source',()=>{
  const s=fresh(),copy=items.length
  reject(s,0,0,0,10)
  reject(s,0,TANK,0,0)
  move(s,0,TANK,0,80)
  reject(s,0,TANK,1,20)
  place(s,copy)
  move(s,copy,TANK,0,35,20)
  reject(s,copy,TANK,0,1)
  place(s,0)
  move(s,TANK,0,0,100,80)
  assert.deepEqual(s.tanks[0],{id:0,power:20})
  assert.deepEqual(s.objects[copy].reserve,[80,100])
})

test('two infusions allow top-ups but only a full extraction frees a slot',()=>{
  const s=fresh()
  move(s,0,1,0,35)
  assert.equal(move(s,4,1,8,60).name,'Moonlight')
  move(s,0,1,0,35)
  reject(s,2,1,5,20)
  move(s,1,TANK,0,15)
  reject(s,2,1,5,20)
  assert.equal(move(s,1,2,0,100,55).name,'Prism')
  assert.deepEqual(s.objects[1].layers,[{id:8,power:60}])
  move(s,2,1,5,20)
  move(s,TANK,2,0,15)
  assert.deepEqual(s.objects[2].layers,[{id:0,power:70}])
})

test('a depleted native partner cannot react until replenished',()=>{
  const s=fresh()
  move(s,4,TANK,8,100)
  assert.equal(move(s,0,4,0,35),null)
  assert.equal(activeRecipe(s,4),null)
  assert.equal(move(s,TANK,4,8,1).name,'Moonlight')
  assert.equal(activeRecipe(s,4).name,'Moonlight')
  move(s,4,TANK,8,1)
  assert.equal(activeRecipe(s,4),null)
})

test('each copy keeps its own depletion and infusions through storage and swaps',()=>{
  const s=fresh(),second=items.length,third=2*items.length
  move(s,0,TANK,0,100)
  move(s,1,0,2,27)
  assert.equal(place(s,second),1)
  assert.equal(place(s,third),second)
  assert.equal(focus(s),third)
  stow(s,0)
  reject(s,0,third,2,10)
  reject(s,TANK,0,0,10)
  assert.equal(place(s,0),-1)
  assert.equal(focus(s),0)
  assert.deepEqual(s.objects[0],{reserve:[0,100],layers:[{id:2,power:27}]})
  for(const i of [second,third])assert.deepEqual(s.objects[i],{reserve:[100,100],layers:[]})
  check(s)
})

test('all five seats can be emptied and refilled with one focused object',()=>{
  const s=fresh()
  for(const i of placed(s)){
    stow(s,i)
    assert.equal(placed(s).includes(focus(s)),placed(s).length>0)
    check(s)
  }
  assert.equal(focus(s),-1)
  for(const i of [4,3,2,1,0]){
    assert.equal(place(s,i),-1)
    assert.equal(focus(s),i)
    check(s)
  }
  assert.equal(placed(s).length,5)
})

test('saved stock round-trips and malformed or nonconserving saves reset safely',t=>{
  const s=fresh()
  move(s,0,1,0,60)
  move(s,1,TANK,0,20)
  stow(s,1)
  let saved=JSON.stringify(s)
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>key===SAVE?saved:null
  }})
  t.after(()=>{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else delete globalThis.localStorage
  })
  assert.deepEqual(restore(),s)
  for(const corrupt of [
    x=>x.version--, x=>x.slots[2]=x.slots[0], x=>x.objects[0].reserve[0]--,
    x=>x.tanks[0].power=20.5, x=>x.objects[1].layers.push({id:0,power:5})
  ]){
    const x=structuredClone(s)
    corrupt(x)
    saved=JSON.stringify(x)
    assert.equal(validate(JSON.parse(saved)),false)
    assert.deepEqual(restore(),fresh())
  }
  for(saved of ['{', 'null', JSON.stringify({...s,objects:s.objects.map(()=>null)})])
    assert.deepEqual(restore(),fresh())
})
