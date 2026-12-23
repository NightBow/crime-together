import {roads,blocks,locations,dist,clamp,nearest,guns,rides,colors} from './city.js'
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
export function map(canvas,s,p,yaw,big=false){
  const c=canvas.getContext('2d'),size=canvas.width,mid=size/2,scale=big?size/234:size/128
  const x=big?0:p.x,z=big?0:p.z
  c.save();c.fillStyle='#0e6578';c.fillRect(0,0,size,size)
  c.translate(mid-x*scale,mid-z*scale);c.scale(scale,scale)
  c.fillStyle='#5f7480';c.fillRect(-111,-111,222,222)
  c.fillStyle='#34485a'
  for(const n of roads){c.fillRect(n-6,-110,12,220);c.fillRect(-110,n-6,220,12)}
  for(const b of blocks){c.fillStyle=b.park?'#399075':'#9ba6a1';c.fillRect(b.x-16,b.z-16,32,32)}
  const dot=(obj,rad,color)=>{
    c.fillStyle=color;c.beginPath();c.arc(obj.x,obj.z,rad,0,Math.PI*2);c.fill()
  }
  s.cars.forEach(car=>{
    if(car.driver>=0)return
    c.save();c.translate(car.x,car.z);c.rotate(car.a);c.fillStyle='#fff7e6';c.fillRect(-1.44,-2.5,2.88,5);c.restore()
  })
  s.police.forEach(o=>{dot(o,2.7,'#181d35');dot(o,2,'#ff464a')})
  for(let [i,l] of locations.entries()){
    const d=dist(l,{x,z}),k=big?1:Math.min(1,55/d)
    if(!big&&k<1&&d>104)continue
    const q={x:x+(l.x-x)*k,z:z+(l.z-z)*k}
    dot(q,big?6.25:6,'#101f31');c.fillStyle=s.jobs[i].cool?'#8695a0':l.bank?'#ffc147':'#ff93db'
    if(l.bank){
      c.font='bold 10px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('$',q.x,q.z+.6)
    }else{
      c.save();c.translate(q.x,q.z);c.rotate(Math.PI/4);c.fillRect(-2.9,-2.9,5.8,5.8);c.restore()
    }
  }
  s.players.forEach(o=>{
    const me=o.id===p.id
    if(big){
      c.fillStyle='#07172c';c.font='6px Space';c.textAlign='center'
      c.fillText(o.name,o.x,Math.min(114,o.z+12))
    }
    c.save();c.translate(o.x,o.z);c.rotate(me?yaw:o.a)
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
  $('#fire').hidden=$('#sprint').hidden=passenger;$('#stick').hidden=passenger
  $('#toast').hidden=now>toastTime
  $('#busted').hidden=p.down<=0
  if(p.down>0)text('#busted span','Back on the street in '+Math.ceil(p.down))
  $('#ouch').style.opacity=clamp((p.hurt-4.57)*1.6,0,1)
  $('#cross').hidden=auto||p.down>0;$('#cross').classList.toggle('hit',now<hitTime)
  text('#cash',money(s.cash));text('#life',String(Math.ceil(p.hp)))
  $('#health>div>div').style.width=p.hp+'%'
  paint('#stars',[1,2,3].map(i=>'<span style="display:flex;color:'+(p.heat>=i?'var(--gold)':'inherit')+'">'+icon('star')+'</span>').join('')+'<b style="width:'+Math.ceil(p.wanted/30*36)+'px"></b>')
  $('#invite').hidden=!room.code
  paint('#invite',icon('team')+room.code+' · '+s.players.length+'/4')
  paint('#switch',auto?icon('car')+'<span>'+rides[car.type].name+'</span>':icon(['pistol','smg','shotgun'][p.gun])+'<span>'+g.name+'</span>')
  paint('#ammo',auto?Math.round(Math.abs(car.v)*3.6)+' <span>KM/H</span>':p.reload>0?'Reload…':Number(p.ammo[p.gun])+'<span>/ '+g.rounds+'</span>')
  const opt=nearest(s,p),busy=opt?.kind==='busy'||opt?.kind==='closed'
  const job=s.jobs.findIndex(j=>j.owner===p.id)
  $('#interact').hidden=!opt||p.down>0
  if(opt)paint('#interact',(busy?'':'<b>E</b>')+(passenger?'Passenger · ':'')+opt.text)
  $('#progress').hidden=job<0
  if(job>=0)$('#progress div').style.width=100*s.jobs[job].elapsed/locations[job].duration+'%'
  paint('#fire',icon(auto?'up':'fire'));paint('#sprint',icon(auto?'brake':'run'))
  paint('#use',icon(auto?'enter':opt?.kind==='job'?'bank':'car'));$('#use').classList.toggle('ready',!!opt&&!busy)
  text('#keys',passenger?'E Get out　 M Map　 Esc Menu':auto?'WASD Drive　 Shift Brake　 E Get out　 M Map　 Esc Menu':'WASD Move　 Shift Sprint　 E Use　 R Reload　 1–3 Weapons　 M Map　 Esc Menu')
  let m=0
  locations.forEach((l,i)=>{
    const d=dist(p,l)
    if(d>64||d<3||s.jobs[i].cool>0)return
    marker(m++,view.project(l.x,3.8,l.z),l.bank?'bank':'gem',l.bank?'#ffd049':'#ff95d6',Math.round(d)+' m')
  })
  for(let q of s.players)if(q.id!==p.id&&(!auto||p.car!==q.car)&&(q.car===-1||s.cars[q.car].driver===q.id))marker(m++,view.project(q.x,2.65,q.z),'',htmlColor(q.id),q.name)
  for(let c of s.police)if(dist(p,c)<34)marker(m++,view.project(c.x,2.45,c.z),'','#ff5443','')
  for(let i=m;i<markers.length;i++)markers[i].hidden=true
  map($('#mini'),s,p,yaw)
  if($('#bigmap'))map($('#bigmap'),s,p,yaw,true)
  const roster=$('#roster')
  if(roster)paint('#roster',s.players.map(o=>'<b style="color:'+htmlColor(o.id)+'">●</b> '+clean(o.name)+(o.id===0?'  (host)':'')).join('<br>'))
}
