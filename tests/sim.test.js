import test from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/sim.js'
import {locations,empty,dist,guns,nearest,free,clear,buildings,drive,sanitize} from '../src/city.js'
const setup=()=>{
  const w=new World(()=>{})
  w.add(0,'Driver');w.add(1,'Rider')
  return w
}
const step=(w,cmd={},ticks=1)=>{for(let i=0;i<ticks;i++)w.step({0:{...empty(),...cmd}},1/60)}
test('Every shop is accessible and has a cooldown after payout',()=>{
  assert.equal(locations.length,4)
  for(const [index,l] of locations.entries()){
    const w=setup(),p=w.s.players[0]
    assert(free(l.x,l.z,.45))
    p.x=l.x;p.z=l.z
    assert.equal(nearest(w.s,p).index,index)
    step(w,{act:true});assert(p.heat>0)
    w.police=()=>{}
    step(w,{},l.duration*60+1)
    assert.equal(w.s.cash,l.worth)
    assert.equal(nearest(w.s,p).kind,'closed')
    step(w,{act:true});assert.equal(w.s.jobs[index].owner,-1)
    step(w,{},66*60);assert.equal(w.s.jobs[index].cool,0)
    assert.equal(p.heat,0)
  }
})
test('Walking away cancels the robbery, a second player cannot take over an active job',()=>{
  const w=setup(),[a,b]=w.s.players,l=locations[0]
  Object.assign(a,{x:l.x,z:l.z});Object.assign(b,{x:l.x,z:l.z})
  w.interact(a);w.interact(b)
  assert.equal(w.s.jobs[0].owner,0)
  a.z=0;step(w)
  assert.equal(w.s.jobs[0].owner,-1)
  assert.equal(w.s.cash,0)
})
test('Car seats, passenger steering lock, exits and driver handoff',()=>{
  const w=setup(),[p,q]=w.s.players,c=w.s.cars[0]
  for(const a of [p,q]){a.x=c.x-2;a.z=c.z;w.interact(a);assert.equal(a.car,0)}
  drive(w.s,q,{...empty(),y:1},.1);assert.equal(c.v,0)
  step(w,{y:1},35)
  assert(c.v>0);assert.equal(dist(p,q),0)
  w.interact(p);assert.equal(c.driver,q.id);assert.equal(p.car,-1)
  w.remove(q.id);assert.equal(c.driver,-1);assert.equal(c.v,0)
})
test('Cars stop at the waterfront and a driver can get out',()=>{
  const w=setup(),p=w.s.players[0]
  p.x=3;p.z=15;w.interact(p)
  step(w,{y:1},600)
  assert(p.z>=-110&&p.z<-95)
  w.interact(p);assert.equal(p.car,-1)
  assert(free(p.x,p.z,.4))
})
test('All weapons fire and reload, shooting brings pursuing police',()=>{
  for(const [i,g] of guns.entries()){
    const w=setup(),p=w.s.players[0]
    step(w,{fire:true,select:i});assert.equal(p.ammo[i],g.rounds-1)
    assert(p.heat>0);assert(w.s.police.length>0)
    step(w,{reload:true});step(w,{},120)
    assert.equal(p.ammo[i],g.rounds)
    const c=w.s.police[0];Object.assign(c,{x:p.x,z:p.z-12})
    step(w,{},30);assert(dist(c,p)<12)
    step(w,{fire:true});assert(c.hp<82)
  }
})
test('Solid buildings block movement and line of sight',()=>{
  const b=buildings[0]
  assert(!free(b.x,b.z,.4))
  assert(!clear({x:b.x,z:b.z-12},{x:b.x,z:b.z+12}))
})
test('Out-of-range control messages are normalized',()=>{
  const i=sanitize({x:4,y:-8,a:NaN,select:800})
  assert.equal(i.x,1);assert.equal(i.y,-1);assert.equal(i.a,0);assert.equal(i.select,-1)
})
test('Busted players respawn with their health restored',()=>{
  const w=setup(),p=w.s.players[0]
  p.hp=1;p.heat=3;p.wanted=20;p.hurt=5
  w.s.cash=1900;w.s.police.push({x:p.x,z:p.z-2,id:1,cd:0,hp:82,path:0,hit:0,flash:0})
  const original=Math.random
  try{Math.random=()=>.1;step(w)}finally{Math.random=original}
  assert(p.down>0);assert.equal(w.s.cash,1400)
  step(w,{},248)
  assert.equal(w.s.players[0].hp,100)
  assert.equal(w.s.players[0].heat,0)
})
