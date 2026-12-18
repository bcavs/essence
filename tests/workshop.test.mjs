import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../web/vendor/three.module.js'
import {fresh,transfer,TANK} from '../web/stock.js'
import {newShop,buy,prices} from '../web/orders.js'
import {Workshop} from '../web/workshop.js'

// Exercise real geometry, camera and motion without a GPU. Texture calls are
// stubs because this suite checks 3D transforms rather than rendered pixels.
function makeBench(){
  const surface=new Proxy({
    getImageData:()=>({data:new Uint8Array(1024*640*4)}),
    createLinearGradient:()=>({addColorStop(){}})
  },{get:(o,key)=>o[key]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>surface})}
  globalThis.Path2D=class{moveTo(){} lineTo(){}}
  try{return new Workshop([new T.Texture(),new T.Texture()])}
  finally {delete globalThis.document;delete globalThis.Path2D}
}
const bench=makeBench()
test('installing a fourth tank gives it a distinct, visible spot on the bench',()=>{
  const stock=fresh()
  stock.shop={...newShop(),coins:prices.tank}
  bench.load(stock)
  assert.equal(bench.tanks.length,3)
  assert.ok(buy(stock,'tank'))
  bench.load(stock)
  assert.equal(bench.tanks.length,4)
  transfer(stock,1,TANK+3,2,35)
  for(const [width,height] of [[320,568],[390,844],[430,932],[852,393]]){
    bench.layout(width,height)
    bench.step(1,1)
    let edge=0
    for(let n=0;n<4;n++){
      const {x,y,r,ry}=bench.locate(TANK+n)
      assert.ok(x-r>edge&&x+r<width&&y-ry>0&&y+ry<height)
      edge=x+r
    }
  }
  const added=bench.tanks[3]
  assert.ok(added.group.visible&&added.fill>0)
  bench.reset()
  assert.equal(bench.tanks.length,3)
  assert.equal(added.group.visible,false)
})

test('all five models remain reachable from the camera across phone sizes and rotations',()=>{
  for(const [width,height] of [[320,568],[390,800],[430,932],[852,393],[1280,768]]){
    bench.layout(width,height)
    for(const item of [2,0,4,3,1]){
      bench.select(item)
      bench.step(1,1)
      assert.ok(Math.abs(bench.locate(item).x-width*.5)<1)
      for(const object of bench.objects){
        const p=bench.locate(object.id)
        assert.ok(p.x>0 && p.x<width && p.y>0 && p.y<height*.8)
        assert.ok(object.root.position.y>=0)
      }
    }
  }
})

test('pulling Weight raises the rock, committing keeps it up and reset lets it settle',()=>{
  bench.reset()
  bench.layout(390,800)
  bench.step(0,1)
  const {root,shadow}=bench.objects[1]
  const grounded=root.position.y
  const shade=shadow.material.opacity
  bench.drag={id:2,power:.35,target:-1}
  bench.step(0,1)
  const quick=root.position.y
  assert.ok(quick>grounded+.25)
  assert.ok(shadow.material.opacity<shade)
  bench.drag={id:2,power:1,target:3}
  bench.step(0,1)
  assert.ok(root.position.y>quick+.5)
  assert.ok(shadow.position.y<root.position.y-1)
  transfer(bench.state,1,TANK,2,100)
  bench.drag=null
  bench.select(3)
  bench.step(1,1)
  assert.ok(root.position.y>.7)
  bench.reset()
  bench.step(2,1)
  assert.ok(Math.abs(root.position.y-grounded)<.01)
})
test('other sources lose light and colour in the scene',()=>{
  transfer(bench.state,0,TANK,0,100)
  transfer(bench.state,2,TANK+1,4,100)
  bench.step(1,1)
  assert.equal(bench.flame.intensity,0)
  assert.equal(bench.pigment.amount,1)
  bench.reset()
  bench.step(1,1)
  assert.ok(bench.flame.intensity>1)
  assert.equal(bench.pigment.amount,0)
})
