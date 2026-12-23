import {rng} from './city.js'
const paths={
  bag:'<path d="M9 5V3h6v2M4 20V10a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v10q0 2-2 2H6q-2 0-2-2ZM8 10h8M7 21v-7h10v7m-4-7v2"/>',
  smoke:'<path d="M8 9h8v12H8zM8 13h8m-8 5h8M12 6c-7 0-4-6 0-4 2 2 7-2 8 2 0 2-2 3-4 2"/>',
  mask:'<path d="M4 21V10a8 8 0 0 1 16 0v11l-8 1ZM7 10h10v2l-3 1-2-1-2 1-3-1zm4 7h2"/>',
  shirt:'<path d="m3 5 6-2a3 3 0 0 0 6 0l6 2 2 6-5 1v9H6v-9l-5-1Z"/>',
  wrench:'<path d="M14 3a6 6 0 0 0-3 8l-8 7a2.4 2.4 0 0 0 3 3l7-8a6 6 0 0 0 8-7l-4 4-4-4 3-4Z"/>',
  cash:'<path d="M2 5h20v14H2ZM5 12h1m12 0h1"/><circle cx="12" cy="12" r="3"/>',
  fist:'<path d="m4 14 4 5v3h10v-4l3-5V6q-1-3-4-1v5-6q-2-3-4 0v6-7q-2-2-4 0v7-5q-3-2-4 1v4h7q2 3-2 4H7m-2-4q-4 1-1 4"/>',
  ammo:'<path d="M5 20V7l2-4 2 4v13Zm10 0V7l2-4 2 4v13ZM5 15h4m6 0h4"/>',
  home:'<path d="M2 11 12 3l10 8m-17-1v11h5v-7h4v7h5V10"/>',
  grenade:'<rect x="6" y="7" width="13" height="15" rx="6"/><path d="M10 7V3h6l6 7M7 12h11M7 17h11M12 9v11"/>',
  rifle:'<path fill="currentColor" stroke="none" d="M0 10h5l3-2h2V6h5v2h-2v1h6v1h5v2h-5v1h-5l1 4-3 1-1-5H9l-2 5H4l2-5-6 2Z"/>',
  hammer:'<path d="M3 21 15 9M8 7l5-5 9 9-5 5Z"/>',
  pin:'<path d="M19 10q0 4-7 12-7-8-7-12a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  edit:'<path d="m14 6 4 4M4 16 16 4q2-2 4 0t0 4L8 20l-6 2z"/>',
  play:'<path fill="currentColor" d="M5 4q0-2 2-1l14 8q2 1 0 2L7 21q-2 1-2-1Z"/>',
  team:'<circle cx="9" cy="7" r="3.7" fill="currentColor"/><path d="M2 20v-2q0-5 7-5t7 5v2Z" fill="currentColor"/><path d="M16 4a3.5 3.5 0 0 1 0 7m2 3q4 1 4 5v1h-2" stroke-width="2.5"/>',
  enter:'<path d="M13 3h7q1 0 1 1v16q0 1-1 1h-7M2 12h13m-5-5 5 5-5 5" stroke-width="2.4"/>',
  chev:'<path stroke-width="3.2" d="m8 5 7 7-7 7"/>',
  pad:'<path d="M8 6h8q5-1 6 7t-5 4l-2-2H9l-2 2q-6 4-5-3t6-8Zm-2 5h4m-2-2v4m7-1h.1m2.9-2h.1"/>',
  on:'<path fill="currentColor" d="M3 9h4l5-5v16l-5-5H3Z"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
  off:'<path fill="currentColor" d="M3 9h4l5-5v16l-5-5H3Z"/><path d="m16 9 6 6m0-6-6 6"/>',
  expand:'<path d="M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6"/>',
  x:'<path d="m5 5 14 14M19 5 5 19"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="5"/>',
  star:'<path stroke-width="1" fill="currentColor" d="m12 1 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z"/>',
  bank:'<path d="M2 9h20L12 3ZM5 12v6m5-6v6m5-6v6m5-6v6M2 21h20" stroke-width="2.2"/>',
  gem:'<path d="M2 9h20L12 21ZM2 9l4-5h12l4 5M9 9l3-5 3 5-3 11Z"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 5V3H3v13h2"/>',
  fire:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/>',
  run:'<circle cx="16" cy="4" r="2"/><path d="M4 10l4-4 5 2-4 6 5 3v5M2 19h4l3-5m4-6 3 5h5" stroke-width="2.5"/>',
  car:'<path d="m2 12 3-7h14l3 7v6H2ZM3 11h18M5 14h2m10 0h2M5 18v3m14 0v3"/>',
  brake:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3v1" stroke-width="3"/>',
  up:'<path d="M5 17 12 9l7 8M5 10l7-8 7 8" stroke-width="3"/>',
  pistol:'<path fill="currentColor" stroke="none" d="M1 6h22v5H11v4H8l-1 5H1l3-9H1Zm8 5-.7 3H10v-3Z"/>',
  smg:'<path fill="currentColor" stroke="none" d="M0 10h3l2-3h3V5h3v2h8v2h5v2h-5v2h-4l1 6-4 1-1-7H8l-1 6H3l1-6H0Z"/>',
  shotgun:'<path fill="currentColor" stroke="none" d="M0 12h4l3-3h17v2h-4v2h-8v-2H9l-3 4H4l1-2-5 4Z"/>'
}
export const icon=id=>'<i><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+paths[id]+'</svg></i>'
export function drawLogo(){
  const c=document.querySelector('#logo'),ctx=c.getContext('2d')
  const rand=rng(701)
  ctx.clearRect(0,0,960,676)
  function print(word,x,y,w,h,ink){
    ctx.save();ctx.font='400px Anton, Impact, sans-serif'
    const m=ctx.measureText(word),a=m.actualBoundingBoxAscent,d=m.actualBoundingBoxDescent
    const ww=m.actualBoundingBoxRight+m.actualBoundingBoxLeft
    ctx.translate(x,y+h);ctx.transform(w/ww,0,-.135*h/(a+d),h/(a+d),0,0)
    ctx.fillStyle=ink;ctx.fillText(word,m.actualBoundingBoxLeft,-d)
    ctx.restore()
  }
  print('CRIME',50,19,843,358,'#fff1d3')
  print('TOGETHER',18,397,875,256,'#ff9d2a')
  ctx.globalCompositeOperation='destination-out'
  for(let i=0;i<12400;i++){
    let x=rand()*960,y=rand()*676
    ctx.fillStyle='rgba(0,0,0,'+(rand()*.9)+')'
    ctx.fillRect(x,y,rand()**4*5+1,rand()**3*3+1)
    if(i%55===0){
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand()*45,y-rand()*12);ctx.lineTo(x+3,y+1.8);ctx.fill()
    }
  }
  ctx.globalCompositeOperation='source-over'
}
export class Sound{
  enabled=true
  unlock(){
    try{
      this.ctx ||= new (window.AudioContext||window.webkitAudioContext)()
      if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
    }catch{}
  }
  tone(freq,end,len,vol,type='sine',delay=0){
    if(!this.ctx||!this.enabled)return
    const a=this.ctx,t=a.currentTime+delay,o=a.createOscillator(),gain=a.createGain()
    o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+len)
    gain.gain.setValueAtTime(vol,t);gain.gain.exponentialRampToValueAtTime(.0001,t+len)
    o.connect(gain).connect(a.destination);o.start(t);o.stop(t+len+.01)
  }
  click(){this.tone(480,780,.085,.08)}
  shot(gun,vol){
    if(!this.ctx||!this.enabled)return
    const a=this.ctx,o=a.createBufferSource(),gain=a.createGain(),t=a.currentTime,len=gun===2?.31:.16
    const buf=a.createBuffer(1,Math.floor(len*a.sampleRate),a.sampleRate),samples=buf.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
    o.buffer=buf;gain.gain.setValueAtTime(.28*vol,t);gain.gain.exponentialRampToValueAtTime(.0001,t+len)
    o.connect(gain).connect(a.destination);o.start();this.tone(162,35,len,.29*vol,'triangle')
  }
  engine(speed){
    if(!this.ctx)return
    if(!this.motor){
      this.motor=this.ctx.createOscillator();this.gain=this.ctx.createGain();this.motor.type='triangle'
      this.motor.connect(this.gain).connect(this.ctx.destination);this.gain.gain.value=0;this.motor.start()
    }
    this.motor.frequency.setTargetAtTime(43+Math.abs(speed||0)*3,this.ctx.currentTime,.08)
    this.gain.gain.setTargetAtTime(speed===null||!this.enabled?0:.12,this.ctx.currentTime,.05)
  }
}
