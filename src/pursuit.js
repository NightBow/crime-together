import {visible,remember,checkRecord} from './identity.js'
import {sidewalk} from './street.js'
import {sin,cos,clamp,dist,roads,locations,strips,slide,free,clear,bearing,turn,inside} from './city.js'

const street=[],nodes=[]
function add(x,z,road=true){
  if(!free(x,z,road?2:.45)||nodes.some(n=>dist(n,{x,z})<4))return
  const n={x,z,id:nodes.length,edges:[]}
  nodes.push(n)
  if(road)street.push(n)
}
for(const x of roads)for(const z of roads){
  add(x,z)
  if(x<100)add(x+25,z)
  if(z<100)add(x,z+25)
}
for(const s of strips){
  const count=Math.ceil(s.len/24)
  for(let k=0;k<count;k++)add(s.ax+(s.bx-s.ax)*k/count,s.az+(s.bz-s.az)*k/count)
}
for(const l of locations){
  add(l.x,l.z+l.sz*10,false)
  add(l.x,l.z+l.sz*4,false)
  add(l.x,l.z,false)
}
for(const a of nodes)for(const b of nodes){
  if(b.id<=a.id||Math.abs(b.x-a.x)>73||Math.abs(b.z-a.z)>73)continue
  const d=dist(a,b)
  if(d>73||!clear(a,b,.43))continue
  const car=clear(a,b,1.98)
  a.edges.push({id:b.id,d,car});b.edges.push({id:a.id,d,car})
}
// Find the first turn on the shortest collision-free path to the last reported position.
function route(c,goal){
  const r=c.motor?1.98:.43
  if(clear(c,goal,r))return {x:goal.x,z:goal.z}
  const cost=new Float64Array(nodes.length).fill(Infinity),first=new Int32Array(nodes.length),open=new Set()
  let best=Infinity,point=null
  for(const n of nodes){
    const d=dist(c,n)
    if(d>70||d<.6||!clear(c,n,r))continue
    cost[n.id]=d;first[n.id]=n.id;open.add(n.id)
  }
  while(open.size){
    let k=-1,f=Infinity
    for(const i of open){const h=cost[i]+dist(nodes[i],goal);if(h<f){f=h;k=i}}
    if(k<0)break
    open.delete(k)
    const n=nodes[k],d=dist(n,goal)
    if(d<best){best=d;point=nodes[first[k]]}
    if(d<60&&clear(n,goal,r)){point=nodes[first[k]];break}
    for(const e of n.edges){
      if(c.motor&&!e.car)continue
      const t=cost[k]+e.d
      if(t<cost[e.id]){cost[e.id]=t;first[e.id]=first[k];open.add(e.id)}
    }
  }
  return point?{x:point.x,z:point.z}:{x:goal.x,z:goal.z}
}
export const intervals=[0,7.6,5.4,3.8,2.9,1.95]
export const cooldown=heat=>7+heat*.85
export function concealed(c,q){
  const d=dist(c,q)
  if(d<96)return false
  if(d>160)return true
  const yaw=q.look??q.a
  if(Math.abs(turn(yaw,bearing(q,c)))>1.64)return true
  // A doorway visible over one shoulder must also be hidden from the chase camera.
  const eye={x:q.x-7*sin(yaw),z:q.z+7*cos(yaw)}
  return !clear(q,c)&&!clear(eye,c)&&!clear(eye,{x:c.x+2,z:c.z+2})&&!clear(eye,{x:c.x-2,z:c.z-2})
}
export function dispatch(world,p){
  const s=world.s
  let spots=street.filter(n=>dist(n,p)<158&&s.players.every(q=>concealed(n,q))&&s.police.every(o=>dist(n,o)>10)&&s.cars.every(o=>dist(o,n)>4))
  if(!spots.length)return false
  spots.sort((a,b)=>dist(a,p)-dist(b,p))
  const n=spots[Math.floor(Math.random()*Math.min(7,spots.length))]
  const swat=p.heat>=4
  const c={id:world.seq++,target:p.id,x:n.x,z:n.z,a:bearing(n,p),hp:swat?185:88,swat,gun:swat?3:0,cd:1.5,hit:0,flash:0,walk:0,path:0,motor:true,v:8,stalled:0}
  s.police.push(c)
  return true
}
export function sees(c,p,s){
  const d=dist(c,p)
  if(c.dead||d>(c.swat?49:42)||p.down>0)return false
  return (d<9||Math.abs(turn(c.a,bearing(c,p)))<1.37)&&visible(s,c,p)
}
function leaveCar(c){
  c.parked={x:c.x,z:c.z,a:c.a};c.motor=false;c.v=0;c.path=0
  for(const k of [1,-1]){const x=c.x+k*1.65*cos(c.a),z=c.z+k*1.65*sin(c.a);if(free(x,z,.42)){c.x=x;c.z=z;break}}
}
function follow(c,p,s,dt){
  const visible=sees(c,p,s),d=dist(c,p),l=inside(p)
  let goal=visible?p:p.last
  if(c.motor&&visible&&p.car>=0&&d>10){
    const lead=Math.min(9,Math.max(0,s.cars[p.car].v*.45))
    const aim={x:p.x+sin(p.a)*lead,z:p.z-cos(p.a)*lead}
    if(free(aim.x,aim.z,2)&&clear(c,aim,1.98))goal=aim
  }
  if(l&&c.motor&&dist(l,goal)<11)goal={x:l.x,z:l.z+l.sz*11}
  if(c.motor&&((p.car<0&&dist(c,goal)<10)||c.stalled>1.8))leaveCar(c)
  if(!c.motor&&p.car>=0&&c.parked&&d>14&&dist(c,c.parked)<32){
    goal=c.parked
    if(dist(c,goal)<2.5){Object.assign(c,c.parked);c.motor=true;c.parked=null;c.path=0;return}
  }
  c.path-=dt
  if(!c.goal||c.path<=0||dist(c,c.goal)<1.7){
    c.goal=route(c,goal);c.path=c.motor&&visible?.15:.58
  }
  const a=bearing(c,c.goal),stop=dist(c,goal)<(c.motor?3.3:visible?6:1.65)
  if(!stop)c.a+=clamp(turn(c.a,a),-dt*(c.motor?3.3:7),dt*(c.motor?3.3:7))
  else if(visible)c.a=bearing(c,p)
  else c.a+=dt*1.2
  const speed=c.motor?(c.swat?24:18+.8*p.heat):c.swat?6.05:4.8
  const target=stop?0:speed*clamp(1-Math.abs(turn(c.a,a))*.73,.07,1)
  c.v+=clamp(target-c.v,-dt*32,dt*(c.motor?12:24))
  c.walk=c.motor?0:Math.min(1,c.v/3)
  const x=c.x,z=c.z
  const collision=slide(c,sin(c.a)*c.v*dt,-cos(c.a)*c.v*dt,c.motor?1.96:.38)
  if(collision){c.path=0;c.v*=.85}
  if(!stop&&dist(c,{x,z})<.1*dt)c.stalled+=dt
  else c.stalled=0
  for(const o of s.police)if(c!==o&&dist(c,o)<(c.motor?3.2:1.18))slide(c,(c.x-o.x)*dt*3,(c.z-o.z)*dt*3,c.motor?1.96:.38)
}
export function pursue(world,dt){
  const s=world.s,wanted=s.players.filter(p=>p.heat&&p.down<=0)
  for(const p of s.players){
    if(p.down>0||p.heat||!checkRecord(p,s))continue
    if(s.police.some(c=>sees(c,p,s))){
      world.alert(p,p.red)
      world.note('Recognized · Pursuit resumed',p.id)
      wanted.push(p)
    }
  }
  for(const p of wanted){
    const spotted=s.police.some(c=>sees(c,p,s))
    if(spotted){
      if(!p.seen&&p.lost>=1.8&&p.tracked){
        p.heat=Math.min(5,p.heat+1);world.note('Spotted again! '+p.heat+' stars',p.id)
      }
      remember(p,s)
      p.tracked=true;p.lost=0;p.wanted=cooldown(p.heat);p.last={x:p.x,z:p.z}
    }else{
      p.lost+=dt;p.wanted-=dt
      if(p.wanted<=0){
        p.heat--;p.wanted=p.heat?cooldown(p.heat):0
        if(!p.heat){p.tracked=false;p.seen=false;checkRecord(p,s);world.note(p.red?'Escaped · Still on file':'Police evaded',p.id);continue}
      }
    }
    p.seen=spotted;checkRecord(p,s);p.next-=dt
    if(p.next<=0&&s.police.length<21&&s.police.filter(c=>c.target===p.id).length<[0,2,3,4,6,8][p.heat]){
      p.next=dispatch(world,p)?intervals[p.heat]:.75
    }
  }
  for(const c of s.police){
    if(c.dead)continue
    if(c.b!=null&&c.target<0){
      const suspect=wanted.find(q=>q.heat&&sees(c,q,s))
      if(suspect)c.target=suspect.id
      else{c.t=(c.t+dt*.045)%4;sidewalk(c);c.hit-=dt;continue}
    }
    const p=wanted.find(q=>q.id===c.target&&q.heat)
    if(!p||dist(c,p)>168){c.dead=1;continue}
    c.cd-=dt;c.hit-=dt;c.flash-=dt
    follow(c,p,s,dt)
    const d=dist(c,p)
    if(c.cd<=0&&d<(c.motor?12:c.swat?30:21)&&sees(c,p,s)){
      c.cd=(c.swat?.85:1.48)+Math.random()*.62;c.flash=.14
      const hit=Math.random()<clamp(1.08-d*.032,.34,.94)
      world.event({type:'shot',gun:c.gun,x:c.x,z:c.z,tx:p.x+(hit?0:1.3),tz:p.z,id:-1,hit})
      if(c.motor&&p.car>=0&&d<5)s.cars[p.car].v*=.78
      if(hit)world.damage(p,(c.swat?13:9)*(p.car>=0?.48:1))
    }
  }
  s.police=s.police.filter(c=>!c.dead)
}
