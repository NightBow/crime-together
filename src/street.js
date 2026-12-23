import {dist,bearing,clamp,slide,sin,cos,free,locations,shops,blocks,clear} from './city.js'

export function sidewalk(n){
  const {x,z}=blocks[n.b],s=16.8,t=n.t%4,a=Math.floor(t),f=t-a
  n.x=x+s*[-1+f*2,1,1-f*2,-1][a];n.z=z+s*[-1,-1+f*2,1,1-f*2][a]
  n.a=[Math.PI/2,Math.PI,-Math.PI/2,0][a]+(n.dir<0?Math.PI:0)
}
export function populate(world){
  const s=world.s
  for(const l of locations)if(shops.includes(l.kind)||l.bank){
    s.people.push({staff:l.site,x:l.x+(l.kind==='jewel'?4.8:0),z:l.z-l.sz*6.25,a:l.sz===1?Math.PI:0,dead:0,panic:0})
  }
  world.beats=[1,6,8,11,14].map(b=>({b,wait:0}))
  for(let i=0;i<10;i++){
    const k=i%5,r=1.65,x=50*(k-2),other=x+(k<2?100:-100),sign=Math.sign(other-x)
    const left=Math.min(x,other)+r,right=Math.max(x,other)-r
    const z=i<5?-100:0
    const route=[{x:left,z:z+r},{x:right,z:z+r},{x:right,z:z+100-r},{x:left,z:z+100-r}]
    const n=i<5?(sign>0?0:2):(sign>0?3:1),m=route[n],goal=route[(n+1)%4],a=bearing(m,goal)
    const d=16+((i*29)%68)
    s.cars.push({x:m.x+d*sin(a),z:m.z-d*cos(a),a,v:5,uid:'traffic'+i,type:i%5,traffic:true,route,leg:(n+1)%4,owner:-1,driver:-1})
  }
  for(const c of s.cars)c.origin={...c}
  pedestrians(world,0)
}
export function pedestrians(world,dt){
  const s=world.s
  for(const n of s.people){
    if(n.dead>0){
      n.dead=Math.max(0,n.dead-dt)
      if(n.staff!=null)s.jobs[n.staff].staff=n.dead
      continue
    }
    if(n.staff!=null)continue
    n.panic=Math.max(0,n.panic-dt)
    if(n.driver){
      if(n.panic>0)slide(n,3.5*dt*sin(n.a),-3.5*dt*cos(n.a),.38)
      continue
    }
    n.t=(n.t+4+dt*n.dir*(n.panic>0?4.7:1.35)/33.6)%4;sidewalk(n)
  }
  for(const beat of world.beats){
    if(s.police.some(c=>c.b===beat.b))continue
    if((beat.wait-=dt)>0)continue
    const c={id:world.seq++,b:beat.b,t:(beat.b*.705)%4,dir:1,target:-1,hp:88,gun:0,walk:.5,cd:1.2,flash:0,hit:0,path:0,v:0,stalled:0}
    sidewalk(c)
    if(s.time&&s.players.some(p=>dist(p,c)<95))continue
    s.police.push(c);beat.wait=42
  }
}
export function eject(s,c){
  for(const k of [1.85,-1.85]){
    const x=c.x+k*cos(c.a),z=c.z+k*sin(c.a)
    if(!free(x,z,.4))continue
    const n={x,z,a:c.a+Math.sign(k)*Math.PI/2,panic:3.2,dead:0,driver:true}
    const former=s.people.find(o=>o.driver&&!o.panic&&!o.dead&&s.players.every(p=>dist(p,o)>66))
    if(former)Object.assign(former,n)
    else s.people.push(n)
    break
  }
}
export function traffic(world,dt){
  const s=world.s
  for(const c of s.cars){
    if(c.sold&&c.origin&&(c.sold-=dt)<=0){
      const q=c.origin
      if(s.players.every(p=>dist(q,p)>42)&&s.cars.every(v=>v.sold||dist(q,v)>4))
        Object.assign(c,q,{uid:'new'+world.seq++,sold:0,stolen:false})
      else c.sold=5
    }
    if(!c.traffic||c.sold)continue
    let goal=c.route[c.leg]
    if(dist(c,goal)<.35){c.leg=(c.leg+1)%4;goal=c.route[c.leg]}
    c.a=bearing(c,goal)
    const front={x:c.x+3.6*sin(c.a),z:c.z-3.6*cos(c.a)}
    const blocked=s.cars.some(v=>v!==c&&!v.sold&&dist(front,v)<2.6&&dist(front,v)<dist(c,v))||
      s.players.some(p=>p.car<0&&dist(p,front)<2.5&&clear(p,c))
    c.v+=clamp((blocked?0:6+c.type*.8)-c.v,-dt*23,dt*4)
    c.x+=sin(c.a)*dt*c.v;c.z-=cos(c.a)*dt*c.v
  }
}
export function fall(s,t,cop){
  let x=t.x,z=t.z
  if(t.motor||t.traffic)for(const k of [1.7,-1.7]){
    const u=x+k*cos(t.a),v=z+k*sin(t.a)
    if(free(u,v,.4)){x=u;z=v;break}
  }
  s.bodies.push({x,z,a:t.a,cop,swat:t.swat,life:40})
  if(s.bodies.length>48)s.bodies.shift()
}
export function leaveCruiser(world,c){
  const v=c.motor?c:c.parked
  if(!v)return
  const car={x:v.x,z:v.z,a:v.a,type:c.swat?1:0,swat:c.swat,badge:true,driver:-1,owner:-1,uid:'badge'+world.seq++,v:0}
  const s=world.s,i=s.cars.findIndex(o=>o.badge&&o.sold)
  if(i>=0)s.cars[i]=car
  else s.cars.push(car)
}
