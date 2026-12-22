import test from 'node:test'
import assert from 'node:assert/strict'
import {crop,normalizeGarden,tend} from '../web/cultivation.js'
import {fresh,transfer,validate,units,TANK} from '../web/stock.js'

const stock=()=>({...fresh(),garden:normalizeGarden({mint:2,lavender:1})})
function refuse(s,id,now){
  const before=structuredClone(s)
  assert.ok(tend(s,id,now))
  assert.deepEqual(s,before)
}

test('old saves and malformed beds normalize without retaining untrusted data',()=>{
  const empty={mint:0,lavender:0,beds:{mint:null,lavender:null}}
  assert.deepEqual(normalizeGarden(),empty)
  assert.deepEqual(normalizeGarden({mint:2.1,lavender:-5,beds:{mint:true,lavender:'0'}}),empty)
  assert.deepEqual(normalizeGarden({mint:Infinity,lavender:NaN,beds:{mint:-1,lavender:9e15}}),empty)
  const data={mint:2,lavender:1,beds:{mint:0,lavender:'dry'},coins:25}
  const clean=normalizeGarden(data)
  assert.deepEqual(clean,{mint:2,lavender:1,beds:{mint:0,lavender:'dry'}})
  assert.notEqual(clean.beds,data.beds)
})

test('both beds grow independently across saves and each watering yields only one harvest',()=>{
  let s=fresh()
  s.shop={coins:4}
  assert.deepEqual(crop(s,'mint',0),{label:'Plant mint',growth:0})
  tend(s,'mint',0)
  assert.equal(crop(s,'mint',50000).label,'Water mint')
  tend(s,'mint',0)
  tend(s,'lavender',5000)
  tend(s,'lavender',6000)
  s=JSON.parse(JSON.stringify(s))
  s.garden=normalizeGarden(s.garden)
  const mid=crop(s,'mint',6000)
  assert.ok(mid.growth>0&&mid.growth<1)
  assert.match(mid.label,/6s/)
  refuse(s,'mint',11999)
  assert.deepEqual(crop(s,'mint',12000),{label:'Harvest mint',growth:1})
  tend(s,'mint',12000)
  tend(s,'mint',12000)
  assert.equal(s.garden.mint,1)
  assert.equal(crop(s,'mint',12000).label,'Water mint')
  refuse(s,'lavender',17999)
  tend(s,'lavender',18500)
  assert.equal(s.garden.lavender,1)
  assert.deepEqual(s.shop,{coins:4})
  refuse(s,'__proto__')
})

test('still and ice chest draw full doses from stowed stock and leave the bench alone',()=>{
  const s=stock(),slots=s.slots.slice()
  tend(s,'still')
  assert.deepEqual(s.tanks[0],{id:5,power:35})
  assert.equal(units(s,2,5),100)
  assert.equal(units(s,7,5),65)
  assert.equal(s.garden.mint,1)
  assert.equal(s.garden.lavender,0)
  refuse(s,'still')
  for(let i=0;i<3;i++)tend(s,'ice')
  assert.deepEqual(s.tanks,[{id:5,power:35},{id:8,power:70},{id:8,power:35}])
  assert.equal(units(s,9,8),0)
  assert.equal(units(s,14,8),95)
  assert.equal(units(s,4,8),100)
  assert.deepEqual(s.slots,slots)
  assert.ok(validate(s))
})

test('cellar skips incompatible or nearly full tanks, supports a fourth and refuses partial batches',()=>{
  const s=stock()
  transfer(s,2,TANK,5,66)
  transfer(s,0,TANK+1,0,1)
  transfer(s,4,TANK+2,8,85)
  refuse(s,'still')
  refuse(s,'ice')
  s.tanks.push(null)
  tend(s,'still')
  assert.deepEqual(s.tanks[3],{id:5,power:35})
  assert.ok(validate(s))
})

test('depletion leaves the last partial reserve, infused objects and both herbs untouched',()=>{
  const s=stock()
  // Leave only 34 native Fragrance, with 66 more on the candle.
  transfer(s,2,0,5,66)
  for(const i of [7,12])s.objects[i].reserve[1]=0
  s.tanks[0]={id:5,power:100}
  s.tanks[1]={id:5,power:100}
  assert.ok(validate(s))
  refuse(s,'still')
  transfer(s,0,2,5,1)
  tend(s,'still')
  assert.equal(units(s,2,5),0)
  assert.equal(units(s,0,5),65)
  assert.equal(units(s,TANK+2,5),35)
  assert.ok(validate(s))
})

test('restocking replenishes the cellar and retains watered plants and location',async()=>{
  const {restock,newShop}=await import('../web/orders.js')
  const s=stock()
  s.shop={...newShop(),coins:22,visitor:3}
  s.walker={x:3,y:0,z:-7.5,yaw:1,pitch:0}
  tend(s,'ice')
  tend(s,'lavender',100)
  tend(s,'lavender',200)
  const reset=restock(s)
  assert.deepEqual(reset.walker,s.walker)
  assert.deepEqual(reset.shop,s.shop)
  assert.deepEqual(reset.garden,s.garden)
  assert.equal(crop(reset,'lavender',12200).growth,1)
  assert.deepEqual(reset.tanks,[null,null,null])
  assert.equal(units(reset,9,8),100)
  assert.ok(validate(reset))
})
