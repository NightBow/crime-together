import {TAU,sin,cos,hypot,atan2,clamp,turn,dist,blocks,cars,homes,rides,locations,guns,wall,clear,free,nearest,empty,drive,rng,inside} from './city.js'
import {pursue,cooldown} from './pursuit.js'

import {spawn,carried} from './kit.js'
export {profile} from './kit.js'
import {report,calls,loot,settle} from './identity.js'
import {populate,eject,pedestrians,traffic,sidewalk,leaveCruiser,fall} from './street.js'
import {buy} from './market.js'
export class World{
  constructor(event=()=>{}){
    this.event=event
    const r=rng(911)
    this.s={time:0,players:[],cash:0,jobs:locations.map(l=>({staff:0,house:l.home,owner:-1,elapsed:0,cool:0,mask:0,reset:0})),cars:cars.map((c,i)=>({...c,uid:'park'+i})),bodies:[],clouds:[],police:[],bombs:[],people:blocks.flatMap((_,b)=>Array.from({length:3},(_,k)=>{
      const n={b,t:(k+r()*.8)*1.32,dir:r()>.5?1:-1,dead:0,panic:0}
      sidewalk(n);return n
    }))}
    this.seq=0;populate(this)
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
    if(!before){p.next=5.5;p.tracked=false;p.lost=0}
    p.call=null
    p.wanted=cooldown(p.heat);p.last={x:p.x,z:p.z}
    for(const n of this.s.people)if(dist(n,p)<22)n.panic=5
  }
  damage(p,n){
    if(p.down>0)return
    p.hp=Math.max(0,p.hp-n);p.hurt=5
    if(p.hp>0)return
    if(p.car>=0){this.vacate(this.s.cars[p.car],p.id);p.car=-1}
    p.down=4;p.red=0;p.call=null;p.pending=0;p.hold=[];p.heat=0;p.wanted=0;p.seen=false;p.money=Math.max(0,p.money-500)
    this.note(p.name+' was busted')
  }
  order(p,order){buy(this,p,order)}
  smash(p,index,n){
    const l=locations[index],job=this.s.jobs[index]
    if(inside(p)!==l||job.cool||job.mask&(1<<n)||dist(p,l.cases[n])>2.85)return
    job.mask|=1<<n;job.reset=90
    this.alert(p,job.mask===7?3:2)
    this.event({type:'glass',...l.cases[n],id:p.id})
    loot(this,p,800)
    if(job.mask===7)job.cool=80
  }
  interact(p){
    const s=this.s,op=nearest(s,p)
    if(!op){this.note('Approach a car, garage or store counter',p.id);return}
    const {kind,index}=op
    if(kind==='car'){
      const c=s.cars[index]
      if(c.driver<0){
        if(c.traffic)eject(s,c)
        c.driver=p.id;c.traffic=false
        if(c.owner<0&&!c.stolen){c.stolen=true;report(this,p,1)}
      }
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
    if(kind==='atm'){
      s.jobs[index].cool=65;report(this,p,1);loot(this,p,450,false)
    }
    if(kind==='bank'){
      s.jobs[index].owner=p.id;this.alert(p,3)
      this.note('Stay near the vault until it opens',p.id)
    }
  }
  reload(p){
    if(p.gun<4&&p.reserve[p.gun]>0&&!p.reload&&p.ammo[p.gun]<guns[p.gun].rounds){p.reload=guns[p.gun].reload;this.event({type:'reload',id:p.id})}
  }
  hurtTarget(p,t,damage){
    if(t.dead)return
    const s=this.s
    if(t.hp!==undefined){
      t.hp-=damage;t.hit=.12
      if(t.hp<=0){t.dead=1;fall(s,t,true);leaveCruiser(this,t)}
    }else if(t.traffic){
      fall(s,t,false);t.traffic=false;t.v=0
    }else{
      t.dead=t.staff==null?40:35
      if(t.staff!=null)s.jobs[t.staff].staff=t.dead
    }
    if(p)report(this,p,t.hp!==undefined?clamp(p.heat+1,2,5):2)
  }
  shoot(p){
    const s=this.s,g=guns[p.gun],punch=p.gun===6,yaw=p.look
    if(punch&&p.car>=0)return
    if(!punch&&!p.ammo[p.gun]){
      if(p.gun<4&&p.reserve[p.gun])this.reload(p)
      else{p.cool=.85;this.note('Out of ammo · Visit Gun Works',p.id)}
      return
    }
    if(!punch)p.ammo[p.gun]--
    p.cool=g.delay;p.flash=punch?0:.105;p.swing=punch?.28:0
    if(p.gun===4||p.gun===5){
      p.grenades=p.ammo[4];p.smokes=p.ammo[5]
      const d=Math.max(0,wall(p.x,p.z,sin(yaw),-cos(yaw),g.range,.1)-.18)
      s.bombs.push({x:p.x,z:p.z,dx:sin(yaw)*d,dz:-cos(yaw)*d,smoke:p.gun===5,id:p.id,age:0})
      if(p.gun===4)report(this,p,3)
      if(!p.ammo[p.gun])p.gun=carried(p,0)?0:6
      return
    }
    const op=nearest(s,p)
    if(op?.kind==='smash'){
      const c=locations[op.index].cases[op.n]
      if(Math.abs(turn(yaw,atan2(c.x-p.x,p.z-c.z)))<.85){
        this.event({type:'shot',gun:p.gun,x:p.x,z:p.z,tx:c.x,tz:c.z,hit:true,id:p.id})
        this.smash(p,op.index,op.n);return
      }
    }
    let best=Infinity,hit=null,angle=yaw
    for(const t of [...s.police,...s.people,...s.cars.filter(c=>c.traffic)]){
      if(t.dead)continue
      const d=dist(p,t),a=atan2(t.x-p.x,p.z-t.z),diff=Math.abs(turn(yaw,a))
      if(d>g.range||diff>(punch?.98:Math.min(.85,(p.gun===2?.21:.09)+.62/(d+.1)))||!clear(p,t))continue
      const score=diff*1.6+d/g.range*.22+(t.hp===undefined?.15:0)
      if(score<best){hit=t;best=score;angle=a}
    }
    const range=hit?dist(p,hit):wall(p.x,p.z,sin(angle),-cos(angle),g.range)
    this.event({type:'shot',gun:p.gun,x:p.x,z:p.z,tx:p.x+sin(angle)*range,tz:p.z-cos(angle)*range,hit:!!hit,id:p.id})
    if(hit)this.hurtTarget(p,hit,g.damage*(hit.motor?.5:1))
    if(!hit&&!punch)report(this,p,1)
    if(!p.ammo[p.gun])this.reload(p)
  }
  player(p,i,dt){
    const s=this.s
    if(p.down>0){
      p.down-=dt
      if(p.down<=0){
        const {storage,stowed}=p
        Object.assign(p,spawn(p.id,p.name,p),{storage,stowed})
        if(!carried(p,0))p.gun=6
      }
      return
    }
    for(const key of ['hurt','flash','cool','swing'])p[key]=Math.max(0,p[key]-dt)
    if(p.hurt<=0)p.hp=Math.min(p.maxHp,p.hp+dt*5)
    if(i.order)this.order(p,i.order)
    if(i.act){const car=p.car;this.interact(p);if(car>=0&&p.car<0)i={...i,a:p.a}}
    if(i.select===7){p.masked=!p.masked;this.note(p.masked?'Mask on':'Face visible',p.id)}
    else if(i.select>=0&&p.gun!==i.select){
      if(carried(p,i.select)){p.gun=i.select;p.reload=0}
      else this.note('Check home storage or Gun Works',p.id)
    }
    drive(s,p,i,dt)
    if(p.car>=0){
      const c=s.cars[p.car]
      if(c.driver===p.id&&Math.abs(c.v)>6)for(const n of [...s.people,...s.police]){
        if(!n.dead&&dist(c,n)<2.15){
          if(n.motor){c.v*=-.32;n.v=0;report(this,p,3)}
          else{this.hurtTarget(p,n,300);c.v*=.86}
        }
      }
    }
    if(p.reload>0){
      p.reload=Math.max(0,p.reload-dt)
      if(!p.reload){
        const k=p.gun,n=Math.min(p.reserve[k],guns[k].rounds-p.ammo[k])
        p.reserve[k]-=n;p.ammo[k]+=n
      }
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
        this.alert(p,4);loot(this,p,5000);j.cool=80;j.elapsed=0;j.owner=-1
      }
    })
    for(const b of s.bombs)if((b.age+=dt)>=1.42){
      const q={x:b.x+b.dx,z:b.z+b.dz},p=s.players.find(o=>o.id===b.id&&!o.down)
      if(b.smoke){s.clouds.push({...q,life:9,r:6.4});continue}
      this.event({type:'blast',...q})
      for(const t of [...s.police,...s.people,...s.cars.filter(c=>c.traffic)])if(!t.dead&&dist(q,t)<8&&clear(t,q))this.hurtTarget(p,t,230*(1-dist(t,q)/11))
    }
    s.bombs=s.bombs.filter(b=>b.age<1.42)
    s.clouds=s.clouds.filter(c=>(c.life-=dt)>0)
    s.bodies=s.bodies.filter(c=>(c.life-=dt)>0)
    pedestrians(this,dt);traffic(this,dt)
    for(const p of s.players)calls(this,p,dt)
    pursue(this,dt);settle(this)
  }
}
