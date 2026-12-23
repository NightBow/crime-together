import {nearest,free,dist,locations,rides,homes,guns,valueOfCar} from './city.js'
import {storageOrder,outfits,masks,ammoPack,ammoPrice} from './kit.js'
import {loot} from './identity.js'
export function buy(world,p,{kind,item}){
  const s=world.s,op=nearest(s,p),note=text=>world.note(text,p.id)
  if(!op||p.down>0||!Number.isInteger(item)||item<0)return
  const visit=locations[op.index]
  if(['locker','pack','trunk'].includes(kind)){
    const text=storageOrder(p,kind,item,op,s)
    if(text)note(text)
    return
  }
  if(op.kind!==kind&&!(op.kind==='garage'&&kind==='home')&&!(op.kind==='arms'&&kind==='ammo'))return
  const spend=price=>{
    if(p.money<price){note('Not enough cash');return false}
    p.money-=price;return true
  }
  if(kind==='arms'){
    const g=guns[item]
    if(!g||item>5||p.weapons.includes(item))return
    if(item>=4&&p.ammo[item]>9){note('Pouch full');return}
    if(!spend(g.price))return
    if(item>=4){
      p.ammo[item]+=3;p.grenades=p.ammo[4];p.smokes=p.ammo[5]
      p.stowed=p.stowed.filter(k=>k!==item);delete p.storage[item]
    }else{
      p.weapons.push(item);p.long=item
    }
    p.gun=item;p.reload=0;note(g.name+' equipped')
  }else if(kind==='ammo'){
    if(!p.weapons.includes(item)||item>3)return
    if(p.reserve[item]>999-ammoPack[item]){note('Ammo full');return}
    if(!spend(ammoPrice[item]))return
    p.reserve[item]+=ammoPack[item];note('+'+ammoPack[item]+' · '+guns[item].name+' ammo')
  }else if(kind==='dealer'){
    if(!rides[item]||p.owned.includes(item)||!spend(rides[item].price))return
    p.owned.push(item);note('Purchased · Collect at your home garage')
  }else if(kind==='threads'){
    const face=item>=20,id=item-(face?20:10),arr=face?p.faces:p.clothes,g=(face?masks:outfits)[id]
    if(!g||arr.includes(id)||!spend(g.price))return
    arr.push(id)
    if(face){p.mask=id;p.masked=true}else p.outfit=id
    note(g.name+' equipped')
  }else if(kind==='jewel'){
    if(item!==0||p.chain||!spend(850))return
    p.chain=true;note('Diamond chain equipped')
  }else if(kind==='home'){
    if(!homes[item])return
    if(!p.houses.includes(item)){
      if(!spend(homes[item].price))return
      p.houses.push(item)
    }
    p.home=item;p.maxHp=homes[item].hp;p.hp=Math.min(p.hp,p.maxHp)
    note('Spawn home · '+homes[item].name)
  }else if(kind==='garage'){
    if(!p.owned.includes(item)||!p.houses.includes(visit.home))return
    let c=s.cars.find(q=>q.owner===p.id)
    if(c&&c.driver>=0){note('Your car is in use');return}
    const bay=visit.bay
    const spot=[0,6,-8,12,-14].map(k=>({x:bay.x+k,z:bay.z})).find(q=>free(q.x,q.z,2.1)&&s.cars.every(v=>v.sold||v===c||dist(q,v)>4.7)&&s.players.every(v=>dist(v,q)>1.55))
    if(!spot){note('The driveway is blocked');return}
    if(!c){c={};s.cars.push(c)}
    Object.assign(c,spot,{type:item,a:Math.PI/2,driver:-1,v:0,owner:p.id,uid:'owned'+p.id+'-'+item})
    note(rides[item].name+' outside the garage')
  }else if(kind==='sell'&&item===p.car){
    const c=s.cars[item]
    if(s.players.some(o=>o!==p&&o.car===item)){note('Passengers must get out first');return}
    c.driver=-1;c.v=0;c.sold=60;c.traffic=false;p.car=-1
    for(const q of s.players)for(const i in q.storage)if(q.storage[i]===c.uid)delete q.storage[i]
    loot(world,p,valueOfCar(c),false)
  }
}
