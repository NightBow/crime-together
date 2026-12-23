import {Peer} from 'peerjs'
import {World} from './sim.js'
import {empty,sanitize,drive,dist,turn} from './city.js'
import {profile} from './sim.js'
const prefix='ct-palmv3-'
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const codegen=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>alphabet[n%alphabet.length]).join('')
export const clean=str=>String(str||'').replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,14)||'Rookie'

function wire(s){
  return JSON.stringify(s,(k,v)=>['goal','last','hold','route','origin','path','stalled','next','tracked','lost','look','b','dir','t'].includes(k)?undefined:typeof v==='number'?Math.round(v*1000)/1000:v)
}
function send(c,data){
  if(c.open&&c.dataChannel?.bufferedAmount<128000)c.send(data)
}
function merge(last,i){
  return {...i,order:i.order||last?.order||null,act:i.act||last?.act,reload:i.reload||last?.reload,select:i.select>=0?i.select:last?.select??-1,fire:i.fire||last?.fire}
}
export class Room{
  constructor(mode,name,code,cb){
    this.cb=cb;this.name=clean(name);this.id=0;this.guest=mode==='join';this.mode=mode
    this.links=new Map();this.inputs={};this.stamps={};this.timer=0;this.acc=0;this.pending=empty()
    this.code=mode==='host'?codegen():code
    if(!this.guest){
      this.world=new World(e=>{
        cb.event(e)
        for(const c of this.links.values())send(c,{event:e})
      })
      this.world.add(0,this.name,cb.save);this.s=this.world.s
    }
    if(mode==='solo')return
    const peer=this.peer=new Peer(this.guest?undefined:prefix+this.code,{secure:true,debug:0})
    this.timeout=setTimeout(()=>this.fail('Connection timed out. Check your network and the room code.'),22000)
    peer.on('open',()=>{
      if(this.guest){
        if(this.conn)return
        const c=this.conn=peer.connect(prefix+this.code,{reliable:true,serialization:'json',metadata:{name:this.name,save:profile(cb.save)}})
        c.on('data',packet=>{
          if(this.closed||!packet)return
          if(packet.ended){this.fail('The host ended the room.');return}
          if(packet.error){this.fail('This room already has four players.');return}
          if(packet.event){if(this.online)cb.event(packet.event);return}
          if(typeof packet.state==='string'&&packet.state.length<65536){
            this.lastUpdate=performance.now()
            if(!this.online){
              this.id=packet.slot
              this.s=JSON.parse(packet.state);this.ready()
            }else this.update(JSON.parse(packet.state))
          }
        })
        c.on('close',()=>this.fail('The host closed the room or lost connection.'))
        c.on('error',()=>this.fail('Lost connection to the host.'))
      }else if(!this.online)this.ready()
      else cb.info('Room reconnected')
    })
    peer.on('connection',c=>{
      if(this.guest||this.closed){c.close();return}
      let id,latest=empty()
      c.on('open',()=>{
        id=[1,2,3].find(k=>!this.links.has(k))
        if(!id){c.send({error:'This room already has four players.'});setTimeout(()=>c.close(),400);return}
        this.links.set(id,c)
        const name=clean(c.metadata?.name)
        this.world.add(id,name,c.metadata?.save||{});this.inputs[id]=empty();this.stamps[id]=performance.now()
        send(c,{slot:id,state:wire(this.s)})
        this.world.note(name+' joined the crew')
      })
      c.on('data',msg=>{
        if(!id||!msg||this.links.get(id)!==c)return
        latest=sanitize(msg)
        this.inputs[id]=merge(this.inputs[id],latest)
        this.stamps[id]=performance.now()
      })
      const leave=()=>{
        if(!id||this.links.get(id)!==c)return
        this.links.delete(id);this.world.remove(id);delete this.inputs[id]
        if(!this.closed)this.world.note('A player left the crew')
      }
      c.on('close',leave);c.on('error',leave)
      c.held=()=>({...latest,order:null,act:false,reload:false,select:-1})
    })
    peer.on('disconnected',()=>{
      if(this.closed||!this.online)return
      cb.info('Reconnecting to invite service…')
      clearTimeout(this.retry)
      this.retry=setTimeout(()=>{if(!peer.destroyed&&peer.disconnected)peer.reconnect()},2400)
    })
    peer.on('error',e=>{
      if(this.closed)return
      if(this.online&&['network','disconnected','socket-error','socket-closed','webrtc','peer-unavailable'].includes(e.type)){
        cb.info('Connection interrupted');return
      }
      this.fail(e.type==='peer-unavailable'?'Room not found. Check the code and make sure the host is playing.':e.type==='unavailable-id'?'That code is taken. Try creating a new room.':'Could not reach the room service. Check your connection or play solo.')
    })
  }
  ready(){
    if(this.closed)return
    clearTimeout(this.timeout);this.online=true
    // Some mobile browsers suspend a tab without an immediate WebRTC close event.
    if(this.guest)this.watch=setInterval(()=>{
      if(document.hidden){this.lastUpdate=performance.now();return}
      if(performance.now()-this.lastUpdate>8500)this.fail('No response from the host. Check that the host’s game is still open and try again.')
    },500)
    this.cb.ready()
  }
  fail(msg){if(!this.closed){this.close();this.cb.fail(msg)}}
  close(){
    this.closed=true;clearTimeout(this.timeout);clearTimeout(this.retry);clearInterval(this.watch)
    for(const c of this.links.values())send(c,{ended:true})
    this.peer?.destroy()
  }
  me(){return this.s?.players.find(p=>p.id===this.id)}
  update(s){
    const old=this.me()
    this.s=s
    const p=this.me()
    if(!p||!old||p.car!==old.car||p.down>0||dist(old,p)>3.6)return
    if(p.car>=0&&s.cars[p.car].driver!==p.id)return
    p.x+=(old.x-p.x)*.66;p.z+=(old.z-p.z)*.66
    if(p.car>=0){
      const c=s.cars[p.car]
      c.x=p.x;c.z=p.z;c.a+=turn(c.a,old.a)*.66;p.a=c.a
    }
  }
  tick(i,dt){
    this.timer+=dt
    if(this.guest){
      this.pending=merge(this.pending,i)
      if(this.timer>=1/30||i.order||i.act||i.select>=0||i.reload||i.fire!==this.lastFire){
        this.timer=0;send(this.conn,this.pending);this.pending=empty();this.lastFire=i.fire
      }
      drive(this.s,this.me(),i,dt);this.s.time+=dt
      return
    }
    this.inputs[0]=merge(this.inputs[0],i)
    this.acc+=dt
    while(this.acc>=1/60){
      for(const id of this.links.keys())if(performance.now()-this.stamps[id]>600)this.inputs[id]=empty()
      this.world.step(this.inputs,1/60)
      for(const [id,c] of this.links)this.inputs[id]=c.held()
      this.inputs[0]={...i,order:null,act:false,reload:false,select:-1,fire:this.acc>=2/60&&i.fire}
      this.acc-=1/60
    }
    if(this.timer>=1/15&&this.links.size){
      this.timer%=1/15
      const state=wire(this.s)
      for(const [slot,c] of this.links)send(c,{slot,state})
    }
  }
}
