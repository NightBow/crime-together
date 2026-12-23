import {clamp,guns,homes,rides,dist} from './city.js'
export const outfits=[
  {name:'Lagoon tracksuit',color:0x0ebcb8,price:0},{name:'Ember bomber',color:0xe54f2c,price:0},
  {name:'Onyx jacket',color:0x282c45,price:480},{name:'Sunshine varsity',color:0xffbe31,price:650},
  {name:'Orchid hoodie',color:0xae65ea,price:780},{name:'Glacier coat',color:0xe2eadd,price:900}
]
export const masks=[
  {name:'Midnight mask',color:0x151929,price:0},{name:'Ivory mask',color:0xf6e7c9,price:0},
  {name:'Coral mask',color:0xe3393c,price:320},{name:'Electric mask',color:0x354bef,price:400}
]
export const ammoPrice=[90,170,140,195],ammoPack=[60,96,24,75]
const int=(v,f,max)=>Number.isInteger(v)?clamp(v,0,max):f
// Only retain observations across sessions, never unbanked loot or an active room's timer.
function observations(record,from,to){
  if(!record||!Number.isInteger(record.stars)||record.stars<1||record.stars>5)return null
  const unique=(arr,ok)=>Array.isArray(arr)?[...new Set(arr.filter(ok))].slice(-128):[]
  const outfit=unique(record.outfit,i=>Number.isInteger(i)&&i>=0&&i<outfits.length)
  const face=unique(record.face,i=>Number.isInteger(i)&&i>=-1&&i<masks.length)
  const car=unique(record.car,id=>typeof id==='string'&&/^(?:park|traffic|new|badge)\d{1,7}$|^(?:owned[0-3]|mine)-[0-4]$/.test(id)).map(id=>id.startsWith(from+'-')?to+id.slice(from.length):id)
  if(!outfit.length||!face.length)return null
  return {outfit,face,car,stars:record.stars,switched:!!record.switched}
}
export function profile(data={}){
  const list=(a,max,...base)=>[...new Set([...base,...(Array.isArray(a)?a:[]).filter(k=>Number.isInteger(k)&&k>=0&&k<max)])]
  const money=int(data.money,1200,99999999)
  const houses=list(data.houses,homes.length,0),home=houses.includes(data.home)?data.home:0
  const weapons=list(data.weapons,4,0),owned=list(data.owned,rides.length,2)
  const clothes=list(data.clothes,outfits.length,0,1),faces=list(data.faces,masks.length,0,1)
  const outfit=clothes.includes(data.outfit)?data.outfit:0,mask=faces.includes(data.mask)?data.mask:0
  const long=data.long===-1?-1:weapons.includes(data.long)&&data.long>0?data.long:weapons.find(i=>i>0)??-1
  const ammo=guns.slice(0,4).map((g,i)=>int(data.ammo?.[i],g.rounds,g.rounds))
  const reserve=[240,160,42,125].map((n,i)=>int(data.reserve?.[i],n,999))
  const grenades=int(data.grenades,0,12),smokes=int(data.smokes,2,12)
  ammo.push(grenades,smokes,0)
  const record=observations(data.record,'owned'+data.id,'mine')
  return {record,money,houses,home,owned,weapons,long,clothes,faces,outfit,mask,masked:data.masked!==false,chain:!!data.chain,ammo,reserve,grenades,smokes}
}
export function spawn(id,name,data){
  const kit=profile(data),h=homes[kit.home],l=h.loc,a=l.sz<0?0:Math.PI
  return {...kit,id,name,x:l.x+[0,-1.2,1.2,2.35][id],z:l.z+l.sz*(id%2?1.7:.55),a,look:a,walk:0,hp:h.hp,maxHp:h.hp,heat:0,wanted:0,seen:false,tracked:false,lost:0,next:0,car:-1,gun:0,cool:0,reload:0,down:0,hurt:0,flash:0,hold:[],pending:0,call:null,record:observations(kit.record,'mine','owned'+id),red:kit.record?.stars||0,flags:[],storage:{},stowed:[],swing:0}
}
export function carried(p,i){
  if(i===6)return true
  if(i>=10)return i===10+p.outfit||i===20+p.mask
  return (i===0||i===p.long||i===4&&p.grenades>0||i===5&&p.smokes>0)&&!p.stowed.includes(i)
}
export function items(p){
  return [...p.weapons,...(p.grenades?[4]:[]),...(p.smokes?[5]:[]),...p.clothes.map(i=>i+10),...p.faces.map(i=>i+20)]
}
export function itemInfo(i){
  if(i>=20)return {...masks[i-20],icon:'mask'}
  if(i>=10)return {...outfits[i-10],icon:'shirt'}
  return guns[i]
}
export const atGarage=(p,c)=>c&&homes.some((h,i)=>p.houses.includes(i)&&dist(c,h.loc.bay)<17)
export function swap(p,i,where=''){
  if(!items(p).includes(i))return false
  if(carried(p,i)){
    if(i>=10)return false
    if(i===p.long)p.long=-1
    else p.stowed.push(i)
    p.storage[i]=where
    if(p.gun===i)p.gun=6
  }else{
    if((p.storage[i]||'')!==where)return false
    if(i>=20){p.storage[20+p.mask]=where;p.mask=i-20;p.masked=true}
    else if(i>=10){p.storage[10+p.outfit]=where;p.outfit=i-10}
    else{
      if(i>0&&i<4){if(p.long>0)p.storage[p.long]=where;p.long=i}
      p.stowed=p.stowed.filter(k=>k!==i)
      p.gun=i
    }
    delete p.storage[i]
  }
  p.reload=0;return true
}
export function storageOrder(p,kind,item,op,s){
  const car=op.kind==='trunk'?s.cars[op.index]:null,where=car?.uid||''
  if(!items(p).includes(item))return ''
  if(kind==='pack'){
    if(!atGarage(p,car)||carried(p,item)||p.storage[item])return ''
    p.storage[item]=where
    return itemInfo(item).name+' in trunk'
  }
  if(kind==='locker'&&op.kind==='home'){
    if(!p.houses.includes(s.jobs[op.index].house))return ''
    if(p.storage[item]){delete p.storage[item];return 'Returned to home storage'}
  }else if(kind!=='trunk'||!car||car.driver>=0||car.traffic)return ''
  if(!swap(p,item,where))return ''
  return itemInfo(item).name+(carried(p,item)?' equipped':where?' in trunk':' stored at home')
}
