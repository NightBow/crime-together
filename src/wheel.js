import {guns} from './city.js'
import {carried,masks} from './kit.js'
import {icon} from './art.js'
import {$} from './hud.js'
const root=$('#wheel'),ring=$('#ring'),bag=$('#bag')
let pointer=null,dx=0,dy=0,hover=-1,slots=[],pick
export const wheeling=()=>!root.hidden
export function dismiss(){root.hidden=true;pointer=null;pick=null}
function highlight(i){
  if(hover===i)return
  hover=i
  const slot=slots[i]
  ring.style.setProperty('--start',(i*60-30)+'deg')
  ring.classList.toggle('aimed',!!slot)
  for(const b of ring.querySelectorAll('[data-slot]'))b.classList.toggle('aim',+b.dataset.slot===i)
  $('#hub').innerHTML=slot?icon(slot.icon)+'<b>'+slot.name+'</b><small>'+(slot.ok?slot.desc:'Unavailable')+'</small>':icon('bag')+'<b>Gear</b><small>Drag or tap</small>'
}
function select(i){
  const item=slots[i]
  if(item?.ok&&pick)pick(item.key)
  dismiss()
}
function drag(x,y){
  highlight(Math.hypot(x,y)<13?-1:(Math.round(Math.atan2(x,-y)*3/Math.PI)+6)%6)
}
export function openWheel(p,choose,e){
  if(p.down>0)return
  if(wheeling()){dismiss();return}
  tapped=false;pick=choose;dx=dy=0;hover=-2
  slots=[0,p.long>0?p.long:3,4,5,6,7].map(k=>{
    if(k===7)return {key:7,icon:'mask',name:p.masked?'Unmask':'Mask up',desc:masks[p.mask].name,ok:true}
    const g=guns[k]
    return {key:k,icon:g.icon,name:g.name,ok:carried(p,k),desc:k<4?p.ammo[k]+' / '+p.reserve[k]:k===6?'Empty hands':p.ammo[k]+' left'}
  })
  ring.innerHTML=slots.map((it,i)=>{
    const a=i*Math.PI/3
    return '<button data-slot="'+i+'" class="'+(it.ok?'':'unset')+(it.key===p.gun?' equipped':'')+'" style="left:'+(50+36*Math.sin(a))+'%;top:'+(50-36*Math.cos(a))+'%">'+icon(it.icon)+'<small>'+it.name+'</small></button>'
  }).join('')+'<button id="hub" aria-label="Cancel selection"></button>'
  root.hidden=false;highlight(-1)
  if(e){pointer={id:e.pointerId,x:e.clientX,y:e.clientY};bag.setPointerCapture(e.pointerId)}
}
export function wheelMove(x,y){
  dx+=x;dy+=y
  const n=Math.max(1,Math.hypot(dx,dy)/78)
  dx/=n;dy/=n;drag(dx,dy)
}
export function commitWheel(){if(wheeling()&&hover>=0)select(hover)}
bag.onpointermove=e=>{if(pointer?.id===e.pointerId)drag(e.clientX-pointer.x,e.clientY-pointer.y)}
bag.onpointerup=e=>{if(pointer?.id===e.pointerId){pointer=null;commitWheel()}}
bag.onpointercancel=dismiss
root.onpointermove=e=>{
  if(document.pointerLockElement||pointer)return
  const r=ring.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2
  if(Math.hypot(x,y)>r.width*.22)drag(x,y)
  else highlight(-1)
}
let tapped=false
root.onpointerdown=()=>{tapped=true}
root.onclick=e=>{
  if(!tapped)return
  tapped=false
  const b=e.target.closest('[data-slot]')
  if(b)select(+b.dataset.slot)
  else if(e.target===ring&&hover>=0)select(hover)
  else dismiss()
}
