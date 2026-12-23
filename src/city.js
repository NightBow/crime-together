export const TAU=Math.PI*2, {sin,cos,hypot,atan2}=Math
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const turn=(a,b)=>atan2(sin(b-a),cos(b-a))
export const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export const roads=[-100,-50,0,50,100], blocks=[], buildings=[], locations=[], cars=[], parks=[]
export const rides=[
  {name:'Viper GT',speed:33,acc:16,color:0xff5921},
  {name:'Bulldog 4×4',speed:23,acc:12,color:0x21c5b8},
  {name:'Comet',speed:29,acc:19,color:0xffcf4c}
]
export const guns=[
  {name:'Pistol',rounds:12,delay:.27,reload:1.05,damage:42,range:52},
  {name:'SMG',rounds:32,delay:.09,reload:1.65,damage:24,range:40},
  {name:'Shotgun',rounds:6,delay:.72,reload:1.72,damage:115,range:22}
]
export const colors=[0x04b8b5,0xff6030,0xf1bc34,0xae8aff]
export const names=['PALM MOTEL','SURF CLUB','NEON DINER','ARCADE','BAY CO.','MARINA','OASIS','VINYL','SUSHI','DELI']
export function rng(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
const rand=rng(212)
for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const x=roads[i]+25,z=roads[j]+25, park=(x===-75&&z===25)||(x===25&&z===-75)||(x===75&&z===75)
  const k=blocks.length
  blocks.push({x,z,park})
  if(park){parks.push({x,z}); continue}
  for(let sx of [-1,1])for(let sz of [-1,1]){
    const bx=x+sx*7.75,bz=z+sz*7.75
    let site=-1
    if(bx===-17.25&&bz===-17.25 || bx===82.75&&bz===32.75) site=0
    if(bx===17.25&&bz===-17.25 || bx===-67.25&&bz===-67.25) site=1
    const w=14.9,d=14.9,h=site===0?10:site===1?7:5+Math.floor(rand()*4)*3
    const b={x:bx,z:bz,w,d,h,sz,sx,site,tint:Math.floor(rand()*8),name:names[Math.floor(rand()*names.length)],tower:rand()>.62&&Math.abs(bx)+Math.abs(bz)>55}
    buildings.push(b)
    if(site>=0)locations.push({x:bx,z:bz+sz*9.65,bank:site===0,title:site?'Luxe Jewelers':'Palm Bank',worth:site?2400:5000,duration:site?4:7})
  }
}
function parkCar(x,z,a,type){cars.push({x,z,a,type,v:0,driver:-1})}
parkCar(5.1,15,0,0);parkCar(-5,23,Math.PI,1);parkCar(-5,13,Math.PI,2)
for(const n of roads)for(let sign of [-1,1]){
  parkCar(n+sign*5,sign*66,sign>0?0:Math.PI,Math.floor(rand()*3))
  parkCar(sign*22,n+sign*5,sign*Math.PI/2,Math.floor(rand()*3))
}
// Slab intersection in the street plane, used for sight, bullets and chase camera.
export function wall(x,z,dx,dz,limit,margin=0){
  let t=limit
  for(let b of buildings){
    const u=b.x-x,v=b.z-z,w=b.w/2+margin,d=b.d/2+margin
    if(Math.abs(u)>w+t||Math.abs(v)>d+t)continue
    const ax=(u-w)/(dx||1e-8), bx=(u+w)/(dx||1e-8)
    const az=(v-d)/(dz||1e-8), bz=(v+d)/(dz||1e-8)
    const near=Math.max(Math.min(ax,bx),Math.min(az,bz)),far=Math.min(Math.max(ax,bx),Math.max(az,bz))
    if(far>=0&&near<=far&&near<t)t=Math.max(0,near)
  }
  return t
}
export function clear(p,q){
  const d=dist(p,q)||.001
  return wall(p.x,p.z,(q.x-p.x)/d,(q.z-p.z)/d,d)>=d-.01
}
export function free(x,z,r){
  if(Math.max(Math.abs(x),Math.abs(z))>110-r)return false
  for(const b of buildings) if(Math.abs(b.x-x)<b.w/2+r&&Math.abs(b.z-z)<b.d/2+r)return false
  return true
}
export function slide(o,x,z,r){
  let hit=false
  if(free(o.x+x,o.z,r))o.x+=x
  else hit=true
  if(free(o.x,o.z+z,r))o.z+=z
  else hit=true
  return hit
}
export function nearest(s,p){
  if(p.car>=0)return {text:'Exit car',kind:'exit'}
  let index=locations.findIndex(l=>dist(p,l)<3.65&&clear(p,l))
  if(index>=0){
    const l=locations[index],job=s.jobs[index]
    if(job.cool>0)return {text:'Closed · '+Math.ceil(job.cool)+'s',kind:'closed'}
    if(job.owner>=0)return {text:job.owner===p.id?'Grabbing cash':'Guard your crew',kind:'busy'}
    return {text:'Rob '+l.title,kind:'job',index}
  }
  let best=3.65,car=null
  s.cars.forEach((c,i)=>{let d=dist(c,p);if(d<best&&Math.abs(c.v)<5&&clear(c,p)){car=i;best=d}})
  return car===null?null:{text:(s.cars[car].driver<0?'Drive ':'Ride in ')+rides[s.cars[car].type].name,kind:'car',index:car}
}
export const empty=()=>({x:0,y:0,a:0,fire:false,run:false,act:false,reload:false,select:-1})
export function sanitize(raw={}){
  const num=v=>Number.isFinite(v)?v:0
  return {x:clamp(num(raw.x),-1,1),y:clamp(num(raw.y),-1,1),a:num(raw.a)%TAU,fire:!!raw.fire,run:!!raw.run,act:!!raw.act,reload:!!raw.reload,select:[0,1,2].includes(raw.select)?raw.select:-1}
}
export function drive(s,p,i,dt){
  if(p.down>0)return
  if(p.car>=0){
    const c=s.cars[p.car],ride=rides[c.type]
    if(c.driver!==p.id){p.x=c.x;p.z=c.z;p.a=c.a;p.walk=0;return}
    c.v=clamp(c.v+i.y*ride.acc*dt*(c.v*i.y<0?2.4:1),-11,ride.speed)
    if(Math.abs(i.y)<.08)c.v*=Math.exp(-1.55*dt)
    if(i.run)c.v*=Math.exp(-5*dt)
    const turnRate=c.type===1?1.85:c.type===2?2.45:2.1
    c.a+=i.x*turnRate*dt*clamp(c.v*.22,-1,1)*(1-.28*Math.abs(c.v)/ride.speed)
    const x=c.x,z=c.z
    if(slide(c,sin(c.a)*c.v*dt,-cos(c.a)*c.v*dt,1.85)||s.cars.some(q=>q!==c&&dist(c,q)<3.1&&dist(c,q)<hypot(x-q.x,z-q.z))){
      c.x=x;c.z=z;c.v*=-.27
    }
    p.x=c.x;p.z=c.z;p.a=c.a;p.walk=0
  }else{
    p.a=i.a
    const m=hypot(i.x,i.y),speed=(i.fire?4:i.run?9:6.2)*dt/Math.max(m,1)
    p.walk=Math.min(1,m)*(i.run?1.45:1)
    let ox=p.x,oz=p.z
    slide(p,(sin(i.a)*i.y+cos(i.a)*i.x)*speed,(-cos(i.a)*i.y+sin(i.a)*i.x)*speed,.4)
    for(const c of s.cars){
      if(Math.abs(p.x-c.x)>3||Math.abs(p.z-c.z)>3)continue
      const dx=p.x-c.x,dz=p.z-c.z,l=clamp(dx*sin(c.a)-dz*cos(c.a),-1.28,1.28)
      const u=dx-l*sin(c.a),v=dz+l*cos(c.a),d=hypot(u,v)
      if(d<1.32){
        const x=p.x+u*(1.32-d)/(d||1),z=p.z+v*(1.32-d)/(d||1)
        if(free(x,z,.4)){p.x=x;p.z=z}else{p.x=ox;p.z=oz}
      }
    }
  }
}

