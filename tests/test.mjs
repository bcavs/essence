import test from 'node:test'
import assert from 'node:assert/strict'
import {items,essences,infuse,recipes,strength,trace} from '../web/alchemy.js'

function stroke(start=0){
  const state={initial:start,angle:null,charge:start,travel:0}
  const sample=(x,y)=>trace(state,x,y,1)
  const circle=(turns,r=.8,steps=90)=>{
    for(let j=0;j<=steps;j++) {
      const a=j/steps*turns*Math.PI*2
      sample(Math.cos(a)*r,Math.sin(a)*r)
    }
  }
  return {sample,circle,power:()=>strength(state.charge),state}
}

test('all 40 native transfers accept both power levels with no source consumption',()=>{
  assert.equal(items.length,5)
  assert.equal(essences.length,10)
  const seen = new Set()
  for(const {id} of essences) for(let i=0;i<items.length;i++) {
    if(i===Math.floor(id/2)) continue
    const quick=infuse(i,[],id,35)
    const refined=infuse(i,quick.layers,id,100)
    assert.deepEqual(refined.layers,[{id,power:100}])
    assert.equal(quick.layers[0].power,35)
    if(refined.discovery) seen.add(refined.discovery.name)
  }
  assert.equal(seen.size,recipes.length)
})
test('all iPhone shelf targets give 35% for straight pulls from either symbol',()=>{
  for(const side of [-.82,.82]){
    for(const endX of [-.85,-.42,0,.42,.85]){
      const {sample,power}=stroke()
      for(let i=0;i<=100;i++) sample(side+(endX-side)*i/100,1.86*i/100)
      assert.equal(power(),35)
    }
  }
})
test('partial circles charge smoothly and both directions reach 100%',()=>{
  for(const dir of [-1,1]){
    const {circle,power}=stroke()
    circle(dir*.85)
    assert.ok(power()>35 && power()<100)
    circle(dir*1.5)
    assert.equal(power(),100)
  }
})
test('pausing between orbits preserves the draw and tolerates switching directions',()=>{
  const a=stroke()
  a.circle(1)
  const b=stroke(a.state.charge)
  b.circle(-1)
  assert.ok(b.power()>a.power())
  b.circle(-1.5)
  assert.equal(b.power(),100)
})
test('no charge from tapping, crossing the center or switching directions rapidly',()=>{
  const {sample,power}=stroke()
  for(let i=0;i<200;i++){sample(0,0);sample(-.8,.2);sample(-.8,-.2);sample(.8,-.2)}
  assert.equal(power(),35)
})
test('a two-dose infusion reacts with the prior layer, then releases the oldest',()=>{
  const light=infuse(1,[],0,35)
  const cold=infuse(1,light.layers,8,100)
  assert.equal(cold.discovery.name,'Moonlight')
  const soft=infuse(1,cold.layers,7,60)
  assert.deepEqual(soft.layers,[{id:8,power:100},{id:7,power:60}])
  assert.ok(!soft.discovery)
})

test('a diagonal chord across the 3D dial is still a quick pull',()=>{
  for(const side of [-1,1]){
    const {sample,power}=stroke()
    for(let j=0;j<=200;j++)sample(side*(.33),1.2-j*.012)
    assert.equal(power(),35)
  }
})
