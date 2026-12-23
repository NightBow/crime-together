import {guns,rides,homes,locations,dist,valueOfCar} from './city.js'
import {carried,items,itemInfo,atGarage,outfits,masks,ammoPrice,ammoPack} from './kit.js'
import {icon} from './art.js'
import {waypoint,destination,$,map} from './hud.js'
const money=v=>'$'+Number(v).toLocaleString('en-US')
const headings={arms:'Gun Works',dealer:'Coast Motors',garage:'Home garage',home:'Home base',threads:'Thread Club',jewel:'Luxe Jewelers',trunk:'Trunk',sell:'Bay Customs'}
const hints={arms:'Buy ammo here. Your previous long gun goes home when you buy another.',dealer:'Collect your purchase at your home garage.',garage:'Call a car here. Stand at its trunk to pack spare clothes and gear.',home:'Swap outfits and equipment here or set your spawn home.',threads:'New purchases are worn immediately. Previous looks go home.',jewel:'The diamond chain is a permanent accessory.',trunk:'Swap with stored gear. Park at your home garage to pack spares.',sell:'Leave the car here for cash. Stored gear returns home.'}
export function catalog(s,p,kind,index,show,choose){
  if(kind==='garage'&&!p.houses.includes(locations[index].home))kind='home'
  let html=''
  function card(k,g,desc,label='',category=kind,disabled=false){
    const tint=g.color?'#'+g.color.toString(16).padStart(6,'0'):'var(--gold)'
    html+='<button class="item" data-kind="'+category+'" data-item="'+k+'" '+(disabled||(!label&&p.money<g.price)?'disabled':'')+'><span style="color:'+tint+'">'+icon(g.icon)+'</span><div><b>'+g.name+'</b><small>'+desc+'</small></div><strong>'+(label||money(g.price))+'</strong></button>'
  }
  const section=name=>html+='<h3>'+name+'</h3>'
  if(kind==='arms'){
    for(const i of p.weapons)card(i,{name:guns[i].name+' ammo',icon:'ammo',price:ammoPrice[i]},'+'+ammoPack[i]+' rounds · '+p.reserve[i]+' spare','','ammo')
    guns.slice(1,6).forEach((g,n)=>{
      const k=n+1,tag=k<4?p.weapons.includes(k)?'Owned':'':p.ammo[k]>9?'Full':''
      card(k,g,g.desc,tag,kind,!!tag)
    })
  }
  if(kind==='threads')for(const k of [...outfits.map((_,i)=>10+i),...masks.map((_,i)=>20+i)]){
    const have=items(p).includes(k)
    card(k,itemInfo(k),k>=20?'Face cover':'Outfit',have?'Owned':'',kind,have)
  }
  if(kind==='jewel')card(0,{name:'Diamond chain',price:850,icon:'gem'},'Ice blue pendant',p.chain?'Wearing':'',kind,p.chain)
  if(kind==='sell'){
    const c=s.cars[p.car]
    card(p.car,{name:c.badge?'Patrol car':rides[c.type].name,icon:'car'},'Stolen vehicle','Sell '+money(valueOfCar(c)))
    card(0,{name:'Exit car',icon:'enter'},'Keep this vehicle','Exit','exit')
  }
  if(kind==='garage'||kind==='dealer')rides.forEach((g,k)=>{
    const garage=kind==='garage',owned=p.owned.includes(k)
    if(garage&&!owned)return
    card(k,{...g,icon:'car'},g.desc+' · '+Math.round(g.speed*3.6)+' km/h',garage?'Spawn':owned?'Owned':'',kind,owned&&!garage)
  })
  const home=kind==='home'
  if((home&&p.houses.includes(locations[index].home))||kind==='trunk'){
    const c=home?null:s.cars[index],where=c?.uid||'',cat=home?'locker':'trunk'
    section(home?'Wardrobe & storage':'Cargo & equipment')
    const stock=items(p).sort((a,b)=>Number(carried(p,a))-Number(carried(p,b)))
    for(const k of stock){
      const on=carried(p,k),away=(p.storage[k]||'')!==where
      if(!home&&away&&!on)continue
      const active=on&&k>=10
      const desc=on?(k>=10?'In your outfit':'Carrying'):away?'In a trunk':home?'At home':'In trunk'
      card(k,itemInfo(k),desc,active?'On you':on?'Store':away?'Recall':'Equip',cat,active)
    }
    if(atGarage(p,c)){
      const store=stock.filter(k=>!carried(p,k)&&!p.storage[k])
      if(store.length)section('Pack from home')
      for(const k of store)card(k,itemInfo(k),'Move to this trunk','Pack','pack')
    }
  }
  if(home){
    section('Properties')
    homes.forEach((g,k)=>card(k,{...g,icon:'home'},g.hp+' max HP · Garage',p.home===k?'Current':p.houses.includes(k)?'Set home':'',kind,p.home===k))
  }
  show(headings[kind],'<div class="balance">Wallet <b>'+money(p.money)+'</b></div><p>'+hints[kind]+'</p><div class="items">'+html+'</div>',kind)
  for(const el of document.querySelectorAll('.item[data-item]'))el.onclick=()=>choose(el.dataset.kind,Number(el.dataset.item))
}
export function openMap(s,p,yaw,show,hide){
  const destinations=['bank','jewel','arms','dealer','home','threads','repair','atm'].map(kind=>{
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
