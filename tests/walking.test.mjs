import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,move,canStand,area} from '../web/walking.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} should be ${b}`)
function walk(p,dx,dz){
  move(p,dx,dz)
  assert.ok(canStand(p.x,p.y,p.z),`Invalid position ${JSON.stringify(p)}`)
}

test('the entrance faces the counter and sliding along furniture preserves the view',()=>{
  const p=spawn()
  assert.deepEqual(p,{x:0,y:0,z:3.65,yaw:0,pitch:-.12})
  assert.equal(area(p),'hall')
  walk(p,0,-12)
  near(p.z,-2.68)
  walk(p,1,-2)
  near(p.x,1)
  near(p.z,-2.68)
  walk(p,0,2.5)
  walk(p,-6,1)
  near(p.x,-2.8)
  near(p.z,.82)
  assert.equal(p.yaw,0)
  assert.equal(p.pitch,-.12)
  walk(p,1,20)
  near(p.z,4.33)
})

test('the garden can be entered and left through the door but not through the wall',()=>{
  const p=spawn()
  walk(p,0,-5.65)
  walk(p,2,0)
  walk(p,0,-10)
  near(p.x,2)
  near(p.z,-4.78)
  assert.equal(area(p),'hall')
  walk(p,1,0)
  walk(p,0,-20)
  near(p.z,-11.68)
  assert.equal(area(p),'garden')
  walk(p,0,3)
  walk(p,7,0)
  near(p.x,3.53)
  walk(p,-7,0)
  near(p.x,2.47)
  walk(p,0,2.8)
  walk(p,3,0)
  walk(p,0,3)
  near(p.z,-5.67)
  walk(p,-2.47,0)
  walk(p,0,3)
  assert.equal(area(p),'hall')
  near(p.y,0)
})

test('stairs are continuous in both directions, including a save and reload halfway down',()=>{
  let p=spawn()
  walk(p,0,-5.65)
  walk(p,3.6,0)
  for(let i=0;i<60;i++){
    const y=p.y
    walk(p,0,.1)
    assert.ok(y>=p.y && y-p.y<.065)
    near(p.y,Math.min(0,Math.max(-3,-3*(p.z+1.12)/4.67)))
    if(i===30)p=JSON.parse(JSON.stringify(p))
  }
  near(p.y,-3)
  assert.equal(area(p),'cellar')
  walk(p,-3.6,0)
  walk(p,0,-10)
  near(p.z,-4.3)
  walk(p,0,10)
  near(p.z,4.26)
  walk(p,3.6,0)
  for(let i=0;i<60;i++){
    const y=p.y
    walk(p,0,-.1)
    assert.ok(y<=p.y && p.y-y<.065)
  }
  near(p.y,0)
  assert.equal(area(p),'hall')
  walk(p,-3.6,0)
  near(p.x,0)
})

test('wrong ends are closed and diagonal movement cannot bypass the stair wall',()=>{
  const upper={x:3.6,z:4,y:0}
  walk(upper,0,-10)
  near(upper.z,3.77)
  near(upper.y,0)
  const lower={x:3.6,z:-2,y:-3}
  walk(lower,0,10)
  near(lower.z,-1.34)
  near(lower.y,-3)
  for(const y of [0,-3]){
    const side={x:0,z:0,y}
    walk(side,7,2.6)
    near(side.x,2.53)
    near(side.y,y)
    near(side.z,2.6)
  }
  const p={x:3.6,z:-2,y:0}
  walk(p,0,1)
  walk(p,-5,4.6)
  near(p.x,2.97)
  near(p.y,-3)
  walk(p,-1,.5)
  assert.ok(p.x<2.53)
  near(p.y,-3)
})

test('a diagonal at either end of the stairs cannot clip the corner or jump floors',()=>{
  for(const [y,z,sign] of [[0,4.1,-1],[-3,-1.8,1]]){
    for(const speed of [.35,.7,1,1.8,3]){
      const p={x:2.1,y,z}
      for(let i=0;i<40;i++){
        walk(p,.08*speed,sign*.08)
        near(p.y,y)
        assert.ok(p.x<=2.53+1e-8 || (sign<0 ? p.z>=3.77-1e-8 : p.z<=-1.34+1e-8))
      }
    }
  }
  for(const [y,z,sign] of [[-3,4.1,-1],[0,-1.8,1]]){
    const p={x:3.9,y,z}
    for(let i=0;i<73;i++){
      const previous=p.y
      walk(p,-.085,sign*.08)
      assert.ok(Math.abs(p.y-previous)<.052)
      if(p.z>=-1.12 && p.z<=3.55)assert.ok(p.x>=2.97-1e-8)
    }
    near(p.y,-3-y)
  }
})

test('save validation rejects bad numbers, furniture, walls and floating positions',()=>{
  for(const [x,y,z] of [
    [NaN,0,0], [0,Infinity,0], [0,0,'1'], [0,null,2],
    [0,1,0], [0,-1.5,0], [0,-3,-6], [3,-3,-6],
    [4.31,0,-2], [-3.7,0,0], [0,0,-4], [5,0,-4],
    [1,0,-8], [5,0,-8], [3,0,-13], [2.1,0,-5],
    [1,-3,-4], [-1,-3,-4], [0,-3,4.3],
    [2.8,0,1], [3.6,0,1], [3.6,-3,1], [3.6,-1,1]
  ])assert.equal(canStand(x,y,z),false,`${x},${y},${z}`)
  assert.ok(canStand(3.6,-1.5,1.215))
  assert.ok(canStand(3,0,-5))
})
