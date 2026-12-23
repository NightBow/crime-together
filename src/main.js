import {openWheel,wheeling,commitWheel,wheelMove,dismiss} from './wheel.js'
import {profile} from './sim.js'
import {catalog,openMap} from './catalog.js'
import {Room,clean} from './net.js'
import {clamp,turn,empty,dist,nearest,homes} from './city.js'
import {View} from './view.js'
import {icon,drawLogo,Sound} from './art.js'
import {$,touch,hud,toast,hit,waypoint} from './hud.js'

const sound=new Sound(),canvas=$('#city'),overlay=$('#overlay')
let room,view,playing=false,yaw=0,pitch=.173,modal='',previousCar=-1,last=0,runId=0,driveLook=0,lastAI=0
const stored=(key,value)=>{try{if(value===undefined)return localStorage.getItem('ct.'+key);localStorage.setItem('ct.'+key,value)}catch{}}
// Prevent double-tap, text-field and pinch zoom without blocking simultaneous controls.
const cancelZoom=e=>{if(e.cancelable)e.preventDefault()}
for(const name of ['gesturestart','gesturechange','gestureend','dblclick'])document.addEventListener(name,cancelZoom,{passive:false,capture:true})
document.addEventListener('touchmove',e=>{if(e.touches.length>1)cancelZoom(e)},{passive:false,capture:true})
document.addEventListener('touchstart',e=>{if(e.touches.length>1)cancelZoom(e)},{passive:false,capture:true})
let lastTap=0
document.addEventListener('touchend',e=>{
  const t=performance.now()
  if(t-lastTap<340&&!e.target.closest('button,input,label,#bigmap,#interact'))cancelZoom(e)
  lastTap=t
},{passive:false,capture:true})
let snapshot='',lastDown=false
function loadProfile(){try{return profile(JSON.parse(stored('career')||'{}'))}catch{return profile()}}
function persist(p){
  const value=JSON.stringify(profile(p))
  if(value!==snapshot){stored('career',value);snapshot=value}
}
$('#nickname').value=clean(stored('name')||'Rookie')
$('#nickname').addEventListener('focus',e=>e.target.select())
sound.enabled=stored('mute')!=='1'
function audioIcon(){
  $('#audio').innerHTML=icon(sound.enabled?'on':'off')
  $('#audio').ariaLabel=sound.enabled?'Mute sound':'Enable sound'
  if($('#volume'))$('#volume').textContent='Sound '+(sound.enabled?'on':'off')
}
function volume(){sound.enabled=!sound.enabled;stored('mute',sound.enabled?'0':'1');audioIcon();sound.click()}
audioIcon()
$('#audio').onclick=volume
document.addEventListener('pointerdown',()=>sound.unlock(),{passive:true})
document.addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('#touch'))sound.click()})
drawLogo()
document.fonts.load('400px Anton').then(drawLogo).catch(()=>{})
const key=new Set()
let axes={x:0,y:0},drag=null,mouse=false,one=empty(),sprint=false,firing=false
function clearKeys(){
  dismiss();fireDrag=null;key.clear();axes={x:0,y:0};mouse=sprint=firing=false;drag=null;one=empty()
  $('#stick div').style.transform=''
}
function lock(){
  if(!touch&&playing&&!modal&&!document.pointerLockElement&&canvas.requestPointerLock){
    try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
  }
}
function hide(relock=true){
  overlay.hidden=true;modal='';clearKeys()
  if(relock)lock()
}
function show(title,html,kind){
  clearKeys();modal=kind;$('#dialog').dataset.mode=kind;document.exitPointerLock?.();sound.engine(null)
  $('#body').innerHTML='<h2>'+title+'</h2>'+html
  overlay.hidden=false;$('#dialog').scrollTop=0
}
function close(){
  if(modal==='wait'){room?.close();room=null}
  if(modal==='guide'&&playing){pause();return}
  hide()
}
$('#close').onclick=close
overlay.onclick=e=>{if(e.target===overlay)close()}
const btn=(id,txt,style='dark')=>'<button class="action '+style+'" id="'+id+'">'+txt+'</button>'
function guide(){
  const ctl=touch?
    [['Move or steer','Left stick'],['Look around','Swipe the city'],['Shoot and aim','Drag gold trigger'],['Run or brake','Tap run · Hold brake'],['Enter, exit or rob','Tap the prompt'],['Gear or reload','Drag bag · Tap ammo'],['Open city map','Tap radar']]:
    [['Move or drive','WASD or arrows'],['Look around','Mouse or right drag'],['Shoot','Left click or Space'],['Run or brake','Tap or hold Shift'],['Enter, exit or rob','E'],['Weapon or reload','Q · 1–8 or R'],['City map or menu','M or Esc']]
  show('How to play','<p>Open your map and mark a destination. Walk through a store’s front door. Smash lit jewelry cases or start a bank heist beside the vault and stay there for five seconds.</p>'+
  ctl.map(([a,b])=>'<div class="row"><span>'+a+'</span><span>'+b+'</span></div>').join('')+
  '<p>Hold the bag or Q, drag toward a slot, then release. Select fists to punch or the mask to cover or reveal your face. Drive with the stick or WASD and aim independently. Buy guns and ammo at Gun Works, clothes at Thread Club and cars at Coast Motors.</p><p>Open your home menu to change clothes or store gear. Spawn a car at the garage, walk to its trunk and pack spares for quick swaps. Take stolen cars to the green bay at Bay Customs to sell.</p><p>Witnesses can call police. Vaults and display cases trigger alarms. Use cover or smoke to escape and secure your money. SWAT responds at four stars. Getting busted costs up to $500 and any unsecured loot.</p><p>Red stars mean police remember you. One matching detail can restart a chase. Change every listed detail out of sight to clear your record. For a car, get into a different vehicle.</p><p>Invite up to three friends using a room code. Keep the host’s game open. Each crew member earns the full payout. Your wallet, equipment and property save in this browser. Get in a friend’s stopped car to ride along. There’s no friendly fire.</p>'+btn('got','Got it','aqua'),'guide')
  $('#got').onclick=close
}
$('#guide').onclick=guide
async function fullscreen(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
    else throw 0
  }catch{if(playing)toast('Full screen unavailable');else show('Full screen','<p>To play full screen on iOS, use Share and choose Add to Home Screen. Open the game from its new icon.</p>','message')}
}
$('#full').onclick=fullscreen
function pause(){
  show(room.mode==='solo'?'Paused':'Game menu',(room.code?'<p>Online play continues while this menu is open.</p>':'')+
    btn('resume','Resume','gold')+(room.code?btn('friends','Room · '+room.code,'aqua'):'')+
    btn('help','How to play')+btn('volume','Sound')+btn('screen','Full screen')+btn('leave',room.mode==='host'?'End room':'Main menu'),'pause')
  audioIcon()
  $('#volume').onclick=volume;$('#resume').onclick=close;$('#help').onclick=guide;$('#screen').onclick=fullscreen;$('#leave').onclick=quit
  if($('#friends'))$('#friends').onclick=invite
}
function quit(){
  if(playing&&room?.me())persist(room.me())
  waypoint(-1)
  runId++;clearInterval(background);playing=false;room?.close();room=null;hide(false);document.exitPointerLock?.()
  sound.engine(null);$('#hud').hidden=true;$('#lobby').hidden=false;canvas.style.visibility='hidden'
  if(view){view.cache.clear();view.bullets=[];view.drawn=null}
  if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
}
function invite(){
  const code=room.code
  show('Your room','<p>Give friends this code or send them the invite link. Keep the host’s game open.</p><output id="roomcode">'+code+'</output><p id="roster"></p>'+
    btn('copy',icon('copy')+'Copy invite link','aqua')+'<input id="linkbox" readonly hidden aria-label="Invite link">'+btn('back','Back to game','gold'),'invite')
  $('#back').onclick=close
  $('#copy').onclick=async()=>{
    const link=(location.protocol==='file:'?'https://nightbow.github.io/crime-together/':location.href.split('#')[0])+'#room='+code
    const copy=$('#copy')
    try{await navigator.clipboard.writeText(link);copy.textContent='Link copied!'}catch{
      if(!$('#linkbox'))return
      $('#linkbox').hidden=false;$('#linkbox').value=link;$('#linkbox').select();copy.textContent='Select and copy below'
    }
  }
}
function cityMap(){openMap(room.s,room.me(),yaw,show,close)}
function shop(kind,index){
  const p=room.me()
  if(p.down>0)return
  catalog(room.s,p,kind,index,show,(category,item)=>{
    hide()
    if(category==='exit')one.act=true
    else one.order={kind:category,item}
  })
}
function join(code=''){
  show('Join room','<p>Enter the six-character code from your host.</p><form id="joinform"><label class="joinname">Player name<input id="joinname" aria-label="Your player name" maxlength="14" autocomplete="off"></label><input id="code" autocomplete="off" maxlength="6" aria-label="Room code" placeholder="ABC123" required><p id="error"></p>'+btn('submit','Join room','aqua')+'</form>','join')
  $('#joinname').value=$('#nickname').value
  $('#code').value=code
  if(!code)$('#code').focus()
  $('#joinform').onsubmit=e=>{
    e.preventDefault()
    const value=$('#code').value.trim().toUpperCase()
    if(!/^[A-Z0-9]{6}$/.test(value)){$('#error').textContent='Use six letters or numbers.';return}
    $('#nickname').value=$('#joinname').value;start('join',value)
  }
}
function event(e){
  if(!playing||!room)return
  const p=room.me()
  if(e.type==='shot'){
    if(e.id===p.id&&e.hit)hit()
    if(e.gun===6){if(e.hit&&dist(p,e)<15)sound.tone(110,24,.11,.17,'triangle');return}
    if(dist(p,e)<56){view.shot(e);sound.shot(e.gun,clamp(1-dist(p,e)/55,.05,1))}
  }else if(e.type==='glass'||e.type==='blast'){
    if(dist(p,e)>105)return
    view.effect(e)
    if(e.type==='glass')for(let i=0;i<5;i++)sound.tone(2000+i*370,630,.19,.033,'triangle',i*.031)
    else{sound.shot(2,1.3);sound.tone(134,25,.74,.35,'triangle')}
  }else if(e.type==='score'&&e.id===p.id){
    toast(e.text,4000)
    for(let i=0;i<3;i++)sound.tone([523,659,784][i],920,.27,.1,'sine',i*.09)
  }else if(e.type==='note'&&(e.id===p.id||e.id<0))toast(e.text)
  else if(e.type==='reload'&&e.id===p.id)sound.tone(210,62,.21,.1,'square')
}
function start(mode,code=''){
  sound.unlock()
  const name=clean($('#nickname').value)
  $('#nickname').value=name;stored('name',name)
  hide(false)
  try{
    view ||= new View(canvas,touch)
    view.resize()
  }catch(e){
    console.error(e);show('3D view unavailable','<p>Enable WebGL 2 and hardware acceleration, then reload the game in a recent browser.</p>','error');return
  }
  if(mode!=='solo')show(mode==='host'?'Creating room':'Joining room','<p>Connecting to the room service…</p>'+btn('cancel','Cancel'),'wait')
  if($('#cancel'))$('#cancel').onclick=close
  function ready(){
    hide(false);playing=true;lastDown=false;yaw=room.me().a;pitch=.173;previousCar=-1;lastAI=0
    $('#lobby').hidden=true;$('#hud').hidden=false;canvas.style.visibility='visible'
    if(mode==='host')invite()
    else{lock();toast(mode==='solo'?homes[room.me().home].name+' · '+(touch?'Tap radar for shops and heists':'Press M for shops and heists'):'Joined room '+room.code,3600)}
    last=performance.now()
    const gen=++runId
    const frame=t=>{if(gen!==runId||!playing)return;loop(t);requestAnimationFrame(frame)}
    requestAnimationFrame(frame)
  }
  const fail=msg=>{
    quit();show('Room unavailable','<p>'+msg+'</p>'+btn('retry','Try again','aqua')+btn('offline','Play solo'),'error')
    $('#retry').onclick=()=>mode==='join'?join(code):start('host');$('#offline').onclick=()=>start('solo')
  }
  try{room=new Room(mode,name,code,{event,ready,fail,info:toast,save:loadProfile()});if(mode==='solo')ready()}catch(e){console.error(e);fail('Could not start the session.')}
}
$('#solo').onclick=()=>start('solo')
$('#host').onclick=()=>start('host')
$('#join').onclick=()=>join()
$('#pause').onclick=pause
$('#invite').onclick=invite
$('#radar').onclick=cityMap
function act(){
  if(!playing||modal||wheeling())return
  const op=nearest(room.s,room.me())
  if(op&&['arms','dealer','garage','home','threads','jewel','trunk','sell'].includes(op.kind)){shop(op.kind,op.index);return}
  one.act=true
}
$('#interact').onclick=act;$('#use').onclick=act
$('#switch').onclick=()=>gear()
function gear(e){
  if(!playing||modal)return
  mouse=firing=one.fire=false
  openWheel(room.me(),item=>one.select=item,e)
}
$('#bag').onpointerdown=e=>{e.preventDefault();gear(e)}
$('#ammo').onclick=()=>one.reload=true
let fireDrag=null
$('#fire').onpointerdown=e=>{
  if(fireDrag)return
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId)
  fireDrag={id:e.pointerId,x:e.clientX,y:e.clientY}
  firing=one.fire=true
}
$('#fire').onpointermove=e=>{
  if(e.pointerId!==fireDrag?.id)return
  look(e.clientX-fireDrag.x,e.clientY-fireDrag.y,.007)
  fireDrag.x=e.clientX;fireDrag.y=e.clientY
}
$('#fire').onpointerup=$('#fire').onpointercancel=$('#fire').onlostpointercapture=e=>{
  if(e.pointerId===fireDrag?.id){firing=false;fireDrag=null}
}
$('#sprint').onpointerdown=e=>{
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId)
  sprint=room.me().car>=0||!sprint
}
$('#sprint').onpointerup=$('#sprint').onpointercancel=$('#sprint').onlostpointercapture=()=>{
  if(room?.me()?.car>=0)sprint=false
}
let stick
function joystick(e){
  if(e.pointerId!==stick)return
  const r=$('#stick').getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2
  const k=Math.max(r.width*.34,Math.hypot(dx,dy))
  axes.x=dx/k;axes.y=-dy/k
  $('#stick div').style.transform='translate('+axes.x*r.width*.33+'px,'+-axes.y*r.height*.33+'px)'
}
$('#stick').onpointerdown=e=>{stick=e.pointerId;e.currentTarget.setPointerCapture(stick);joystick(e)}
$('#stick').onpointermove=joystick
$('#stick').onlostpointercapture=$('#stick').onpointerup=$('#stick').onpointercancel=e=>{
  if(e.pointerId===stick){stick=null;axes={x:0,y:0};$('#stick div').style.transform=''}
}
function look(x,y,f){
  if(Math.abs(x)+Math.abs(y)<.2)return
  yaw+=x*f;pitch=clamp(pitch+y*f*.59,-.105,.59);driveLook=1.32
}
canvas.onpointerdown=e=>{
  if(!playing||modal)return
  if(wheeling()){commitWheel();dismiss();return}
  if(e.pointerType==='mouse'&&e.button===0){one.fire=true;mouse=true;lock()}
  if(!document.pointerLockElement){drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{canvas.setPointerCapture(e.pointerId)}catch{}}
}
document.addEventListener('pointerup',release);document.addEventListener('pointercancel',release)
function release(e){if(drag?.id===e.pointerId)drag=null;if(e.pointerType==='mouse')mouse=false}
canvas.onpointermove=e=>{
  if(!playing||modal||drag?.id!==e.pointerId||document.pointerLockElement)return
  look(e.clientX-drag.x,e.clientY-drag.y,e.pointerType==='mouse'?.005:.007)
  drag.x=e.clientX;drag.y=e.clientY
}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&playing&&!modal){if(wheeling())wheelMove(e.movementX,e.movementY);else look(e.movementX,e.movementY,.0028)}})
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&playing&&!modal&&!touch)pause()})
canvas.oncontextmenu=e=>e.preventDefault()
window.addEventListener('keydown',e=>{
  const k=e.code
  if(k==='Escape'&&!e.repeat){if(wheeling())dismiss();else if(modal)close();else if(playing)pause();return}
  if(k==='KeyQ'&&playing&&!e.repeat){gear();return}
  if(k==='KeyM'&&playing&&!e.repeat){if(modal==='map')close();else if(!modal)cityMap();return}
  if(!playing||modal)return
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault()
  key.add(k)
  if(e.repeat)return
  if((k==='ShiftLeft'||k==='ShiftRight')&&room.me().car<0)sprint=!sprint
  if(k==='Space')one.fire=true
  if(k==='KeyE')act()
  if(k==='KeyR')one.reload=true
  if(['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8'].includes(k))one.select=+k.at(-1)-1
  if(k==='KeyP')pause()
})
window.addEventListener('keyup',e=>{key.delete(e.code);if(e.code==='KeyQ')commitWheel()})
window.addEventListener('blur',()=>{clearKeys();if(playing&&!modal&&room.mode==='solo')pause()})
window.addEventListener('resize',()=>{if(view){view.drawn=null;view.resize()}})
window.addEventListener('pagehide',()=>{if(room)quit()})
let background
document.addEventListener('visibilitychange',()=>{
  clearInterval(background)
  if(document.hidden){
    clearKeys();sound.engine(null)
    if(playing&&room.mode==='host')background=setInterval(()=>{
      if(!playing||room?.mode!=='host')return
      const now=performance.now()
      room.tick({...empty(),a:yaw},clamp((now-last)/1000,.001,.2));last=now
    },100)
  }else if(playing&&room.guest)room.lastUpdate=performance.now()
})
const held=(a,b)=>+(key.has(a)||key.has(b))
function loop(t){
  const dt=clamp((t-last)/1000,.001,.1);last=t
  const p=room.me(),auto=p.car>=0
  if(lastDown&&!p.down){yaw=p.a;pitch=.173}
  lastDown=p.down>0
  if(lastDown){dismiss();sprint=false}
  if(lastDown&&modal&&room.mode!=='solo')hide(false)
  if(p.car!==previousCar){
    yaw=p.a;driveLook=0;pitch=.173;previousCar=p.car;sprint=false
  }
  if(auto){
    driveLook-=dt
    if(firing||mouse||key.has('Space'))driveLook=1.32
    if(driveLook<=0)yaw+=turn(yaw,p.a)*(1-Math.exp(-8*dt))
  }
  let i=empty()
  if(!modal){
    i={...one,a:yaw,x:clamp(axes.x+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),-1,1),
      y:clamp(axes.y+held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),-1,1),
      run:sprint||auto&&!!held('ShiftLeft','ShiftRight'),fire:!wheeling()&&(firing||mouse||key.has('Space')||one.fire)}
    if(auto&&Math.abs(i.x)>.15&&!i.fire&&!drag)driveLook=0
  }else i.a=yaw
  one=empty()
  if(!modal||room.mode!=='solo')room.tick(i,dt)
  if(p.heat&&!modal&&t-lastAI>3800){
    lastAI=t;sound.tone(530,830,.41,.034,'triangle');sound.tone(830,530,.42,.035,'triangle',.36)
  }
  persist(p)
  if(!modal)sound.engine(p.car>=0?room.s.cars[p.car].v:null)
  if(modal&&room.mode==='solo'&&view.drawn===modal)return
  view.drawn=modal
  view.render(room.s,p,yaw,pitch,dt,room.guest)
  $('#sprint').classList.toggle('active',sprint)
  hud(room,p,yaw,view)
}
const inviteCode=()=>location.hash.match(/^#room=([A-Z0-9]{6})$/i)?.[1]?.toUpperCase()
if(inviteCode())join(inviteCode())
window.addEventListener('hashchange',()=>{if(!playing&&inviteCode())join(inviteCode())})
if(__DEV__)Object.assign(window,{turnTo:a=>yaw=a,debugGame:()=>({room,view,modal,yaw,playing,act})})

