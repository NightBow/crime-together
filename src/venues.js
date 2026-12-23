import {locations,homes,rides,strips,outskirts,LIMIT,free,onRoad,rng,dist,TAU,sin,cos} from './city.js'
const ink=0x162439,cream=0xffecd2,brass=0xffbb45,windowBlue=0x23536a
export function edges(box,trim,road,light,palm,paints,plaque){
  for(const l of locations.filter(l=>l.kind==='atm')){
    const {x,z,sz:s}=l
    trim(0x153745,x,1.31,z-.34*s,1.46,2.38,.82)
    trim(0x8bba91,x,1.36,z+.055*s,1.18,1.81,.14)
    trim(ink,x,1.64,z+.14*s,.98,.76,.15)
    light(0x70ffd2,x,1.64,z+.222*s,.82,.57,.024)
    trim(ink,x,.93,z+.18*s,.76,.12,.12)
    plaque('ATM','#163742','#b2ff6e',x,2.6,z+s*.14,1.57,.6,s<0?Math.PI:0)
  }
  const rand=rng(489)
  road(0x0995ab,0,-1,0,1600,1,1600)
  road(0xf1ce96,0,-.3,0,706,.38,706)
  road(0x87ac73,0,-.15,0,661,.22,661)
  road(0x525767,0,-.12,0,215,.24,215)
  for(const s of strips){
    const {x,z,a,width,len}=s
    const lane=(col,d,y,w,l)=>road(col,x+cos(a)*d,y,z-sin(a)*d,w,.016,l,a)
    lane(0xcbb391,0,-.024,width+2,len+2.2)
    lane(0x535c70,0,-.002,width,len+1.9)
    for(const k of [-1,1]){
      lane(0xffc24d,k*.18,.011,.145,len+.08)
      lane(0xeee5d3,k*(width/2-.68),.012,.16,len+.55)
    }
  }
  for(let a of [0,Math.PI/2])for(let k of [-1,1])
    road(0xeee0ce,cos(a)*k*LIMIT,.27,sin(a)*k*LIMIT,.65,.78,700,a)
  for(const b of outskirts){
    const {x,z,w,d,h,tint}=b
    road(0xcebdab,x,0,z,w+3,.11,d+3)
    box(paints[tint],x,h/2,z,w,h,d)
    for(let j=1.8;j<h;j+=3){
      trim(windowBlue,x,j,z,w+.08,1.45,d+.08)
      trim(cream,x,j-.85,z,w+.35,.26,d+.35)
    }
    trim(cream,x,h,z,w+.5,.45,d+.5)
    box(0x657182,x+w*.26,h+.61,z,3,1.21,2.7)
    for(let sign of [-1,1]){
      trim(ink,x,h/2,z+sign*d*.501,.3,h,.13)
      trim(ink,x+w*.26,1.52,z+sign*d*.51,2.5,3,.3)
      trim(0x317f87,x+w*.26,3,z+sign*d*.53,4,.45,1.1)
    }
  }
  for(let i=0;i<720;i++){
    const x=rand()*684-342,z=rand()*684-342
    if(Math.max(Math.abs(x),Math.abs(z))<114||onRoad(x,z,2.3)||!free(x,z,2)||locations.some(l=>dist(l,{x,z})<16))continue
    if(i%3===0)palm(x,z,5+rand()*4)
    else if(i%5===0){
      box(0x193852,x,3.5,z,.15,7,.15);light(0xffde99,x,7,z,.68,.4,.68)
    }
  }
}
export function venue(b,box,trim,road,light,plaque){
  const l=locations[b.site],{kind,x,z,sz:s}=l
  const accent=parseInt(l.color.slice(1),16),front=s===1?0:Math.PI
  const bank=l.bank,jewel=kind==='jewel',house=kind==='home'
  const paint=bank?0xf4c793:jewel?0x8d487e:house?0xe9a57c:kind==='dealer'?0x327c9f:0x994034
  const base=bank?0x16535b:jewel?0x4b2348:house?0x25515c:ink
  const local=(col,u,h,v,w,y,d,fn=trim)=>fn(col,x+u,h,z+v*s,w,y,d)
  // Real openings, with a matching collision shell in city.js.
  if(Math.max(Math.abs(x),Math.abs(z))>108)road(0xdac4a9,x,.022,z+s*4,21,.19,26)
  local(base,0,.099,0,14.8,.16,14.8)
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)
    local(jewel?(i+j)%2?0xedd7ce:0xf9e7d2:house?0xd48e59:(i+j)%2?0x94abae:0xacc0bc,i*2,.179,j*2,1.98,.026,1.98)
  local(paint,0,4.48+(b.h-4.48)/2,0,14.92,b.h-4.48,14.92,box)
  local(base,0,2.26,-7.24,14.95,4.52,.42,box)
  for(const k of [-1,1]){
    local(base,k*7.24,2.26,0,.42,4.52,14.9,box)
    local(paint,k*4.65,2.26,7.24,5.6,4.52,.42,box)
    local(windowBlue,k*4.65,2,7.48,5.08,2.9,.11)
    for(const u of [2.25,4.65,7])local(cream,k*u,2.1,7.59,.115,3.42,.17)
    local(accent,k*1.85,2.16,7.49,.14,4.31,.21,light)
    local(accent,k*6.99,1.1,0,.05,.09,14,light)
    local(cream,k*3.1,4.38,0,.48,.12,10,light)
    local(cream,k*6.9,2.2,0,.11,.1,14)
    for(let v of [-5,0,5])local(accent,k*6.9,2.8,v,.08,2,.1,light)
    for(let v of [-5,5])local(brass,k*6.6,2.2,v,.27,4.4,.29)
  }
  local(base,0,4.4,7.47,15,.52,1.4)
  local(accent,0,4.14,7.98,15,.085,.18,light)
  local(cream,0,b.h,0,15.36,.29,15.36)
  local(accent,0,b.h-.23,0,15.2,.19,15.2)
  for(let h=7.8;h<b.h-.5;h+=2.72)local(windowBlue,0,h,0,15,1.39,15)
  const edge=house?5:5.51
  local(base,0,edge,7.58,13.3,house?1.15:1.94,.26)
  const caption=kind==='dealer'?'COAST MOTORS':kind==='arms'?'GUN WORKS':l.title.toUpperCase()
  plaque(caption,'#142439',l.color,x,edge,z+s*7.727,12.9,house?1.06:1.77,front)
  const insideText=bank?'VAULT  •  01':jewel?'L U X E':kind==='arms'?'EQUIPMENT':house?'WARDROBE':kind==='threads'?'THREAD CLUB':kind==='repair'?'SERVICE':'SHOWROOM'
  plaque(insideText,'#142439',l.color,x,3.48,z-s*6.96,7.8,1.02,front)
  local(base,0,.208,4.73,3.35,.035,4.77)
  for(let k of [-1,1])local(accent,k*1.67,.23,4.73,.058,.015,4.77,light)
  if(jewel){
    local(base,4.8,.79,-5.15,3.25,1.2,1.1)
    local(cream,4.8,1.42,-5.15,3.34,.1,1.14)
    local(brass,4.8,1.53,-5.15,.8,.18,.3)
    for(const c of l.cases){
      trim(0x2f2240,c.x,.59,c.z,3.45,.82,1.36)
      trim(brass,c.x,.9,c.z,3.48,.09,1.39)
      trim(0x713259,c.x,1.025,c.z,3.31,.12,1.31)
      for(const d of [-1,1])light(0xffabd3,c.x,.37,c.z+d*.685,3.18,.052,.028)
    }
    for(const k of [-1,1])for(const h of [.85,1.7,2.55]){
      local(cream,k*6.69,h,0,.45,.14,7)
      for(let v=-3;v<4;v+=2)local(accent,k*6.67,h+.19,v,.2,.25,.47,light)
    }
  }else{
    const w=kind==='dealer'?3.3:5.6
    local(base,0,.76,-4.95,w,1.2,1.65)
    local(cream,0,1.39,-4.95,w+.12,.12,1.7)
    local(accent,0,.96,-4.11,w,.08,.03,light)
    local(ink,-.86,1.73,-4.83,.9,.62,.21)
    local(accent,-.86,1.76,-4.71,.77,.43,.03,light)
    if(bank){
      local(ink,0,1.58,-6.82,4.75,2.8,.32)
      local(0x7c909b,0,1.59,-6.6,4.4,2.54,.22)
      local(brass,0,2,-6.45,.3,1,.12)
      local(brass,0,2,-6.45,1,.3,.13)
      for(const k of [-1,1]){
        local(base,4.5*k,.74,0,4,1.17,1.4);local(cream,4.5*k,1.35,0,4.1,.15,1.52)
      }
    }else if(kind==='arms'){
      for(let k of [-1,1]){
        local(0x455269,k*3.92,2.17,-6.9,4.2,2.27,.19)
        for(let h of [1.94,2.62]){
          local(ink,k*3.92,h,-6.65,2.84,.175,.18)
          local(0x161a22,k*3.4,h-.19,-6.64,.22,.36,.18)
          local(0x9d6236,k*4.86,h,-6.62,.99,.29,.16)
          local(ink,k*3.9,h+.18,-6.63,.44,.15,.14)
        }
      }
      for(let k of [-1,1])for(let h of [1.44,2.1,2.77]){
        local(0x111c25,k*6.76,h,-1,.21,.22,3.14)
        local(0x8f8175,k*6.76,h-.17,-.48,.2,.47,.35)
        local(accent,k*6.63,h+.2,-.94,.14,.09,.52,light)
      }
    }else if(kind==='threads'){
      for(const k of [-1,1]){
        local(ink,k*5.93,2.62,0,.15,.12,10.2)
        for(let j=0;j<10;j++){
          const col=[0xe54345,0x9a63c4,0x186d76,cream,brass][j%5]
          local(col,k*5.93,1.74,j-4.5,1.14,1.44,.25)
          local(col,k*5.93,2.12,j-4.5,1.78,.5,.24)
          local(cream,k*5.93,2.44,j-4.5,.48,.19,.28)
        }
      }
    }else if(kind==='repair'){
      for(const k of [-1,1]){
        local(accent,k*4,.135,13,.17,.04,6.4,light)
        local(accent,0,.135,13+k*3.2,8,.04,.17,light)
        local(ink,k*4.5,1.1,1,1.76,1.8,3.5)
        for(let h of [.5,.95,1.4,1.85])local(brass,k*4.5,h,1,1.78,.08,3.53)
      }
      for(let u=-2;u<=2;u+=2)local(accent,u,.138,13,1.28,.05,.24,light)
      plaque('SELL CARS','#172c30','#8cf999',x-4.5,2,z+7.72*s,4.65,1.14,front)
    }else if(house){
      local(0x915334,0,1.58,-4.96,5.68,2.82,1.76)
      for(let u=-2;u<=2;u+=2){
        local(0xde995c,u,1.62,-4.04,1.68,2.5,.1)
        local(brass,u+.6,1.55,-3.93,.075,.58,.14)
      }
      local(0x0e5467,-4.46,.5,4.9,4,.61,1.72)
      local(0x00757e,-4.46,1.28,5.51,4,1.92,.54)
      for(let u of [-5.64,-4.46,-3.28]){
        local(0x209797,u,.79,4.59,1.12,.55,1.3)
        local(0x31a9a0,u,1.43,5.09,1.12,.97,.28)
      }
      for(const k of [-1,1]){
        local(0x137678,-4.46+k*1.82,1.14,4.77,.4,1.07,1.85)
        local(k===1?brass:cream,-4.46+k*1.13,1.46,4.67,.76,.74,.39)
        local(cream,4.72,1.24,5.18+k*.72,2.3,.32,.99)
        local(0x354656,4.72,.67,4.61+k*.72,3.35,.84,1.55)
        local(0xd56038,4.72,1.13,3.8+k*.72,3.34,.29,1.42)
        local(0xb9f4db,k*4.57,2.72,6.96,4.34,2.93,.09)
        local(0xffba58,k*4.57,3.33,6.88,4.22,1.64,.07)
        local(0xe57852,k*4.57,2.64,6.8,4.22,.28,.06)
        local(cream,k*4.57,2.72,6.73,.126,2.93,.13)
        local(cream,k*4.57,2.72,6.73,4.36,.12,.12)
        local(0x8b4428,k*2.04,2.25,6.99,.21,4.5,.24)
      }
      for(const u of [-6.25,6.25]){
        local(0xc1744d,u,.58,1.2,.94,.84,.94)
        for(let j=-1;j<=1;j++)local(j?0x349769:0x197d59,u+j*.3,1.34,1.2+j*.2,.39,1.86-.6*Math.abs(j),.48)
      }
      plaque('EXIT','#163b44','#8dffdc',x,4.07,z+6.96*s,2.5,.63,front)
      local(ink,4.6,1.62,7.74,4.65,3,.2)
      for(let h=.32;h<3;h+=.31)local(0x41707b,4.6,h,7.91,4.4,.24,.15)
      plaque('GARAGE','#112e3d','#75ffdb',x+4.6,3.38,z+s*7.94,4.59,.81,front)
      for(const k of [-1,1])local(accent,4.6+k*2.25,.182,9.1,.1,.02,2.3,light)
      local(0x4b7d7c,0,.207,-1,6,.024,4.5)
      for(const k of [-1,1]){
        local(0x6bcac8,k*4.6,2.39,-6.85,3.33,2.23,.16)
        local(cream,k*4.6,2.39,-6.68,.11,2.23,.13)
        local(cream,k*4.6,2.39,-6.65,3.33,.1,.12)
      }
      for(const u of [-4,4]){
        local(0xcf744c,u,.65,-5.8,2.1,1.1,1.5)
        local(0x3c985c,u,1.72,-5.8,1.75,1.65,1.34)
      }
    }
  }
}
