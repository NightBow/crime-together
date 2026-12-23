import test from 'node:test'
import assert from 'node:assert/strict'
import {World,profile} from '../src/sim.js'
import {locations,empty,dist,nearest,homes,inside,rear,free,sanitize} from '../src/city.js'
import {pursue,sees} from '../src/pursuit.js'
import {carried} from '../src/kit.js'
import {report,remember,checkRecord,settle} from '../src/identity.js'
const find=kind=>locations.find(l=>l.kind===kind)
const place=(p,l,x=0,z=0)=>Object.assign(p,{x:l.x+x,z:l.z+z})
const step=(w,cmd={},count=1)=>{for(let i=0;i<count;i++)w.step([{...empty(),...cmd}],1/60)}
function game(save={}){
  const w=new World()
  w.add(0,'Test',save)
  const s=w.s,p=s.players[0]
  return {w,s,p}
}
function police(x,z){return {id:92,target:0,x,z,hp:88,a:0,cd:2,hit:0,flash:0,path:0,v:0,stalled:0,walk:0}}
test('All four spawn inside a home and can reach the wardrobe',()=>{
  const {w,s}=game()
  for(let i=1;i<4;i++)w.add(i,'Player')
  for(const p of s.players){
    assert.equal(inside(p),homes[0].loc)
    assert(free(p.x,p.z,.4))
    assert.equal(nearest(s,p).kind,'home')
  }
})
test('Unreported crime, interrupted calls and completed reports',()=>{
  const {w,s,p}=game()
  Object.assign(p,{x:310,z:310})
  report(w,p,1);assert.equal(p.call,null)
  const n={x:311,z:310,staff:1,dead:0}
  s.people.push(n)
  report(w,p,1);assert(p.call)
  step(w,{},60);assert.equal(p.heat,0)
  n.dead=4;step(w,{},140);assert(!p.call);assert.equal(p.heat,0)
  n.dead=0;report(w,p,2);step(w,{},176)
  assert.equal(p.heat,2)
})
test('A security alarm is immediate and reinforcements wait, stay distant and approach by car',()=>{
  const {w,p,s}=game()
  s.police=[];w.beats=[];s.people=[]
  const l=find('bank')
  place(p,l.terminal,0,l.sz*1.1);w.interact(p)
  assert.equal(p.heat,3);assert(!p.call)
  step(w,{},327);assert.equal(s.police.length,0)
  step(w,{},6);assert(s.police[0].motor);assert(dist(p,s.police[0])>94);assert(s.police[0].swat)
})
for(const match of ['outfit','mask','bare face','car'])test('A single match restores police attention · '+match,()=>{
  const {w,p,s}=game()
  Object.assign(p,{x:0,z:0,car:0,heat:4,masked:match!=='bare face'})
  remember(p,s)
  p.heat=0;p.car=match==='car'?0:1
  if(match!=='outfit')p.outfit=1
  if(!['mask','bare face'].includes(match))p.masked=false
  s.police=[police(0,5)];s.police[0].target=-1
  assert(checkRecord(p,s));assert.equal(p.red,4)
  assert.deepEqual(p.flags,[match==='bare face'?'Face':match[0].toUpperCase()+match.slice(1)])
  pursue(w,1/60)
  assert.equal(p.heat,4);assert.equal(p.red,0);assert(p.seen)
})
test('The car must be seen, leaving a car is not a match and changing all details erases the record permanently',()=>{
  const {s,p}=game()
  p.heat=3;remember(p,s);p.heat=0;p.masked=false;p.outfit=1
  assert(!checkRecord(p,s));assert.equal(p.record,null)
  p.car=0;p.heat=3;remember(p,s);p.heat=0;p.car=-1;p.masked=true;p.outfit=0
  assert(!checkRecord(p,s));assert.equal(p.red,3);assert.deepEqual(p.flags,['Car'])
  p.car=1;assert(!checkRecord(p,s));assert(!p.record)
  p.car=0;p.outfit=1;p.masked=false;assert(!checkRecord(p,s));assert.equal(p.red,0)
})
test('Smoke consumes a gadget, blocks officer sight then clears',()=>{
  const {s,w,p}=game()
  Object.assign(p,{x:0,z:0})
  const c=police(0,-17);c.a=Math.PI
  assert(sees(c,p,s))
  step(w,{select:5,fire:true});step(w,{},90)
  assert.equal(p.smokes,1);assert(!sees(c,p,s))
  step(w,{},550);assert(sees(c,p,s))
})
test('ATM loot stays at risk until escape, and a bust forfeits it',()=>{
  const {s,w,p}=game()
  const l=find('atm')
  place(p,l,0,l.sz*.7);w.alert(p,1);w.interact(p);w.interact(p)
  assert.equal(p.pending,450);assert.equal(p.money,1200)
  settle(w);assert.equal(p.money,1200)
  w.damage(p,140);settle(w);assert.equal(p.money,700);assert.equal(p.pending,0)
  assert(s.jobs[l.site].cool>0)
})
test('Ammo purchases require an open shop and an employee, and reloads consume the remaining supply',()=>{
  const {s,w,p}=game({ammo:[0],reserve:[2]})
  step(w,{reload:true});step(w,{},76)
  assert.equal(p.ammo[0],2);assert.equal(p.reserve[0],0)
  const order={kind:'ammo',item:0}
  w.order(p,order);assert.equal(p.reserve[0],0)
  const l=find('arms');place(p,l.terminal,0,l.sz)
  const n=s.people.find(o=>o.staff===l.site)
  w.hurtTarget(null,n,99);w.order(p,order)
  assert(n.dead);assert.equal(p.reserve[0],0);assert.equal(p.money,1200)
  step(w,{},2105);w.order(p,order)
  assert.equal(p.money,1110);assert.equal(profile(p).reserve[0],60)
})
test('Outfits and diamonds can only be bought at the right counter',()=>{
  const {w,p}=game({money:2400})
  const chain={kind:'jewel',item:0},coat={kind:'threads',item:12}
  w.order(p,chain);w.order(p,coat);assert(!p.chain);assert.equal(p.outfit,0)
  for(const [kind,order] of [['jewel',chain],['threads',coat]]){
    const l=find(kind);place(p,l.terminal,0,l.sz*.8);w.order(p,order)
  }
  assert(p.chain);assert.equal(p.outfit,2);assert.equal(p.money,1070)
})
test('Trunk swaps one long gun and one look at a time, with packing limited to a garage',()=>{
  const {w,p,s}=game({weapons:[1,3]})
  assert(carried(p,1));assert(!carried(p,3))
  place(p,homes[0].loc.garage);w.order(p,{kind:'garage',item:2})
  const c=s.cars.at(-1);place(p,rear(c))
  assert.equal(nearest(s,p).kind,'trunk')
  for(const item of [3,11,21])w.order(p,{kind:'pack',item})
  assert.equal(p.storage[11],c.uid)
  Object.assign(c,{x:0,z:0});place(p,rear(c))
  for(const item of [3,11,21])w.order(p,{kind:'trunk',item})
  assert.equal(p.outfit,1);assert.equal(p.mask,1)
  assert.equal(p.long,3);assert(carried(p,3));assert(!carried(p,1))
  assert.equal(p.storage[1],c.uid);assert.equal(p.storage[10],c.uid)
  w.order(p,{kind:'trunk',item:0});assert(!carried(p,0))
  w.order(p,{kind:'trunk',item:0});assert(carried(p,0))
})
test('NPCs drive, a driver can fire, and only a stolen vehicle in the repair bay can sell',()=>{
  const {w,p,s}=game()
  const c=s.cars.find(o=>o.traffic),before={...c}
  step(w,{},20);assert(dist(c,before)>.3)
  place(p,c);w.interact(p);assert.equal(c.driver,p.id);assert(!c.traffic);assert(c.stolen)
  const order={kind:'sell',item:p.car}
  step(w,{a:1.5,fire:true});assert.equal(p.ammo[0],11);assert.equal(p.look,1.5)
  w.order(p,order);assert(!c.sold)
  c.v=0;place(c,find('repair').bay);place(p,c);w.order(p,order)
  assert(c.sold);assert.equal(p.car,-1);assert(p.pending>0)
})
test('A fallen officer leaves a body and a usable cruiser',()=>{
  const {w,p,s}=game()
  const c=police(0,0);c.motor=true
  s.police=[c];w.hurtTarget(p,c,100);step(w)
  assert.equal(s.bodies.length,1);assert(!s.police.includes(c))
  const v=s.cars.find(o=>o.badge);assert(v)
  place(p,v,1.8);w.interact(p);assert.equal(s.cars[p.car],v)
})
test('Empty hands punch at close range and spend no ammo',()=>{
  const {p,s,w}=game()
  const n={x:p.x,z:p.z-1.4,staff:0,dead:0}
  s.people.push(n)
  step(w,{select:6,fire:true});assert(n.dead>0);assert.equal(p.ammo[0],12)
  assert.equal(sanitize({select:7}).select,7)
})


