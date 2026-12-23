export const TAU=Math.PI*2, {sin,cos,hypot,atan2}=Math
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const turn=(a,b)=>atan2(sin(b-a),cos(b-a))
export const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export const bearing=(a,b)=>atan2(b.x-a.x,a.z-b.z)
export const LIMIT=350
export const roads=[-100,-50,0,50,100], blocks=[], buildings=[], locations=[], cars=[], parks=[], strips=[], solids=[], outskirts=[]
export const rides=[
  {name:'Viper GT',speed:22,acc:10.1,turn:2.04,brake:5.2,grip:.63,price:3600,color:0xff5921,desc:'Street racer'},
  {name:'Bulldog 4×4',speed:17,acc:8,turn:1.78,brake:4.6,grip:1,price:1900,color:0x21c5b8,desc:'Full speed off road'},
  {name:'Comet',speed:15,acc:7.6,turn:2.52,brake:4.9,grip:.69,price:0,color:0xffcf4c,desc:'Nimble compact'},
  {name:'Zenith RS',speed:26,acc:12.5,turn:2.24,brake:6,grip:.55,price:7500,color:0x9354f4,desc:'Highway performance'},
  {name:'Rally X',speed:21,acc:13.2,turn:2.65,brake:5.6,grip:.97,price:5900,color:0xd5ea4e,desc:'Fast on dirt and bends'}
]
export const guns=[
  {name:'Pistol',icon:'pistol',rounds:12,delay:.27,reload:1.05,damage:42,range:52,price:0,desc:'Standard sidearm'},
  {name:'SMG',icon:'smg',rounds:32,delay:.09,reload:1.65,damage:24,range:40,price:1150,desc:'Rapid fire'},
  {name:'Shotgun',icon:'shotgun',rounds:6,delay:.72,reload:1.72,damage:115,range:22,price:1800,desc:'Close range'},
  {name:'Rifle',icon:'rifle',rounds:25,delay:.15,reload:1.55,damage:62,range:86,price:3100,desc:'Long range automatic'},
  {name:'Grenades',icon:'grenade',rounds:3,delay:.95,reload:0,damage:230,range:21,price:450,desc:'Pack of 3 · blast radius 8 m'},
  {name:'Smoke',icon:'smoke',rounds:3,delay:1.05,reload:0,range:9,price:300,desc:'Pack of 3 · hides you for 9s'},
  {name:'Fists',icon:'fist',rounds:0,delay:.43,reload:0,damage:38,range:2.15,price:0,desc:'Empty hands'}
]
export const colors=[0x04b8b5,0xff6030,0xf1bc34,0xae8aff]
export const names=['PALM MOTEL','SURF CLUB','NEON DINER','ARCADE','BAY CO.','MARINA','OASIS','VINYL','SUSHI','DELI']
export const homes=[
  {name:'Palm Court',price:0,hp:100},
  {name:'Marina Loft',price:6200,hp:125},
  {name:'Sunset Villa',price:14000,hp:155}
]
export function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const rand=rng(212)
// Curves sampled as short connected road segments. The same centerlines drive the map and pursuit navigation.
function route(width,points){
  for(let i=1;i<points.length;i++){
    const [ax,az]=points[i-1],[bx,bz]=points[i],len=hypot(bx-ax,bz-az)
    strips.push({ax,az,bx,bz,len,width,x:(ax+bx)/2,z:(az+bz)/2,a:atan2(bx-ax,bz-az)})
  }
}
const ring=[[-308,-72],[-288,-143],[-232,-222],[-151,-278],[-66,-303],[15,-293],[89,-310],[171,-279],[249,-232],[297,-163],[317,-73],[293,10],[310,94],[283,172],[219,241],[156,284],[64,302],[-25,281],[-116,310],[-205,268],[-262,185],[-318,98],[-294,14],[-308,-72]]
function curve(points){
  const out=[points[0]]
  for(let i=1;i<points.length-1;i++){
    const [ax,az]=points[i-1],[bx,bz]=points[i],[cx,cz]=points[i+1]
    for(let k=0;k<=5;k++){
      const t=k/5,u=1-t
      out.push([bx+.28*((ax-bx)*u*u+(cx-bx)*t*t),bz+.28*((az-bz)*u*u+(cz-bz)*t*t)])
    }
  }
  out.push(points.at(-1));return out
}
route(19,curve(ring))
for(const line of [
 [[-100,-100],[-146,-144],[-162,-217],[-151,-278]],
 [[0,-100],[0,-150],[35,-218],[15,-293]],
 [[100,-100],[167,-133],[180,-202],[249,-232]],
 [[-100,0],[-167,0],[-237,-28],[-294,14]],
 [[100,0],[155,0],[216,32],[293,10]],
 [[-100,100],[-145,127],[-228,106],[-262,185]],
 [[0,100],[0,166],[-46,217],[-25,281]],
 [[100,100],[146,149],[145,221],[156,284]],
 [[-288,-143],[-201,-110],[-167,0],[-145,127],[-116,192],[-205,268]],
 [[297,-163],[245,-84],[216,32],[185,102],[219,241]],
 [[-232,-222],[-162,-217],[-80,-174],[0,-150],[100,-190],[180,-202]],
 [[-318,98],[-228,106],[-193,194],[-46,217],[46,196],[145,221],[283,172]],
 [[-50,-100],[-74,-133],[-146,-144],[-201,-110],[-237,-28],[-318,98]],
 [[50,100],[65,150],[146,149],[185,102],[242,87],[310,94]],
 [[-100,50],[-142,68],[-228,106]],[[100,-50],[155,-50],[245,-84]],
 [[-116,310],[-116,192],[-46,217]],[[89,-310],[100,-190],[50,-100]]
])route(14,curve(line))
export function stripDistance(x,z,s){
  const k=clamp(((x-s.ax)*(s.bx-s.ax)+(z-s.az)*(s.bz-s.az))/(s.len*s.len),0,1)
  return hypot(x-s.ax-(s.bx-s.ax)*k,z-s.az-(s.bz-s.az)*k)
}
export function onRoad(x,z,pad=0){
  if(Math.max(Math.abs(x),Math.abs(z))<108)return roads.some(n=>Math.abs(x-n)<6.8+pad||Math.abs(z-n)<6.8+pad)
  return strips.some(s=>Math.abs(x-s.x)<s.len*.5+s.width*.5+pad&&Math.abs(z-s.z)<s.len*.5+s.width*.5+pad&&stripDistance(x,z,s)<s.width*.5+pad)
}
const addresses=[
 [-17.25,-17.25,'bank'],[17.25,-17.25,'jewel'],[-67.25,-67.25,'jewel'],[82.75,32.75,'bank'],
 [-32.75,17.25,'threads'],[67.25,-17.25,'repair'],
 [32.75,-17.25,'arms'],[-17.25,17.25,'dealer'],[17.25,17.25,'home',0],
 [-156,-25,'home',1,1],[172,248,'home',2,1],
 [-65,191,'bank',0,1],[218,-54,'jewel',0,-1],[64,-195,'arms',0,1],[-197,133,'dealer',0,-1]
]
export const kinds={
 threads:{title:'Thread Club',icon:'shirt',symbol:'T',color:'#cb9bff'},
 repair:{title:'Bay Customs',icon:'wrench',symbol:'R',color:'#82f08b'},
 atm:{title:'ATM',icon:'cash',symbol:'A',color:'#a8ef65'},
 bank:{title:'Palm Bank',icon:'bank',symbol:'$',color:'#ffce50'},
 jewel:{title:'Luxe Jewelers',icon:'gem',symbol:'◆',color:'#ff92d3'},
 arms:{title:'Gun Works',icon:'pistol',symbol:'G',color:'#ff8054'},
 dealer:{title:'Coast Motors',icon:'car',symbol:'C',color:'#7dcfff'},
 home:{title:'Home',icon:'home',symbol:'H',color:'#54f1d4'}
}
function solid(x,z,w,d,low=false){solids.push({x,z,w,d,low})}
function structure(x,z,sx,sz,addr){
  const site=addr?locations.length:-1
  const kind=addr?.[2],home=addr?.[3]||0
  const b={x,z,sx,sz,site,w:14.9,d:14.9,h:addr?(kind==='home'?6+home*3:kind==='bank'?10:7):5+Math.floor(rand()*4)*3,tint:Math.floor(rand()*8),name:names[Math.floor(rand()*names.length)],tower:rand()>.62&&Math.abs(x)+Math.abs(z)>55&&!addr}
  buildings.push(b)
  if(!addr){solid(x,z,b.w,b.d);return}
  const l={...kinds[kind],x,z,sz,kind,home,site,bank:kind==='bank',door:{x,z:z+sz*7.4},terminal:{x,z:z-sz*3.8},garage:{x:x+4.6,z:z+sz*9},bay:{x:x+4.6,z:z+sz*12.4},cases:[]}
  if(kind==='home'){l.title=homes[home].name;homes[home].loc=l}
  if(kind==='repair'){l.bay={x,z:z+sz*13};l.pad={...l.bay}}
  if(kind==='jewel')l.terminal={x:x+4.8,z:z-4.4*sz}
  locations.push(l)
  solid(x,z-sz*7.24,14.9,.42)
  for(let k of [-1,1]){
    solid(x+k*7.24,z,.42,14.9)
    solid(x+k*4.65,z+sz*7.24,5.6,.42)
  }
  if(kind==='home'){
    solid(x-4.46,z+sz*4.97,4.06,1.97,true)
    solid(x+4.72,z+sz*4.66,3.37,3.26,true)
  }
  if(kind==='jewel'){
    for(const [u,v] of [[-3,1.7],[3,1.7],[0,-3.3]]){
      const c={x:x+u,z:z+sz*v}
      l.cases.push(c);solid(c.x,c.z,3.45,1.36,true)
    }
    solid(x+4.8,z-sz*5.15,3.25,1.1,true)
  }else{
    solid(x,z-sz*4.95,kind==='dealer'?3.3:5.6,1.65,true)
    if(kind==='bank')for(let k of [-1,1])solid(x+k*4.5,z,4,1.4,true)
    if(kind==='dealer')solid(x-4,z,2.3,4.7,true)
  }
}
for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const x=roads[i]+25,z=roads[j]+25,park=(x===-75&&z===25)||(x===25&&z===-75)||(x===75&&z===75)
  blocks.push({x,z,park})
  if(park){parks.push({x,z});continue}
  for(let sx of [-1,1])for(let sz of [-1,1]){
    const bx=x+sx*7.75,bz=z+sz*7.75
    structure(bx,bz,sx,sz,addresses.find(a=>a[0]===bx&&a[1]===bz))
  }
}
for(let a of addresses.filter(a=>a.length===5))structure(a[0],a[1],1,a[4],a)
// Low-rise outer neighborhoods interspersed with long stretches of beach and parkland.
for(let i=0;i<2200&&outskirts.length<135;i++){
  const x=rand()*642-321,z=rand()*642-321,w=12+rand()*12,d=10+rand()*10
  if(Math.max(Math.abs(x),Math.abs(z))<130||onRoad(x,z,hypot(w,d)*.5+3)||!onRoad(x,z,46))continue
  if(solids.some(o=>Math.abs(x-o.x)<(w+o.w)*.5+10&&Math.abs(z-o.z)<(d+o.d)*.5+10))continue
  const h=4+Math.floor(rand()*4)*3
  outskirts.push({x,z,w,d,h,tint:Math.floor(rand()*8)});solid(x,z,w,d)
}
for(const l of locations.filter(o=>o.bank||o.kind==='dealer')){
  const pos={x:l.x-4.4,z:l.z+l.sz*8.4}
  locations.push({...kinds.atm,...pos,door:pos,kind:'atm',site:locations.length,sz:l.sz})
}
export const shops=['arms','dealer','jewel','threads','repair']
export const rear=c=>({x:c.x-sin(c.a)*2.7,z:c.z+cos(c.a)*2.7})
export const valueOfCar=c=>[1600,1250,900,2400,1950][c.type]
export function parkCar(x,z,a,type){cars.push({x,z,a,type,v:0,driver:-1,owner:-1})}
parkCar(5.1,15,0,0);parkCar(-5,23,Math.PI,1);parkCar(-5,13,Math.PI,2)
for(const n of roads)for(let sign of [-1,1]){
  parkCar(n+sign*5,sign*66,sign>0?0:Math.PI,Math.floor(rand()*3))
  if(n!==0)parkCar(sign*22,n+sign*5,sign*Math.PI/2,Math.floor(rand()*3))
}
for(const s of strips)if(s.len>17&&rand()<.27&&cars.every(c=>dist(c,s)>17)&&locations.every(l=>dist(l,s)>20))parkCar(s.x+cos(s.a)*5,s.z-sin(s.a)*5,Math.PI-s.a,Math.floor(rand()*3))

