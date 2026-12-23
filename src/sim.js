import {TAU,sin,cos,hypot,atan2,clamp,turn,dist,blocks,cars,homes,rides,locations,guns,wall,clear,free,nearest,empty,drive,rng,inside} from './city.js'
import {pursue,cooldown} from './pursuit.js'

export function profile(data={}){
  const list=(a,max,base)=>[...new Set([base,...(Array.isArray(a)?a:[]).filter(k=>Number.isInteger(k)&&k>=0&&k<max)])]
  const money=Number.isFinite(data.money)?clamp(Math.floor(data.money),0,99999999):1200
  const houses=list(data.houses,homes.length,0),home=houses.includes(data.home)?data.home:0
  return {money,houses,home,owned:list(data.owned,rides.length,2),weapons:list(data.weapons,4,0),grenades:clamp(Math.floor(+data.grenades||0),0,12)}
}
function spawn(id,name,save){
  const kit=profile(save),h=homes[kit.home],l=h.loc
  const a=l.sz<0?-1.08:Math.PI-.35
  return {...kit,id,name,x:l.x-id*.9,z:l.z+l.sz*(11.6+id%2*1.25),a,look:a,walk:0,hp:h.hp,maxHp:h.hp,heat:0,wanted:0,seen:false,tracked:false,lost:0,next:0,car:-1,gun:0,ammo:guns.map((g,k)=>k===4?kit.grenades:g.rounds),cool:0,reload:0,down:0,hurt:0,flash:0}
}
function sidewalk(n){
  const {x,z}=blocks[n.b],s=16.8,t=n.t%4,a=Math.floor(t),f=t-a
  n.x=x+s*[-1+f*2,1,1-f*2,-1][a];n.z=z+s*[-1,-1+f*2,1,1-f*2][a]
  n.a=[Math.PI/2,Math.PI,-Math.PI/2,0][a]+(n.dir<0?Math.PI:0)
}
export class World{
  constructor(event=()=>{}){
    this.event=event
    const r=rng(911)
    this.s={time:0,players:[],cash:0,jobs:locations.map(()=>({owner:-1,elapsed:0,cool:0,mask:0,reset:0})),cars:cars.map(c=>({...c})),police:[],bombs:[],people:blocks.flatMap((_,b)=>Array.from({length:3},(_,k)=>{
      const n={b,t:(k+r()*.8)*1.32,dir:r()>.5?1:-1,dead:0,panic:0}
      sidewalk(n);return n
    }))}
    this.seq=0
  }
  add(id,name,save){this.s.players.push(spawn(id,name,save))}
  remove(id){
    const s=this.s
    s.players=s.players.filter(p=>p.id!==id)
    for(const c of s.cars)if(c.driver===id)this.vacate(c,id)
    for(const j of s.jobs)if(j.owner===id){j.owner=-1;j.elapsed=0}
    s.police=s.police.filter(c=>c.target!==id)
  }
  vacate(c,id){
    if(c.driver!==id)return
    const driver=this.s.players.find(q=>q.id!==id&&this.s.cars[q.car]===c)
    c.driver=driver?.id??-1
    if(driver)this.note('You’re driving now',driver.id)
    else c.v=0
  }
  note(text,id=-1){this.event({type:'note',text,id})}
  alert(p,level){
    const before=p.heat
    p.heat=clamp(Math.max(level,p.heat),1,5)
    if(!before){p.next=0;p.tracked=false;p.lost=0}
    if(p.heat>before)p.next=Math.min(p.next,.35)
    p.wanted=cooldown(p.heat);p.last={x:p.x,z:p.z}
    for(const n of this.s.people)if(dist(n,p)<22)n.panic=5
  }
  damage(p,n){
    if(p.down>0)return
    p.hp=Math.max(0,p.hp-n);p.hurt=5
    if(p.hp>0)return
    if(p.car>=0){this.vacate(this.s.cars[p.car],p.id);p.car=-1}
    p.down=4;p.heat=0;p.wanted=0;p.seen=false;p.money=Math.max(0,p.money-500)
    this.note(p.name+' was busted')
  }
  pay(amount){
    this.s.cash+=amount
    for(const p of this.s.players)p.money+=amount
    this.event({type:'score',text:'+$'+amount.toLocaleString('en-US')+' each · Get away!'})
  }
  order(p,{kind,item}){
    const s=this.s,option=nearest(s,p)
    if(!option||p.car>=0||p.down>0||!Number.isInteger(item)||item<0)return
    const visit=locations[option.index]
    if(option.kind!==kind&&!(option.kind==='garage'&&kind==='home'))return
    const spend=(price)=>{
      if(p.money<price){this.note('Not enough cash',p.id);return false}
      p.money-=price;return true
    }
    if(kind==='arms'){
      const g=guns[item]
      if(!g||p.weapons.includes(item))return
      if(item===4&&p.grenades>9){this.note('Grenade pouch full',p.id);return}
      if(!spend(g.price))return
      if(item===4){p.grenades+=3;p.ammo[4]=p.grenades}else p.weapons.push(item)
      p.gun=item;p.reload=0;this.note(g.name+' equipped',p.id)
    }else if(kind==='dealer'){
      if(!rides[item]||p.owned.includes(item)||!spend(rides[item].price))return
      p.owned.push(item);this.note('Purchased · Collect at your home garage',p.id)
    }else if(kind==='home'){
      if(!homes[item])return
      if(!p.houses.includes(item)){
        if(!spend(homes[item].price))return
        p.houses.push(item)
      }
      p.home=item;p.maxHp=homes[item].hp;p.hp=Math.min(p.hp,p.maxHp)
      this.note('Spawn home · '+homes[item].name,p.id)
    }else if(kind==='garage'){
      if(!p.owned.includes(item)||!p.houses.includes(visit.home))return
      let c=s.cars.find(q=>q.owner===p.id)
      if(c&&c.driver>=0){this.note('Your car is in use',p.id);return}
      const bay=visit.bay
      const spot=[0,6,-8,12,-14].map(k=>({x:bay.x+k,z:bay.z})).find(q=>free(q.x,q.z,2.1)&&s.cars.every(v=>v===c||dist(q,v)>4.7)&&s.players.every(v=>dist(v,q)>1.55))
      if(!spot){this.note('The driveway is blocked',p.id);return}
      if(!c){c={};s.cars.push(c)}
      Object.assign(c,spot,{type:item,a:Math.PI/2,driver:-1,v:0,owner:p.id})
      this.note(rides[item].name+' outside the garage',p.id)
    }
  }
  smash(p,index,n){
    const l=locations[index],job=this.s.jobs[index]
    if(inside(p)!==l||job.cool||job.mask&(1<<n)||dist(p,l.cases[n])>2.85)return
    job.mask|=1<<n;job.reset=90
    this.alert(p,job.mask===7?3:2)
    this.event({type:'glass',...l.cases[n],id:p.id})
    this.pay(800)
    if(job.mask===7)job.cool=80
  }
  interact(p){
    const s=this.s,op=nearest(s,p)
    if(!op){this.note('Approach a car, garage or store counter',p.id);return}
    const {kind,index}=op
    if(kind==='car'){
      const c=s.cars[index];if(c.driver<0)c.driver=p.id
      p.car=index;p.reload=0;p.a=c.a;p.x=c.x;p.z=c.z
      this.event({type:'motor',id:p.id})
    }
    if(kind==='exit'){
      const c=s.cars[p.car]
      for(let i=0;i<12;i++){
        const a=c.a+Math.PI/2+i*Math.PI/6,d=i%6===0?2.2:3.2
        const x=c.x+d*sin(a),z=c.z-d*cos(a)
        if(free(x,z,.42)&&clear(c,{x,z})&&s.cars.every(o=>o===c||dist({x,z},o)>2.2)){
          this.vacate(c,p.id);p.x=x;p.z=z;p.car=-1;return
        }
      }
      this.note('Pull into an open space to exit',p.id)
    }
    if(kind==='smash')this.smash(p,index,op.n)
    if(kind==='bank'){
      s.jobs[index].owner=p.id;this.alert(p,3)
      this.note('Stay near the vault until it opens',p.id)
    }
  }
  reload(p){
    if(p.gun!==4&&!p.reload&&p.ammo[p.gun]<guns[p.gun].rounds){p.reload=guns[p.gun].reload;this.event({type:'reload',id:p.id})}
  }
  hurtTarget(p,t,damage){
    if(t.hp!==undefined){
      t.hp-=damage;t.hit=.12
      if(t.hp<=0){t.dead=1;if(p)this.alert(p,p.heat+1)}
    }else{t.dead=17;if(p)this.alert(p,2)}
  }
  shoot(p){
    const s=this.s,g=guns[p.gun]
    if(!p.ammo[p.gun]){
      if(p.gun===4){p.gun=0;this.note('Out of grenades · Visit Gun Works',p.id)}
      else this.reload(p)
      return
    }
    p.ammo[p.gun]--;p.cool=g.delay;p.flash=.105
    if(p.gun===4){
      p.grenades=p.ammo[4]
      const d=Math.max(0,wall(p.x,p.z,sin(p.a),-cos(p.a),g.range,.1)-.18)
      s.bombs.push({x:p.x,z:p.z,dx:sin(p.a)*d,dz:-cos(p.a)*d,id:p.id,age:0})
      this.alert(p,3);return
    }
    this.alert(p,1)
    const op=nearest(s,p)
    if(op?.kind==='smash'){
      const c=locations[op.index].cases[op.n]
      if(Math.abs(turn(p.a,atan2(c.x-p.x,p.z-c.z)))<.85){
        this.event({type:'shot',gun:p.gun,x:p.x,z:p.z,tx:c.x,tz:c.z,hit:true,id:p.id})
        this.smash(p,op.index,op.n);return
      }
    }
    let best=Infinity,hit=null,angle=p.a
    for(const t of [...s.police,...s.people]){
      if(t.dead)continue
      const d=dist(p,t),a=atan2(t.x-p.x,p.z-t.z),diff=Math.abs(turn(p.a,a))
      if(d>g.range||diff>Math.min(.85,(p.gun===2?.21:.09)+.62/(d+.1))||!clear(p,t))continue
      const score=diff*1.6+d/g.range*.22+(t.hp===undefined?.15:0)
      if(score<best){hit=t;best=score;angle=a}
    }
    const range=hit?dist(p,hit):wall(p.x,p.z,sin(angle),-cos(angle),g.range)
    this.event({type:'shot',gun:p.gun,x:p.x,z:p.z,tx:p.x+sin(angle)*range,tz:p.z-cos(angle)*range,hit:!!hit,id:p.id})
    if(hit)this.hurtTarget(p,hit,g.damage*(hit.motor?.5:1))
    if(!p.ammo[p.gun])this.reload(p)
  }
  player(p,i,dt){
    const s=this.s
    if(p.down>0){
      p.down-=dt
      if(p.down<=0)Object.assign(p,spawn(p.id,p.name,p))
      return
    }
    for(const key of ['hurt','flash','cool'])p[key]=Math.max(0,p[key]-dt)
    if(p.hurt<=0)p.hp=Math.min(p.maxHp,p.hp+dt*5)
    if(i.order)this.order(p,i.order)
    if(i.act){const car=p.car;this.interact(p);if(car>=0&&p.car<0)i={...i,a:p.a}}
    if(i.select>=0&&p.gun!==i.select){
      if(p.weapons.includes(i.select)||(i.select===4&&p.grenades>0)){p.gun=i.select;p.reload=0}
      else this.note('Buy this at Gun Works',p.id)
    }
    drive(s,p,i,dt)
    if(p.car>=0){
      const c=s.cars[p.car]
      if(c.driver===p.id&&Math.abs(c.v)>6)for(const n of [...s.people,...s.police]){
        if(!n.dead&&dist(c,n)<2.15){
          if(n.motor){c.v*=-.32;n.v=0;this.alert(p,3)}
          else{n.dead=16;this.alert(p,n.hp===undefined?2:p.heat+1);c.v*=.86}
        }
      }
      return
    }
    if(p.reload>0){
      p.reload=Math.max(0,p.reload-dt)
      if(!p.reload)p.ammo[p.gun]=guns[p.gun].rounds
    }
    if(i.reload)this.reload(p)
    if(i.fire&&p.cool<=0&&!p.reload)this.shoot(p)
  }
  step(inputs,dt){
    const s=this.s;s.time+=dt
    for(const p of s.players)this.player(p,inputs[p.id]||empty(),dt)
    for(const p of s.players)if(p.car>=0){const c=s.cars[p.car];p.x=c.x;p.z=c.z;p.a=c.a}
    s.jobs.forEach((j,index)=>{
      if(j.cool>0){j.cool=Math.max(0,j.cool-dt);if(!j.cool)j.mask=0}
      if(j.mask&&!j.cool&&(j.reset-=dt)<=0)j.mask=0
      if(j.owner<0)return
      const p=s.players.find(p=>p.id===j.owner),l=locations[index]
      if(!p||p.down||p.car>=0||inside(p)!==l||dist(p,l.terminal)>3.4){
        this.note('Heist interrupted',j.owner);j.owner=-1;j.elapsed=0
      }else if((j.elapsed+=dt)>=5){
        this.alert(p,4);this.pay(5000);j.cool=80;j.elapsed=0;j.owner=-1
      }
    })
    for(const b of s.bombs)if((b.age+=dt)>=1.42){
      const q={x:b.x+b.dx,z:b.z+b.dz},p=s.players.find(o=>o.id===b.id&&!o.down)
      this.event({type:'blast',...q})
      for(const t of [...s.police,...s.people])if(!t.dead&&dist(q,t)<8&&clear(t,q))this.hurtTarget(p,t,230*(1-dist(t,q)/11))
    }
    s.bombs=s.bombs.filter(b=>b.age<1.42)
    pursue(this,dt)
    for(const n of s.people){
      if(n.dead>0){n.dead=Math.max(0,n.dead-dt);continue}
      n.panic=Math.max(0,n.panic-dt)
      n.t=(n.t+4+dt*n.dir*(n.panic>0?4.7:1.35)/33.6)%4;sidewalk(n)
    }
  }
}