test('Police memory survives a session change and tracks the same owned car in a different room slot',()=>{
  const {p,s,w}=game()
  place(p,homes[0].loc.garage)
  w.order(p,{kind:'garage',item:2})
  p.car=s.cars.length-1;p.heat=3;remember(p,s)
  p.heat=0;checkRecord(p,s)
  const save=JSON.parse(JSON.stringify(profile(p)))
  const another=new World()
  another.add(1,'Rider',save)
  const q=another.s.players[0]
  assert(checkRecord(q,another.s));assert.equal(q.red,3)
  assert.deepEqual(q.record.car,['owned1-2'])
  q.outfit=1;q.masked=false;q.car=1;checkRecord(q,another.s)
  assert.equal(profile(q).record,null)
})
test('Unseen alarms do not create a description and visually identical vehicles have distinct identities',()=>{
  const {p,s,w}=game()
  s.police=[];w.beats=[]
  w.alert(p,1);p.next=100;step(w,{},500)
  assert.equal(p.record,null);assert.equal(p.red,0)
  p.car=0;p.heat=1;remember(p,s)
  p.outfit=1;p.masked=false;p.heat=0
  p.car=s.cars.findIndex((c,k)=>k&&c.type===s.cars[0].type)
  assert(p.car>0);assert(!checkRecord(p,s));assert(!p.record)
})
test('The witness to a carjacking can finish a call and passengers may shoot without taking control',()=>{
  const {p,s,w}=game()
  s.police=[];s.people=[];w.beats=[]
  const c=s.cars.find(o=>o.traffic)
  place(p,c);w.interact(p)
  assert(s.people.some(n=>n.driver));assert(p.call)
  c.v=0;w.add(1,'Rider')
  const q=s.players[1]
  place(q,c,2);w.interact(q)
  w.step([empty(),{...empty(),fire:true,a:1.2}],1/60)
  assert.equal(c.driver,0);assert.equal(q.ammo[0],11)
  step(w,{},175);assert(p.heat>=1)
})
