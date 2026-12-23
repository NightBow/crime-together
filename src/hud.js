import {roads,blocks,locations,dist,clamp,nearest,guns,rides,colors,strips,outskirts,inside,LIMIT,bearing,turn,homes} from './city.js'
import {cooldown} from './pursuit.js'
import {clean} from './net.js'
import {icon} from './art.js'
export const $=q=>document.querySelector(q)
export const touch=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
if(touch)document.body.classList.add('touch')
for(let el of document.querySelectorAll('[data-icon]'))el.outerHTML=icon(el.dataset.icon)
const paint=(id,html)=>{const el=$(id);if(el._value!==html){el.innerHTML=html;el._value=html}}
const text=(id,t)=>{const el=$(id);if(el.textContent!==t)el.textContent=t}
const money=n=>'$'+n.toLocaleString('en-US')
const htmlColor=i=>'#'+colors[Number(i)].toString(16).padStart(6,'0')
let focus=-1
export function waypoint(i){focus=i}
export const destination=()=>focus
let base
function streets(){
  base=document.createElement('canvas');base.width=base.height=1800
  const c=base.getContext('2d')
  c.scale(2.5,2.5);c.translate(360,360)
  c.fillStyle='#ac955e';c.fillRect(-352,-352,704,704)
  c.fillStyle='#366653';c.fillRect(-331,-331,662,662)
  c.fillStyle='#506471';c.fillRect(-108,-108,216,216)
  c.fillStyle='#80918c'
  for(const b of outskirts)c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
  for(const b of blocks){c.fillStyle=b.park?'#399075':'#9ba6a1';c.fillRect(b.x-16,b.z-16,32,32)}
  c.strokeStyle='#243346';c.lineCap='round'
  for(let n of roads){
    c.lineWidth=13;c.beginPath();c.moveTo(n,-101);c.lineTo(n,101);c.moveTo(-101,n);c.lineTo(101,n);c.stroke()
  }
  for(const q of strips){
    c.lineWidth=q.width;c.beginPath();c.moveTo(q.ax,q.az);c.lineTo(q.bx,q.bz);c.stroke()
  }
  c.strokeStyle='#5d7585';c.lineWidth=1.7
  for(const q of strips){c.beginPath();c.moveTo(q.ax,q.az);c.lineTo(q.bx,q.bz);c.stroke()}
}
export function map(canvas,s,p,yaw,big=false){
  if(!base)streets()
  const c=canvas.getContext('2d'),size=canvas.width,mid=size/2,scale=big?size/736:size/(p.car>=0?212:138)
  const x=big?0:p.x,z=big?0:p.z,unit=big?2.02:2.54/scale
  c.save();c.fillStyle='#0a5365';c.fillRect(0,0,size,size)
  c.translate(mid-x*scale,mid-z*scale);c.scale(scale,scale);c.drawImage(base,-360,-360,720,720)
  const dot=(obj,rad,color)=>{
    c.fillStyle=color;c.beginPath();c.arc(obj.x,obj.z,rad*unit,0,Math.PI*2);c.fill()
  }
  if(!big)for(const car of s.cars){
    if(car.sold||car.driver>=0||dist(car,p)>118)continue
    c.save();c.translate(car.x,car.z);c.rotate(car.a);c.fillStyle=car.owner===p.id?'#6bffdf':'#fff7e6';c.fillRect(-1.4,-2.5,2.8,5);c.restore()
  }
  if(focus>=0){
    const l=locations[focus]
    c.strokeStyle='#fff6a8';c.lineWidth=unit*1.3;c.setLineDash([4*unit,2.5*unit]);c.beginPath();c.moveTo(p.x,p.z);c.lineTo(l.x,l.z);c.stroke();c.setLineDash([])
  }
  for(let [i,l] of locations.entries()){
    const d=dist(l,{x,z}),k=big?1:Math.min(1,58*unit/d)
    if(!big&&k<1&&i!==focus)continue
    const q={x:x+(l.x-x)*k,z:z+(l.z-z)*k}
    if(i===focus)dot(q,8,'#fff6a8')
    dot(q,6.5,'#101f31');c.fillStyle=s.jobs[i].cool?'#8695a0':l.color
    c.font='bold '+10*unit+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(l.symbol,q.x,q.z+.38*unit)
  }
  s.police.forEach(o=>{dot(o,3.1,'#181d35');dot(o,2.4,o.swat?'#bd90ff':'#ff464a')})
  s.players.forEach(o=>{
    const me=o.id===p.id
    c.save();c.translate(o.x,o.z);c.rotate(me?yaw:o.a);c.scale(unit,unit)
    c.beginPath();c.moveTo(0,-7);c.lineTo(5,5);c.lineTo(0,3);c.lineTo(-5,5);c.closePath()
    c.strokeStyle='#101f31';c.lineWidth=2;c.stroke();c.fillStyle=me?'#5dffdd':htmlColor(o.id);c.fill();c.restore()
  })
  c.restore()
}
let toastTime=0,hitTime=0
export function toast(t,time=3000){
  text('#toast',t);$('#toast').hidden=false;toastTime=performance.now()+time
}
export function hit(){hitTime=performance.now()+160}
const markers=[]
function marker(i,pos,shape,color,label){
  let el=markers[i]
  if(!el){
    markers[i]=el=document.createElement('div');el.className='mark';$('#marks').appendChild(el)
  }
  el.hidden=!pos
  if(!pos)return
  el.style.left=pos[0]+'px';el.style.top=pos[1]+'px';el.style.color=color
  if(el.shape!==shape){el.innerHTML=(shape?icon(shape):'')+'<span></span>';el.shape=shape}
  if(el.lastChild.textContent!==label)el.lastChild.textContent=label
}
export function hud(room,p,yaw,view){
  const s=room.s,auto=p.car>=0,car=s.cars[p.car],g=guns[p.gun],now=performance.now(),passenger=auto&&car.driver!==p.id
  $('#sprint').hidden=passenger;$('#stick').hidden=passenger
  $('#toast').hidden=now>toastTime
  $('#busted').hidden=p.down<=0
  if(p.down>0)text('#busted span','Back home in '+Math.ceil(p.down))
  $('#ouch').style.opacity=clamp((p.hurt-4.57)*1.6,0,1)
  $('#cross').hidden=p.down>0;$('#cross').classList.toggle('hit',now<hitTime)
  text('#cash',money(p.money));text('#life',String(Math.ceil(p.hp)))
  $('#health>div>div').style.width=(p.hp/p.maxHp*100)+'%'
  $('#pending').hidden=!p.pending
  text('#pending',money(p.pending)+' at risk')
  paint('#stars',[1,2,3,4,5].map(i=>'<span style="display:flex;color:'+(p.heat>=i?'var(--gold)':p.red>=i?'#ff404a':'inherit')+'">'+icon('star')+'</span>').join(''))
  $('#status').hidden=!(p.heat||p.red||p.call)
  if(p.heat)paint('#status','<span>'+(p.heat>=4?'SWAT':'POLICE')+' · '+(p.seen?'IN SIGHT':'SEARCHING')+'</span><div><b style="width:'+Math.round(100*p.wanted/cooldown(p.heat))+'%"></b></div>')
  else if(p.call)paint('#status','Calling police · '+p.call.time.toFixed(1)+'s')
  else if(p.red)paint('#status','<em>On file</em> '+p.flags.join(' · '))
  if(focus>=0&&(inside(p)===locations[focus]||dist(p,locations[focus].door)<3.5))focus=-1
  $('#gps').hidden=focus<0
  if(focus>=0){
    const l=locations[focus],a=turn(yaw,bearing(p,l.door))
    paint('#gps','<span style="transform:rotate('+a+'rad)">↑</span> '+l.title+' · '+Math.round(dist(p,l.door))+' m')
  }
  $('#invite').hidden=!room.code
  paint('#invite',icon('team')+room.code+' · '+s.players.length+'/4')
  paint('#switch',icon(g.icon)+'<span>'+g.name+'</span>')
  paint('#ammo',p.gun===6?'Punch':p.gun>=4?String(p.ammo[p.gun])+' left':p.reload>0?'Reload…':Number(p.ammo[p.gun])+'<span>/ '+p.reserve[p.gun]+'</span>')
  $('#speed').hidden=!auto
  if(auto)text('#speed',(car.badge?'Patrol':rides[car.type].name)+' · '+Math.round(Math.abs(car.v)*3.6)+' km/h')
  const opt=nearest(s,p),busy=opt?.kind==='info'
  const job=s.jobs.findIndex(j=>j.owner===p.id)
  $('#interact').hidden=!opt||p.down>0
  const closedBay=auto&&car.stolen&&locations.find(l=>l.kind==='repair'&&s.jobs[l.site].staff>0&&dist(car,l.bay)<5.5)
  if(opt)paint('#interact',(closedBay?'Staff away · '+Math.ceil(s.jobs[closedBay.site].staff)+'s · ':'')+(busy?'':'<b>E</b>')+(passenger?'Passenger · ':'')+opt.text)
  $('#progress').hidden=job<0
  if(job>=0)$('#progress div').style.width=100*s.jobs[job].elapsed/5+'%'
  paint('#fire',icon(p.gun===6?'fist':'fire'));paint('#sprint',icon(auto?'brake':'run'))
  paint('#use',icon(auto?'enter':opt?.kind==='smash'?'hammer':opt?.kind==='bank'?'bank':opt&&opt.kind!=='car'?'enter':'car'));$('#use').classList.toggle('ready',!!opt&&!busy)
  text('#keys',passenger?'E Get out　 M Map　 Esc Menu':auto?'WASD Drive　 Shift Brake　 E Get out　 M Map　 Esc Menu':'WASD Move　 Shift Run　 E Use　 R Reload　 Q Gear　 M Map　 Esc Menu')
  let m=0
  const here=inside(p)
  locations.forEach((l,i)=>{
    if(here===l){
      if(s.jobs[i].cool>0)return
      if(l.kind==='jewel'){
        l.cases.forEach((c,k)=>{if(!(s.jobs[i].mask&(1<<k))&&dist(p,c)>2.85)marker(m++,view.project(c.x,2.25,c.z),'gem',l.color,'$800')})
        if(dist(p,l.terminal)>2.25)marker(m++,view.project(l.terminal.x,2.4,l.terminal.z),'gem','#70f5ee','Shop')
      }else if(l.kind!=='repair'&&l.kind!=='home'&&dist(p,l.terminal)>3.2)marker(m++,view.project(l.terminal.x,2.4,l.terminal.z),l.icon,l.color,l.bank?'Vault':'Counter')
      return
    }
    if(here)return
    const d=dist(p,l.door)
    if((l.kind==='atm'&&d>15&&i!==focus)||d>64||d<3||s.jobs[i].cool>0)return
    marker(m++,view.project(l.x,3.7,l.door.z),l.icon,l.color,Math.round(d)+' m')
  })
  const myCar=s.cars.find(c=>c.owner===p.id)
  if(!here&&myCar&&myCar.driver<0&&dist(myCar,p)<70&&dist(myCar,p)>3.6)
    marker(m++,view.project(myCar.x,2.6,myCar.z),'car','#65ffdd',rides[myCar.type].name)
  for(let q of s.players)if(q.id!==p.id&&(!auto||p.car!==q.car)&&(q.car===-1||s.cars[q.car].driver===q.id))marker(m++,view.project(q.x,2.65,q.z),'',htmlColor(q.id),q.name)
  for(let i=m;i<markers.length;i++)markers[i].hidden=true
  map($('#mini'),s,p,yaw)
  if($('#bigmap'))map($('#bigmap'),s,p,yaw,true)
  const roster=$('#roster')
  if(roster)paint('#roster',s.players.map(o=>'<b style="color:'+htmlColor(o.id)+'">●</b> '+clean(o.name)+(o.id===0?'  (host)':'')).join('<br>'))
}
