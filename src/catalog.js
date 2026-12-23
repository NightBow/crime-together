import {guns,rides,homes,locations,dist} from './city.js'
import {icon} from './art.js'
import {waypoint,destination,$,map} from './hud.js'
const money=v=>'$'+Number(v).toLocaleString('en-US')
const headings={gear:'Equipment',arms:'Gun Works',dealer:'Coast Motors',garage:'Home garage',home:'Palm Bay Realty'}
const hints={gear:'Choose an item to equip. Buy more at Gun Works.',arms:'Firearms include free reloads. Grenades come in packs of three.',dealer:'Buy here, then collect your car at a garage you own.',garage:'Call a car to this driveway. Your previous car returns to storage.',home:'Buying sets your spawn home and maximum health. Each property has a garage.'}
export function catalog(p,kind,index,show,choose){
  if(kind==='garage'&&!p.houses.includes(locations[index].home))kind='home'
  const list=['gear','arms'].includes(kind)?guns:kind==='home'?homes:rides
  const cards=list.map((g,k)=>{
    let price=g.price,desc=g.desc,label='',art=g.icon,disabled=false
    if(list===guns){
      const have=k===4?p.grenades>0:p.weapons.includes(k)
      if(kind==='gear'){
        label=!have?'Locked':p.gun===k?'In hand':'Equip'
        desc=k===4?p.grenades+' available':g.desc+' · '+g.rounds+' rounds'
        disabled=!have||p.gun===k
      }else if(k===4&&p.grenades>9){label='Full';disabled=true}
      else if(have&&k!==4){label='Owned';disabled=true}
      if(kind==='gear')price=0
    }else if(list===rides){
      if(kind==='garage'&&!p.owned.includes(k))return ''
      art='car'
      desc=g.desc+' · '+Math.round(g.speed*3.6)+' km/h'
      if(kind==='garage'){price=0;label='Spawn'}
      else if(p.owned.includes(k)){disabled=true;label='Owned'}
    }else{
      art='home';desc=g.hp+' max HP · Garage'
      if(p.houses.includes(k)){price=0;disabled=p.home===k;label=disabled?'Current':'Set home'}
    }
    const tint=list===rides?'#'+g.color.toString(16).padStart(6,'0'):'var(--gold)'
    return '<button class="item" data-item="'+k+'" '+(disabled||p.money<price?'disabled':'')+'><span style="color:'+tint+'">'+icon(art)+'</span><div><b>'+(kind==='gear'?k+1+' · ':'')+g.name+'</b><small>'+desc+'</small></div><strong>'+(label||money(price))+'</strong></button>'
  }).join('')
  show(headings[kind],'<div class="balance">Wallet <b>'+money(p.money)+'</b></div><p>'+hints[kind]+'</p><div class="items">'+cards+'</div>',kind)
  for(const el of document.querySelectorAll('.item[data-item]'))el.onclick=()=>choose(kind,Number(el.dataset.item))
}
export function openMap(s,p,yaw,show,hide){
  const destinations=['bank','jewel','arms','dealer','home'].map(kind=>{
    const opts=locations.filter(l=>l.kind===kind)
    return kind==='home'?homes[p.home].loc:opts.sort((a,b)=>Number(s.jobs[a.site].cool>0)-Number(s.jobs[b.site].cool>0)||dist(a,p)-dist(b,p))[0]
  })
  const rows=destinations.map(l=>'<button class="pinrow" data-pin="'+l.site+'"><span style="color:'+l.color+'">'+icon(l.icon)+'</span>'+l.title+'<b>'+Math.round(dist(p,l.door))+' m</b></button>').join('')
  show('Palm Bay','<div class="mapview"><canvas id="bigmap" width="880" height="880"></canvas><div><p>Choose a destination to mark it on your radar.</p>'+rows+(destination()>=0?'<button class="pinrow" data-pin="-1">Clear marker</button>':'')+'</div></div>','map')
  const pick=i=>{waypoint(i);hide()}
  for(const el of document.querySelectorAll('[data-pin]'))el.onclick=()=>pick(+el.dataset.pin)
  const canvas=$('#bigmap')
  map(canvas,s,p,yaw,true)
  canvas.onclick=e=>{
    const r=canvas.getBoundingClientRect(),size=Math.min(r.width,r.height)
    const q={x:(e.clientX-r.left-r.width/2)*736/size,z:(e.clientY-r.top-r.height/2)*736/size}
    const l=[...locations].sort((a,b)=>dist(a,q)-dist(b,q))[0]
    if(dist(l,q)<38)pick(l.site)
  }
}