// Spatial bins keep short line-of-sight and movement checks local.
const bins=new Map()
const cell=v=>Math.floor(v/32)
for(const b of solids)for(let i=cell(b.x-b.w/2);i<=cell(b.x+b.w/2);i++)for(let j=cell(b.z-b.d/2);j<=cell(b.z+b.d/2);j++){
  const key=i*64+j
  if(!bins.has(key))bins.set(key,[])
  bins.get(key).push(b)
}
const none=[]
export function wall(x,z,dx,dz,limit,margin=0){
  let t=limit
  const x2=x+dx*limit,z2=z+dz*limit
  for(let i=cell(Math.min(x,x2)-margin);i<=cell(Math.max(x,x2)+margin);i++)
  for(let j=cell(Math.min(z,z2)-margin);j<=cell(Math.max(z,z2)+margin);j++)
  for(const b of bins.get(i*64+j)||none){
    if(b.low&&margin<.39)continue
    const u=b.x-x,v=b.z-z,w=b.w/2+margin,d=b.d/2+margin
    if(Math.abs(u)>w+t||Math.abs(v)>d+t)continue
    const ax=(u-w)/(dx||1e-8),bx=(u+w)/(dx||1e-8)
    const az=(v-d)/(dz||1e-8),bz=(v+d)/(dz||1e-8)
    const near=Math.max(Math.min(ax,bx),Math.min(az,bz)),far=Math.min(Math.max(ax,bx),Math.max(az,bz))
    if(far>=0&&near<=far&&near<t)t=Math.max(0,near)
  }
  return t
}
export function clear(p,q,r=0){
  const d=dist(p,q)||.001
  return wall(p.x,p.z,(q.x-p.x)/d,(q.z-p.z)/d,d,r)>=d-.01
}
export function free(x,z,r){
  if(Math.max(Math.abs(x),Math.abs(z))>LIMIT-r)return false
  for(let i=cell(x-r);i<=cell(x+r);i++)for(let j=cell(z-r);j<=cell(z+r);j++)
    for(const b of bins.get(i*64+j)||none)if(Math.abs(b.x-x)<b.w/2+r&&Math.abs(b.z-z)<b.d/2+r)return false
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
export function inside(p){return locations.find(l=>l.kind!=='atm'&&Math.abs(p.x-l.x)<7&&Math.abs(p.z-l.z)<6.98)}
export function nearest(s,p){
  if(p.car>=0){
    const c=s.cars[p.car],shop=locations.find(l=>l.kind==='repair'&&dist(c,l.bay)<5.5)
    if(shop&&c.driver===p.id&&c.stolen&&c.owner<0&&Math.abs(c.v)<1.7&&s.jobs[shop.site].staff<=0)
      return {kind:'sell',index:shop.site,text:'Sell car · $'+valueOfCar(c)}
    return {text:'Exit car',kind:'exit'}
  }
  const l=inside(p)
  if(l){
    const index=l.site,job=s.jobs[index]
    if(job.cool>0)return {text:'Closed · '+Math.ceil(job.cool)+'s',kind:'info'}
    const off=job.staff>0?'Staff away · '+Math.ceil(job.staff)+'s':''
    if(l.kind==='jewel'){
      if(dist(p,l.terminal)<2.25)return off?{kind:'info',text:off}:{kind:'jewel',index,text:'Buy diamonds'}
      let n=-1,best=2.85
      l.cases.forEach((c,k)=>{const d=dist(p,c);if(d<best&&!(job.mask&(1<<k))){n=k;best=d}})
      if(n!==-1)return {kind:'smash',index,n,text:'Smash glass · $800'}
      return {kind:'info',text:'Move to a lit display case'}
    }
    if(l.bank&&job.owner>=0)return {kind:'info',text:job.owner===p.id?'Opening vault…':'Guard the vault'}
    if(l.kind==='home'&&Math.abs(p.x-l.x)<4&&Math.abs(p.z-l.z)<4.2)return {kind:'home',index,text:'Home · Wardrobe & gear'}
    if(l.kind==='repair')return {kind:'info',text:off||'Park a stolen car in the green bay'}
    if(off&&!l.bank)return {kind:'info',text:off}
    if(dist(p,l.terminal)<3.2)return {kind:l.kind,index,text:({bank:'Open vault · $5,000',arms:'Buy equipment',dealer:'Shop cars',home:'Manage homes',threads:'Buy outfits & masks'})[l.kind]}
    return {kind:'info',text:l.bank?'Approach the vault':'Go to the counter'}
  }
  const atm=locations.find(l=>l.kind==='atm'&&dist(p,l)<2.15&&clear(p,l))
  if(atm){const j=s.jobs[atm.site];return j.cool?{kind:'info',text:'Empty · '+Math.ceil(j.cool)+'s'}:{kind:'atm',index:atm.site,text:'Rob ATM · $450'}}
  let best=3.65,car=null
  s.cars.forEach((c,i)=>{let d=dist(c,p);if(!c.sold&&d<best&&Math.abs(c.v)<(c.traffic?10:5)&&clear(c,p)){car=i;best=d}})
  for(const home of homes){
    const d=dist(p,home.loc.garage)
    if(d<2.65&&d<best&&clear(p,home.loc.garage))return {kind:'garage',index:home.loc.site,text:p.houses.includes(home.loc.home)?'Open garage':'View home'}
  }
  if(car!==null){
    const c=s.cars[car]
    if(!c.traffic&&c.driver<0&&dist(p,rear(c))<1.75)return {kind:'trunk',index:car,text:'Open trunk'}
    const name=c.badge?'Patrol car':rides[c.type].name
    return {text:(c.driver>=0?'Ride in ':c.owner<0&&!c.stolen?'Steal ':'Drive ')+name,kind:'car',index:car}
  }
  const door=locations.find(o=>dist(o.door,p)<3.5)
  return door?{kind:'info',text:'Walk inside · '+door.title}:null
}
export const empty=()=>({x:0,y:0,a:0,fire:false,run:false,act:false,reload:false,select:-1,order:null})
export function sanitize(raw={}){
  const num=v=>Number.isFinite(v)?v:0
  const order=raw.order&&Number.isInteger(raw.order.item)&&['arms','dealer','home','garage','ammo','trunk','threads','jewel','locker','pack','sell'].includes(raw.order.kind)?{kind:raw.order.kind,item:raw.order.item}:null
  return {x:clamp(num(raw.x),-1,1),y:clamp(num(raw.y),-1,1),a:num(raw.a)%TAU,fire:!!raw.fire,run:!!raw.run,act:!!raw.act,reload:!!raw.reload,select:[0,1,2,3,4,5,6,7].includes(raw.select)?raw.select:-1,order}
}
export function drive(s,p,i,dt){
  if(p.down>0)return
  p.look=i.a
  if(p.car>=0){
    const c=s.cars[p.car],ride=rides[c.type]
    if(c.driver!==p.id){p.x=c.x;p.z=c.z;p.a=c.a;p.walk=0;return}
    const speed=ride.speed*(onRoad(c.x,c.z)?1:ride.grip)
    c.v+=i.y*ride.acc*dt*(c.v*i.y<0?2.4:1)
    if(c.v>speed)c.v=Math.max(speed,c.v-dt*22)
    c.v=Math.max(-7,c.v)
    if(Math.abs(i.y)<.08)c.v*=Math.exp(-1.1*dt)
    if(i.run)c.v*=Math.exp(-ride.brake*dt)
    c.a+=i.x*ride.turn*dt*clamp(c.v*.29,-1,1)*(1-.38*Math.abs(c.v)/ride.speed)
    const x=c.x,z=c.z
    if(slide(c,sin(c.a)*c.v*dt,-cos(c.a)*c.v*dt,1.96)||s.cars.some(q=>!q.sold&&q!==c&&dist(c,q)<3.1&&dist(c,q)<hypot(x-q.x,z-q.z))){
      c.x=x;c.z=z;c.v*=-.22
    }
    p.x=c.x;p.z=c.z;p.a=c.a;p.walk=0
  }else{
    p.a=i.a
    const m=hypot(i.x,i.y),speed=(i.fire?4:i.run?9:6.2)*dt/Math.max(m,1)
    p.walk=Math.min(1,m)*(i.run?1.45:1)
    let ox=p.x,oz=p.z
    slide(p,(sin(i.a)*i.y+cos(i.a)*i.x)*speed,(-cos(i.a)*i.y+sin(i.a)*i.x)*speed,.4)
    for(const c of s.cars){
      if(c.sold||Math.abs(p.x-c.x)>3||Math.abs(p.z-c.z)>3)continue
      const dx=p.x-c.x,dz=p.z-c.z,l=clamp(dx*sin(c.a)-dz*cos(c.a),-1.28,1.28)
      const u=dx-l*sin(c.a),v=dz+l*cos(c.a),d=hypot(u,v)
      if(d<1.32){
        const x=p.x+u*(1.32-d)/(d||1),z=p.z+v*(1.32-d)/(d||1)
        if(free(x,z,.4)){p.x=x;p.z=z}else{p.x=ox;p.z=oz}
      }
    }
  }
}
