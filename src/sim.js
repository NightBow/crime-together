import {TAU,sin,cos,hypot,atan2,clamp,turn,dist,roads,blocks,cars,locations,guns,wall,clear,free,slide,nearest,empty,drive,rng} from './city.js'

const nodes=roads.flatMap(x=>roads.map(z=>({x,z})))
function pursuit(c,p){
  let best=Infinity,goal
  for(const n of nodes){
    const cost=dist(n,c)+dist(n,p)
    if(cost<best&&clear(c,n)&&clear(n,p)){goal=n;best=cost}
  }
  if(goal)return goal
  // Every crossing has a straight road to each other crossing on its row or column.
  let src,dst
  for(const a of nodes){
    if(!clear(c,a))continue
    for(const b of nodes){
      const cost=dist(c,a)+Math.abs(a.x-b.x)+Math.abs(a.z-b.z)+dist(b,p)
      if(cost<best&&clear(b,p)){best=cost;src=a;dst=b}
    }
  }
  if(src&&dist(src,c)<2)return {x:dst.x===src.x?src.x:dst.x,z:dst.x===src.x?dst.z:src.z}
  return src||p
}
function spawn(id,name){
  return {id,name,x:2-id*1.35,z:23+id%2*2,a:0,walk:0,hp:100,heat:0,wanted:0,car:-1,gun:0,ammo:guns.map(g=>g.rounds),cool:0,reload:0,down:0,hurt:0,flash:0}
}
function sidewalk(n){
  const {x,z}=blocks[n.b],s=16.8,t=n.t%4
  const a=Math.floor(t),f=t-a
  n.x=x+s*[-1+f*2,1,1-f*2,-1][a]
  n.z=z+s*[-1,-1+f*2,1,1-f*2][a]
  n.a=[Math.PI/2,Math.PI,-Math.PI/2,0][a]+(n.dir<0?Math.PI:0)
}
export class World{
  constructor(event){
    this.event=event
    const r=rng(911)
    this.s={time:0,players:[],cash:0,jobs:locations.map(()=>({owner:-1,elapsed:0,cool:0})),cars:cars.map(c=>({...c})),police:[],people:blocks.flatMap((_,b)=>Array.from({length:3},(_,k)=>{
      const n={b,t:(k+r()*.8)*1.32,dir:r()>.5?1:-1,dead:0,panic:0}
      sidewalk(n);return n
    }))}
    this.seq=0;this.reinforce=0
  }
  add(id,name){this.s.players.push(spawn(id,name))}
  remove(id){
    const s=this.s
    s.players=s.players.filter(p=>p.id!==id)
    for(const c of s.cars)if(c.driver===id)this.vacate(c,id)
    for(const j of s.jobs)if(j.owner===id){j.owner=-1;j.elapsed=0}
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
    p.heat=Math.min(3,Math.max(level,p.heat))
    p.wanted=12+6*p.heat
    for(const n of this.s.people)if(dist(n,p)<22)n.panic=5
  }
  interact(p){
    const s=this.s,option=nearest(s,p)
    if(!option){this.note('Move closer to a parked car or a heist ring',p.id);return}
    const {kind,index}=option
    if(kind==='car'){
      const c=s.cars[index];if(c.driver<0)c.driver=p.id
      p.car=index;p.reload=0;p.a=c.a
      p.x=c.x;p.z=c.z;this.event({type:'motor',id:p.id})
    }
    if(kind==='exit'){
      const c=s.cars[p.car]
      for(let i=0;i<12;i++){
        const a=c.a+Math.PI/2+i*Math.PI/6,d=i%6===0?2.2:3.2
        const x=c.x+d*sin(a),z=c.z-d*cos(a)
        if(free(x,z,.42)&&s.cars.every(o=>o===c||dist({x,z},o)>2.2)){
          this.vacate(c,p.id);p.x=x;p.z=z;p.car=-1;return
        }
      }
      this.note('Pull into an open space to exit',p.id)
    }
    if(kind==='job'){
      const l=locations[index]
      s.jobs[index].owner=p.id
      this.alert(p,l.bank?2:1)
      this.note(p.name+' hit '+l.title+'! Stay in the ring.')
    }
  }
  reload(p){
    if(!p.reload&&p.ammo[p.gun]<guns[p.gun].rounds){p.reload=guns[p.gun].reload;this.event({type:'reload',id:p.id})}
  }
  shoot(p){
    const s=this.s,g=guns[p.gun]
    if(!p.ammo[p.gun]){this.reload(p);return}
    p.ammo[p.gun]--;p.cool=g.delay;p.flash=.105
    this.alert(p,1)
    // A horizontal assist cone keeps shots usable with thumbs on a small screen.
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
    if(hit){
      if(hit.hp!==undefined){
        hit.hp-=g.damage;hit.hit=.12
        if(hit.hp<=0){hit.dead=1;this.alert(p,Math.min(3,p.heat+1))}
      }else{hit.dead=17;this.alert(p,2)}
    }
    if(!p.ammo[p.gun])this.reload(p)
  }
  player(p,i,dt){
    const s=this.s
    if(p.down>0){
      p.down-=dt
      if(p.down<=0)Object.assign(p,spawn(p.id,p.name))
      return
    }
    for(const key of ['hurt','flash','cool','wanted'])p[key]=Math.max(0,p[key]-dt)
    if(p.wanted===0&&p.heat){p.heat=0;this.note('Police evaded',p.id)}
    if(p.hurt<=0)p.hp=Math.min(100,p.hp+dt*5)
    if(i.act){const car=p.car;this.interact(p);if(car>=0&&p.car<0)i={...i,a:p.a}}
    if(i.select>=0&&p.gun!==i.select){p.gun=i.select;p.reload=0}
    drive(s,p,i,dt)
    if(p.car>=0){
      const c=s.cars[p.car]
      if(c.driver===p.id&&Math.abs(c.v)>6){
        for(const n of [...s.people,...s.police]){
          if(!n.dead&&dist(c,n)<2.15){
            n.dead=16;this.alert(p,n.hp===undefined?2:3);c.v*=.86
          }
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
  dispatch(p){
    const s=this.s
    for(let i=0;i<40;i++){
      const a=Math.random()*TAU,r=24+Math.random()*14
      const c={id:this.seq++,x:p.x+sin(a)*r,z:p.z-cos(a)*r,a:0,hp:82,cd:1.4,hit:0,flash:0,walk:1,path:0}
      if(free(c.x,c.z,.65)&&s.players.every(q=>dist(c,q)>13)&&s.police.every(q=>dist(c,q)>5)&&(i>20||clear(c,p))){
        s.police.push(c);return
      }
    }
  }
  police(dt){
    const s=this.s,wanted=s.players.filter(p=>p.heat&&p.down<=0)
    if(!wanted.length){s.police.length=0;this.reinforce=0;return}
    this.reinforce-=dt
    if(this.reinforce<=0&&s.police.length<Math.min(12,wanted.reduce((n,p)=>n+p.heat+1,0))){
      this.dispatch(wanted[this.seq%wanted.length]);this.reinforce=1.95
    }
    for(const c of s.police){
      if(c.dead)continue
      c.cd-=dt;c.hit-=dt;c.flash-=dt;c.path-=dt
      const p=wanted.reduce((a,b)=>dist(a,c)<dist(b,c)?a:b)
      const d=dist(c,p),visible=clear(c,p)
      if(d>72){c.dead=1;continue}
      if(visible&&d<20)p.wanted=Math.max(4,p.wanted)
      if(!visible&&(c.path<=0||!c.goal)){
        c.goal=pursuit(c,p);c.path=.65
      }
      const target=visible?p:c.goal
      c.a=atan2(target.x-c.x,c.z-target.z)
      c.walk=d>5.8||!visible?1:0
      if(c.walk){
        const v=(4.05+.43*p.heat)*dt
        if(slide(c,sin(c.a)*v,-cos(c.a)*v,.31))c.path=0
      }
      for(const q of s.police)if(q!==c&&dist(q,c)<1.2)slide(c,(c.x-q.x)*dt*3,(c.z-q.z)*dt*3,.31)
      if(c.cd<=0&&visible&&d<19&&p.down<=0){
        c.cd=1.32+Math.random()*.95;c.flash=.13
        const hit=Math.random()<clamp(1.1-d*.035,.34,.95)
        this.event({type:'shot',gun:0,x:c.x,z:c.z,tx:p.x+(hit?0:1.3),tz:p.z,id:-1,hit})
        if(hit){
          p.hp=Math.max(0,p.hp-(p.car>=0?4:9));p.hurt=5
          if(!p.hp){
            if(p.car>=0){this.vacate(s.cars[p.car],p.id);p.car=-1}
            p.down=4;p.heat=0;p.wanted=0;s.cash=Math.max(0,s.cash-500)
            this.note(p.name+' was busted')
          }
        }
      }
    }
    s.police=s.police.filter(c=>!c.dead)
  }
  step(inputs,dt){
    const s=this.s;s.time+=dt
    for(const p of s.players)this.player(p,inputs[p.id]||empty(),dt)
    for(const p of s.players)if(p.car>=0){const c=s.cars[p.car];p.x=c.x;p.z=c.z;p.a=c.a}
    s.jobs.forEach((j,index)=>{
      j.cool=Math.max(0,j.cool-dt)
      if(j.owner<0)return
      const p=s.players.find(p=>p.id===j.owner),l=locations[index]
      if(!p||p.down||p.car>=0||dist(p,l)>3.7){
        this.note('Heist interrupted',j.owner);j.owner=-1;j.elapsed=0
      }else if((j.elapsed+=dt)>=l.duration){
        s.cash+=l.worth;this.alert(p,l.bank?3:2)
        this.event({type:'score',text:'+$'+l.worth.toLocaleString('en-US')+'  •  Lose the cops!'})
        j.cool=65;j.elapsed=0;j.owner=-1
      }
    })
    this.police(dt)
    for(const n of s.people){
      if(n.dead>0){n.dead=Math.max(0,n.dead-dt);continue}
      n.panic=Math.max(0,n.panic-dt)
      n.t=(n.t+4+dt*n.dir*(n.panic>0?4.7:1.35)/33.6)%4;sidewalk(n)
    }
  }
}
