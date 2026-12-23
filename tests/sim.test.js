import test from 'node:test'
import assert from 'node:assert/strict'
import {World,profile} from '../src/sim.js'
import {locations,empty,dist,guns,nearest,free,clear,buildings,drive,sanitize,homes,rides,inside,LIMIT,stripDistance,strips} from '../src/city.js'
import {sees,dispatch,pursue,intervals,cooldown,concealed} from '../src/pursuit.js'
const setup=(save={})=>{
  const w=new World()
  w.add(0,'Driver',save);w.add(1,'Rider')
  return w
}
const tick=(w,cmd={},ticks=1)=>{for(let i=0;i<ticks;i++)w.step({0:{...empty(),...cmd}},1/60)}
const place=(o,t,dx=0,dz=0)=>{o.x=t.x+dx;o.z=t.z+dz}
const find=kind=>locations.find(l=>l.kind===kind)
const enter=(p,l)=>place(p,l.terminal,0,l.sz*1.6)
test('Roads span the expanded city, doors fit a person and exclude cars',()=>{
  assert(LIMIT>=330&&strips.length>120)
  for(const l of locations.filter(o=>o.kind!=='atm')){
    assert(free(l.door.x,l.door.z,.4));assert(!free(l.door.x,l.door.z,1.96))
    for(let z=9.8;z>=0;z-=.2)assert(free(l.x,l.z+z*l.sz,.4),l.title+' entrance')
    if(Math.abs(l.x)>110||Math.abs(l.z)>110)
      assert(!strips.some(s=>stripDistance(l.x,l.z,s)<s.width*.5+9),l.title+' road setback')
  }
})
test('Outside prompts cannot start an indoor heist',()=>{
  const w=setup(),p=w.s.players[0]
  for(const l of locations.filter(o=>o.kind!=='atm')){
    place(p,l.door,0,l.sz*1.4);assert(!inside(p));w.interact(p)
    const j=w.s.jobs[l.site];assert.equal(j.owner,-1);assert.equal(j.mask,0)
  }
  assert.equal(w.s.cash,0)
})
test('Three unique smashable cases pay everyone once and reset after closing',()=>{
  for(const l of locations.filter(l=>l.kind==='jewel')){
    const w=setup(),[p,q]=w.s.players
    for(const c of l.cases){
      place(p,c,0,l.sz*1.6);assert.equal(nearest(w.s,p).kind,'smash')
      w.interact(p);place(q,p);w.interact(q)
    }
    assert.equal(p.money,1200);assert.equal(q.money,1200);assert.equal(p.pending,2400);assert.equal(q.pending,2400);assert.equal(w.s.cash,2400)
    assert.equal(w.s.jobs[l.site].mask,7);assert.equal(nearest(w.s,p).kind,'info')
    p.heat=0;tick(w,{},4900);assert.equal(w.s.jobs[l.site].mask,0)
    assert.equal(p.money,3600);assert.equal(q.money,3600)
  }
})
test('Only one player cracks the vault, leaving cancels, a complete job pays once',()=>{
  for(const l of locations.filter(l=>l.bank)){
    const w=setup(),[p,q]=w.s.players
    enter(p,l);enter(q,l);w.interact(p);w.interact(q)
    assert.equal(w.s.jobs[l.site].owner,0)
    place(p,l.door);tick(w);assert.equal(w.s.jobs[l.site].owner,-1)
    w.interact(q);tick(w,{},305)
    assert.equal(w.s.cash,5000);assert.equal(q.heat,4);assert(w.s.jobs[l.site].cool>0)
  }
})
test('Gun purchases require a shop, are personal, and cannot be charged twice',()=>{
  const w=setup({money:4200}),[p,q]=w.s.players
  const order={kind:'arms',item:3}
  w.order(p,order);assert.equal(p.money,4200)
  enter(p,find('arms'));w.order(p,order);w.order(p,order)
  assert.equal(p.money,1100);assert.equal(p.gun,3);assert(!q.weapons.includes(3))
  w.order(p,{kind:'arms',item:2});assert(!p.weapons.includes(2))
  tick(w,{select:0});tick(w,{select:3,fire:true});assert.equal(p.ammo[3],24)
  tick(w,{reload:true});tick(w,{},100);assert.equal(p.ammo[3],25)
})
test('Grenades consume purchased stock, detonate and respect walls',()=>{
  const w=setup(),p=w.s.players[0]
  enter(p,find('arms'));w.order(p,{kind:'arms',item:4})
  place(p,{x:0,z:0});tick(w,{fire:true})
  assert.equal(p.grenades,2);assert.equal(w.s.bombs.length,1)
  let blast=false;w.event=e=>{if(e.type==='blast'){blast=true;assert(Math.abs(e.z+21)<.5)}}
  tick(w,{},91);assert(blast);assert.equal(w.s.bombs.length,0)
  assert.equal(profile(p).grenades,2)
})
test('Garages only deploy owned cars and never pull an occupied car away',()=>{
  const w=setup({money:17000}),p=w.s.players[0],n=w.s.cars.length
  place(p,homes[0].loc.garage);w.order(p,{kind:'garage',item:3});assert.equal(w.s.cars.length,n)
  enter(p,find('dealer'));w.order(p,{kind:'dealer',item:3});assert.equal(p.money,9500)
  place(p,homes[0].loc.garage);w.order(p,{kind:'garage',item:3})
  const car=w.s.cars[n];assert.equal(car.type,3);assert(dist(car,p)<6)
  car.driver=1;w.order(p,{kind:'garage',item:2});assert.equal(car.type,3)
  car.driver=-1;w.order(p,{kind:'garage',item:2});assert.equal(car.type,2)
  assert.equal(w.s.cars.length,n+1)
})
test('Homes set the next spawn, give health and save with the career',()=>{
  for(let k=0;k<homes.length;k++){
    const w=setup({money:26000}),p=w.s.players[0]
    enter(p,homes[0].loc);w.order(p,{kind:'home',item:k})
    assert.equal(p.home,k);w.damage(p,300);tick(w,{},248)
    assert.equal(p.hp,homes[k].hp);assert(dist(p,homes[k].loc)<14);assert(free(p.x,p.z,.4))
    const saved=profile(p),fresh=setup(saved).s.players[0]
    assert.equal(fresh.home,k);assert.equal(fresh.money,25500-homes[k].price)
    assert(dist(fresh,homes[k].loc)<14)
  }
})
test('Cars have different reduced top speeds, acceleration and steering',()=>{
  assert(rides.every(r=>r.speed<=26&&r.acc<14));assert(new Set(rides.map(r=>r.turn)).size===rides.length)
  assert(new Set(rides.map(r=>r.acc)).size===rides.length)
  const w=setup(),[p,q]=w.s.players,c=w.s.cars[0]
  for(const a of [p,q]){a.x=c.x-2;a.z=c.z;w.interact(a);assert.equal(a.car,0)}
  drive(w.s,q,{...empty(),y:1},.1);assert.equal(c.v,0)
  tick(w,{y:1},35);assert(c.v>0);assert.equal(dist(p,q),0)
  w.interact(p);assert.equal(c.driver,q.id);assert.equal(p.car,-1)
  w.remove(q.id);assert.equal(c.driver,-1);assert.equal(c.v,0)
})
test('Police dispatch beyond view for every crew member, pursue and dismount',()=>{
  const w=setup(),[p,q]=w.s.players
  for(let k=1;k<=5;k++){
    w.s.police=[];w.alert(p,k);assert(dispatch(w,p))
    const c=w.s.police[0]
    assert(concealed(c,p)&&concealed(c,q)&&dist(c,p)>=54&&c.motor)
    assert.equal(c.swat,k>=4)
    if(k>1)assert(intervals[k]<intervals[k-1])
  }
  const c=w.s.police[0]
  place(c,{x:0,z:0});place(p,{x:24,z:0});c.a=Math.PI/2
  for(let i=0;i<110;i++)pursue(w,1/60)
  assert(!c.motor&&c.parked);assert(dist(c,p)<12)
})
test('Breaking line of sight loses one star at a time, reappearing restores one',()=>{
  const w=setup(),[p]=w.s.players
  place(p,{x:0,z:0});w.alert(p,3);p.next=1e4
  const c={x:10,z:0,a:-Math.PI/2,cd:100,hit:0,flash:0,v:0,stalled:0,target:0}
  w.s.police=[c];pursue(w,1/60);assert(p.seen)
  place(p,{x:25,z:25});assert(!sees(c,p))
  w.s.police=[];tick(w,{},Math.ceil(60*cooldown(3))+1);assert.equal(p.heat,2)
  place(p,{x:0,z:0});w.s.police=[c];pursue(w,1/60);assert.equal(p.heat,3)
  tick(w,{},60);assert.equal(p.heat,3)
  w.s.police=[];tick(w,{},1900);assert.equal(p.heat,0)
})
test('Street movement and sight are blocked by buildings',()=>{
  const b=buildings.find(o=>o.site<0)
  assert(!free(b.x,b.z,.4))
  assert(!clear({x:b.x,z:b.z-12},{x:b.x,z:b.z+12}))
})
test('Invalid client input and invalid saved items are ignored',()=>{
  const i=sanitize({x:4,y:-8,a:NaN,select:800,order:{kind:'money',item:1}})
  assert.equal(i.x,1);assert.equal(i.y,-1);assert.equal(i.a,0);assert.equal(i.select,-1);assert.equal(i.order,null)
  assert.deepEqual(profile({weapons:[5,-4,1,'yes']}).weapons,[0,1])
})
test('A cruiser keeps up with a moving vehicle and stays on wheels',()=>{
  const w=setup(),p=w.s.players[0],car=w.s.cars[0]
  Object.assign(car,{x:0,z:32,driver:p.id,a:0,v:10,type:2});p.car=0;place(p,car)
  w.alert(p,3);w.s.police=[];assert(dispatch(w,p))
  const c=w.s.police[0]
  Object.assign(c,{x:0,z:64,a:0,v:17})
  p.next=50
  tick(w,{y:1},150)
  assert(p.seen);assert(c.motor);assert(c.z<28);assert(dist(c,p)<32)
})
test('House driveways support each model and the car prompt wins beside the driver door',()=>{
  for(const home of homes){
    const w=setup({houses:[0,1,2],owned:[0,1,2,3,4]}),p=w.s.players[0]
    for(const [item] of rides.entries()){
      place(p,home.loc.garage);w.order(p,{kind:'garage',item})
      const car=w.s.cars.find(c=>c.owner===0)
      assert.equal(car.type,item)
      assert(free(car.x,car.z,1.96));place(p,car,0,-home.loc.sz*1.4)
      assert.equal(nearest(w.s,p).kind,'car')
    }
  }
})
