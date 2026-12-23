import {clamp,clear,dist,turn,bearing} from './city.js'
export function visible(s,a,b){
  if(!clear(a,b))return false
  const dx=b.x-a.x,dz=b.z-a.z
  return !(s?.clouds||[]).some(c=>{
    const f=clamp(((c.x-a.x)*dx+(c.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1)
    return Math.hypot(a.x+dx*f-c.x,a.z+dz*f-c.z)<c.r
  })
}
export function details(p,s){
  return {outfit:p.outfit,face:p.masked?p.mask:-1,car:s.cars[p.car]?.uid||''}
}
export function remember(p,s){
  const r=p.record??={outfit:[],face:[],car:[],stars:0,switched:false}
  const d=details(p,s)
  for(const k of ['outfit','face','car'])if(d[k]!==''&&!r[k].includes(d[k]))r[k].push(d[k])
  if(d.car)r.switched=false
  r.stars=Math.max(r.stars,p.heat)
}
export function checkRecord(p,s){
  const r=p.record,d=details(p,s)
  p.flags=[];p.red=0
  if(!r)return false
  const clothes=r.outfit.includes(d.outfit),face=r.face.includes(d.face),car=r.car.includes(d.car)
  if(d.car&&!car)r.switched=true
  if(clothes)p.flags.push('Outfit')
  if(face)p.flags.push(d.face<0?'Face':'Mask')
  if(car||r.car.length&&!r.switched)p.flags.push('Car')
  if(!p.flags.length&&!p.seen){p.record=null;return false}
  if(!p.heat)p.red=r.stars
  return clothes||face||car
}
// A witness must still be alive when the simulated call completes. The last known
// position is the scene of the report, never a continuous player tracker.
export function report(world,p,level){
  if(!p||p.down>0)return
  const s=world.s
  const near=(n,r)=>!n.dead&&dist(p,n)<r&&visible(s,n,p)
  const cop=s.police.find(o=>near(o,34)&&(dist(o,p)<9||Math.abs(turn(o.a,bearing(o,p)))<1.37))
  const caller=cop||s.people.find(o=>near(o,24))||s.cars.find(o=>o.traffic&&near(o,21))
  if(!caller)return
  if(p.call&&stillCalling(p.call,s)){
    p.call.level=Math.max(p.call.level,level)
    return
  }
  p.call={source:cop?'officer':caller.traffic?'driver':'civilian',id:cop?cop.id:caller.traffic?caller.uid:s.people.indexOf(caller),time:cop?.65:2.9,level,x:p.x,z:p.z}
}
function stillCalling(c,s){
  const caller=c.source==='officer'?s.police.find(o=>o.id===c.id):c.source==='driver'?s.cars.find(o=>o.uid===c.id&&o.traffic):s.people[c.id]
  return caller&&!caller.dead
}
export function calls(world,p,dt){
  const c=p.call
  if(!c)return
  if(!stillCalling(c,world.s)){p.call=null;return}
  if((c.time-=dt)>0)return
  p.call=null
  world.alert(p,c.level)
  p.last={x:c.x,z:c.z}
  world.note('Police notified',p.id)
}
export function loot(world,source,amount,shared=true){
  const s=world.s
  s.cash+=amount
  for(const p of s.players){
    if(p.down>0||!shared&&p!==source)continue
    p.hold.push({id:source.id,amount});p.pending+=amount
  }
  if(!source.call&&!source.heat&&!shared)return
  world.event({type:'note',text:'$'+amount.toLocaleString('en-US')+' taken · Escape to keep it',id:shared?-1:source.id})
}
export function settle(world){
  const s=world.s
  for(const p of s.players){
    if(!p.pending)continue
    let bank=0
    p.hold=p.hold.filter(entry=>{
      const source=s.players.find(o=>o.id===entry.id)
      if(!source||source.down>0||p.down>0)return false
      if(p.heat||p.call||source.heat||source.call)return true
      bank+=entry.amount;return false
    })
    p.pending=p.hold.reduce((n,h)=>n+h.amount,0)
    if(bank){p.money+=bank;world.event({type:'score',id:p.id,text:'Getaway complete · +$'+bank.toLocaleString('en-US')})}
  }
}
