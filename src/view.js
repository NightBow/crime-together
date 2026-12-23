import {outfits,masks} from './kit.js'
import {venue,edges} from './venues.js'
import {inside,onRoad} from './city.js'
import * as T from 'three'
import {roads,blocks,buildings,locations,rides,colors,wall,dist,clamp,turn,sin,cos,TAU,rng} from './city.js'

const V=T.Vector3,PI=Math.PI, black=0x182033,white=0xfff4df,navy=0x253653,glass=0x235069
const cube=new T.BoxGeometry(),sphere=new T.IcosahedronGeometry(.5,1), tube=new T.CylinderGeometry(.5,.5,1,10),orb=new T.SphereGeometry(.5,12,9)
const canopy=cube.clone()
for(let p=canopy.attributes.position,i=0;i<p.count;i++)if(p.getY(i)>0){p.setX(i,p.getX(i)*.87);p.setZ(i,p.getZ(i)*.62+.06)}
canopy.computeVertexNormals()
const wheel=new T.CylinderGeometry(.5,.5,1,14).rotateZ(PI/2)
const shadow=new T.CircleGeometry(.5,18).rotateX(-PI/2)
const palmGeo=(()=>{
  const pts=[]
  for(let i=0;i<7;i++){
    const t=i/6,w=.48*sin(PI*t),y=3*t-4.35*t*t
    pts.push(t*3.9,y-.18,-w,t*3.9,y,0,t*3.9,y-.18,w)
  }
  const g=new T.BufferGeometry(),ix=[]
  for(let i=0;i<18;i+=3)ix.push(i,i+1,i+3,i+3,i+1,i+4,i+1,i+2,i+4,i+4,i+2,i+5)
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals();return g
})()
function material(color,opts={}){return new T.MeshLambertMaterial({color,flatShading:true,...opts})}
function sky(scene){
  const dome=new T.Mesh(new T.SphereGeometry(410,32,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,vertexShader:`varying vec3 ray;
    void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 ray;
    void main(){ vec3 d=normalize(ray);float h=max(0.,d.y);
      vec3 c=mix(vec3(1.,.63,.38),vec3(.97,.42,.48),smoothstep(0.,.21,h));
      c=mix(c,vec3(.12,.56,.74),smoothstep(.12,.61,h));
      c=mix(c,vec3(.055,.25,.52),smoothstep(.52,1.,h));
      float s=length(d-normalize(vec3(.16,.22,-1.)));
      c+=vec3(.94,.56,.08)*pow(max(0.,1.-s*1.95),4.);
      c=mix(c,vec3(1.,.94,.64),1.-smoothstep(.092,.094,s));
      gl_FragColor=vec4(c,1.);
    }`
  }))
  dome.renderOrder=-5;scene.add(dome);return dome
}
function sign(text,bg,ink){
  const c=document.createElement('canvas');c.width=512;c.height=96
  const ctx=c.getContext('2d')
  ctx.fillStyle=bg;ctx.fillRect(0,0,512,96)
  ctx.fillStyle=ink;ctx.font='66px Anton, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(text,256,52,485)
  ctx.fillRect(6,4,500,3);ctx.fillRect(6,89,500,3)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return new T.MeshBasicMaterial({map:t})
}
const dummy=new T.Object3D(),color=new T.Color()
class Batch {
  constructor(scene,geometry,mat,size,cast=false,receive=true){
    this.mesh=new T.InstancedMesh(geometry,mat,size);this.mesh.castShadow=cast;this.mesh.receiveShadow=receive
    this.mesh.frustumCulled=false;scene.add(this.mesh)
    this.mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*size),3)
    this.used=0
  }
  add(colorValue,x,y,z,w,h,d,a=0,rx=0,rz=0){
    if(this.used>=this.mesh.instanceMatrix.count)throw Error('Scene batch full: '+this.used)
    dummy.position.set(x,y,z);dummy.rotation.set(rx,a,rz,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix()
    this.mesh.setMatrixAt(this.used,dummy.matrix)
    this.mesh.setColorAt(this.used++,color.set(colorValue))
  }
  split(scene){
    // Separate static city blocks so the renderer can skip entire streets behind the player.
    const src=this.mesh,bins=new Map(),matrix=new T.Matrix4()
    for(let i=0;i<this.used;i++){
      src.getMatrixAt(i,matrix)
      const key=Math.floor(matrix.elements[12]/55)+','+Math.floor(matrix.elements[14]/55)
      if(!bins.has(key))bins.set(key,[])
      bins.get(key).push(i)
    }
    for(const ids of bins.values()){
      const dst=new T.InstancedMesh(src.geometry,src.material,ids.length)
      dst.castShadow=src.castShadow;dst.receiveShadow=src.receiveShadow
      ids.forEach((i,k)=>{
        src.getMatrixAt(i,matrix);src.getColorAt(i,color)
        dst.setMatrixAt(k,matrix);dst.setColorAt(k,color)
      })
      dst.computeBoundingSphere();dst.userData.city=true;scene.add(dst)
    }
    scene.remove(src);src.dispose()
  }
  done(){
    const m=this.mesh;m.count=this.used
    for(let attr of [m.instanceMatrix,m.instanceColor]){
      attr.clearUpdateRanges();if(this.used)attr.addUpdateRange(0,this.used*attr.itemSize);attr.needsUpdate=true
    }
    this.used=0
  }
}
function landscape(scene){
  const r=rng(72843)
  const mat=material(0xffffff),lit=new T.MeshBasicMaterial(),wallBatch=new Batch(scene,cube,mat,4100,true),trimBatch=new Batch(scene,cube,mat,15000)
  const roadBatch=new Batch(scene,cube,mat,5500,false,true),lightBatch=new Batch(scene,cube,lit,3300,false,false)
  const trees=new Batch(scene,tube,mat,1200,true),leaves=new Batch(scene,palmGeo,material(0xffffff,{side:T.DoubleSide}),4400,true)
  const bushes=new Batch(scene,sphere,mat,650,true)
  const box=(...args)=>wallBatch.add(...args),trim=(...args)=>trimBatch.add(...args),road=(...args)=>roadBatch.add(...args),light=(...args)=>lightBatch.add(...args)
  const palm=(x,z,h)=>{
    trees.add(0x995941,x,h/2,z,.37,h,.37)
    trees.add(0xa3a347,x,h-.3,z,.61,.79,.61)
    for(let i=0;i<9;i++)leaves.add([0x167463,0x2f9561,0x489343,0x116354][i%4],x,h,z,.79+r()*.25,1,1,i*2.4,0,(i%3)*.22)
  }
  const signCache=new Map(),places=new Map()
  function plaque(text,bg,fg,x,y,z,w,h,angle){
    if(!places.has(text))places.set(text,[])
    if(!signCache.has(text))signCache.set(text,sign(text,bg,fg))
    places.get(text).push({x,y,z,w,h,angle})
  }
  for(let a of [0,PI/2]){
    const line=(col,x,y,z,w,h,d)=>road(col,x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a),w,h,d,a)
    for(let n of roads){
      for(let o of [-75,-25,25,75]){
        for(let side of [-1,1]){
          line(0xffc45e,n+side*.14,.012,o,.12,.02,33)
          line(0xe9e0d3,n+side*6.3,.015,o,.14,.018,33)
          for(let j=-3;j<=3;j++)line(white,n+j*1.6,.014,o+side*16.95,.76,.017,2.3)
        }
      }
    }
  }
  for(const {x,z,park} of blocks){
    road(0xe0c7b0,x,.013,z,36.6,.22,36.6)
    road(0xf6ddc3,x,.037,z,36.25,.215,36.25)
    for(let o of [-1,1])for(let t of [-1,1]){
      palm(x+o*15.65,z+t*15.5,5.6+r()*2.1)
      const px=x+o*17.65,pz=z+t*11.8
      trees.add(0x33445c,px,2.72,pz,.14,5.2,.14)
      trim(navy,px+o*.52,5.3,pz,1.22,.16,.28)
      light(0xffe4aa,px+o*.93,5.19,pz,.58,.09,.29)
      trim(0xc65244,x+o*12.2,.48,z+t*17.9,.35,.77,.35)
    }
    if(park){
      road(0x7fbd66,x,.14,z,29,.1,29)
      for(let a of [0,PI/2])road(0xf6cf9e,x,.17,z,2.6,.09,29,a)
      for(let i=0;i<18;i++){
        let px=x+(r()-.5)*27,pz=z+(r()-.5)*27
        if(Math.abs(px-x)<3||Math.abs(pz-z)<3)continue
        trees.add(0x855244,px,1.3,pz,.44,2.5,.44)
        bushes.add(i%2?0x329360:0x70a648,px,3.25,pz,3+r(),3+r()*2,3)
      }
      continue
    }
  }
  const paints=[0xebb484,0xf9d5b1,0x6dc3bc,0xdf8779,0xf3c064,0xa397c6,0xe88863,0x8db5d0]
  const accents=[0xd85638,0x338996,0xfbb641,0x995468,0x33797b]
  edges(box,trim,road,light,palm,paints,plaque)
  for(let b of buildings){
    if(b.site>=0){venue(b,box,trim,road,light,plaque);continue}
    const {x,z,w,d,h,sz,sx,site}=b,bank=site===0,jewel=site===1
    const paint=bank?0xffd99e:jewel?0x884577:paints[b.tint],edge=bank?0x1b5c5b:jewel?0xff96c2:accents[b.tint%5]
    box(paint,x,h/2,z,w,h,d)
    trim(edge,x,h-.34,z,w+.38,.36,d+.38);trim(white,x,h+.03,z,w+.22,.26,d+.22)
    box(0x81919a,x+3,h+.64,z+2,3.2,1.22,3.2)
    if(b.tower){
      let ht=9+Math.floor(r()*6)*3
      box(0x528198,x,h+ht/2,z,11,ht,11)
      for(let i=1;i<=ht/3;i++)trim(paint,x,h+i*3,z,11.3,.72,11.3)
      trim(edge,x,h+ht+.3,z,11.5,.42,11.5)
    }
    for(let side of [0,1]){
      const s=side?sx:sz,axis=(side?PI/2:0)+(s<0?PI:0)
      const face=(col,u,y,f,w,h,depth,batch=trim)=>batch(col,x+(side?f*s:u),y,z+(side?u:f*s),w,h,depth,axis)
      face(glass,0,1.98,7.49,13.7,3.65,.12)
      for(let u of [-6.9,-4.65,-2.3,0,2.3,4.65,6.9]){
        face(white,u,1.92,7.59,.13,3.8,.18)
        if(u!==0)face(0x5a909d,u-Math.sign(u)*1.14,2.96,7.57,2.15,.35,.05)
      }
      face(0x132b40,0,1.6,7.64,2.32,3,.09)
      for(let u of [-1.18,0,1.18])face(edge,u,1.68,7.73,.1,3.1,.16)
      for(let u of [-.23,.23])face(white,u,1.52,7.76,.05,.55,.07)
      face(edge,0,3.83,7.78,14.92,.37,.95)
      face(white,0,3.56,8.19,14.94,.14,.13,light)
      if(site<0){
        for(let j=6.3;j<h-1;j+=3){
          face(glass,0,j,7.49,13.7,1.85,.14)
          for(let k=-3;k<=3;k++){
            face(paint,k*2+.9,j,7.61,.29,1.92,.22)
            if(r()>.72)face(0xffd68a,k*2-.05,j,7.6,1.49,1.47,.05,light)
          }
          face(white,0,j-.98,7.65,14.2,.17,.41)
        }
      }else{
        for(let u of [-6.3,-3.25,3.25,6.3]){
          face(paint,u,1.91,7.91,.61,3.8,.77)
          face(white,u,3.2,7.91,.88,.27,.97)
        }
        if(bank)for(let u=-6;u<=6;u+=2)face(edge,u,8,7.5,1,1.5,.18)
      }
      const name=bank?'P A L M   B A N K':jewel?'L U X E   ♦   J E W E L E R S':b.name
      const y=bank?5.44:jewel?5:4.65
      const title=site<0&&side?'OPEN':name
      const width=site>=0?13:side?3.65:8.2,height=site>=0?2.05:1.34
      face(black,0,y,7.59,width+.12,height+.14,.24)
      plaque(title,bank?'#125552':jewel?'#622354':'#202c46',bank?'#ffdb78':jewel?'#ffdfef':'#fff2d7',x+(side?s*7.74:0),y,z+(side?0:s*7.74),width,height,axis)
    }
  }
  for(const [name,arr] of places){
    const m=new T.InstancedMesh(new T.PlaneGeometry(1,1),signCache.get(name),arr.length)
    arr.forEach(({x,y,z,w,h,angle},i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(0,angle,0);dummy.scale.set(w,h,1);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)
    })
    scene.add(m)
  }
  for(let i=0;i<88;i++){
    const a=i*TAU/88,rad=525+40*r(),h=12+r()*62,x=sin(a)*rad,z=cos(a)*rad
    trim(0x698199,x,h/2-3,z,13,h,14,a)
    for(let j=1;j<h/4;j++)trim(0x406986,x,j*4-4,z,13.2,1.8,14.2,a)
  }
  for(const b of [wallBatch,trimBatch,lightBatch,trees,leaves,bushes,roadBatch])b.split(scene)
}


export class View{
  constructor(canvas,touch){
    const renderer=this.r=new T.WebGLRenderer({canvas,antialias:!touch,alpha:false,powerPreference:'high-performance'})
    const scene=this.scene=new T.Scene()
    this.touch=touch;this.quality=touch?1.25:1.5;this.frames=0;this.frameTime=0
    this.camera=new T.PerspectiveCamera(64,1,.045,460)
    this.sky=sky(scene)
    scene.fog=new T.FogExp2(0xffb29a,.0089)
    scene.add(new T.HemisphereLight(0xfff8ef,0xb7a6d3,1.84))
    const sun=new T.DirectionalLight(0xffdbad,2.18);scene.add(sun)
    sun.position.set(265,390,170)
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
    sun.castShadow=true;sun.shadow.mapSize.set(touch?1024:2048,touch?1024:2048)
    Object.assign(sun.shadow.camera,{left:-465,right:465,top:465,bottom:-465,near:.5,far:1060});sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.bias=-.00045;sun.shadow.normalBias=.055;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
    landscape(scene)
    this.sections=scene.children.filter(o=>o.userData.city)
    const mat=material(0xffffff),lit=new T.MeshBasicMaterial()
    this.box=new Batch(scene,cube,mat,6300)
    this.glow=new Batch(scene,cube,lit,1600)
    this.round=new Batch(scene,orb,mat,640)
    this.cab=new Batch(scene,canopy,mat,175)
    this.tire=new Batch(scene,wheel,mat,2250)
    this.shade=new Batch(scene,shadow,new T.MeshBasicMaterial({transparent:true,opacity:.39,depthWrite:false}),400,false,false)
    this.mist=new Batch(scene,sphere,new T.MeshBasicMaterial({transparent:true,opacity:.58,depthWrite:false}),960,false,false)
    this.panes=new Batch(scene,cube,new T.MeshBasicMaterial({transparent:true,opacity:.25,depthWrite:false}),45,false,false)
    this.sparks=[]
    this.bullets=[];this.cache=new Map();this.resize()
  }
  resize(){
    const w=innerWidth,h=innerHeight
    this.camera.aspect=w/h
    this.camera.fov=w<h?74:63;this.camera.updateProjectionMatrix()
    this.r.setPixelRatio(Math.min(devicePixelRatio,this.quality,Math.sqrt(2450000/(w*h))))
    this.r.setSize(w,h,false)
  }
  shot(e){this.bullets.push({...e,life:.14})}
  // Coordinates in local model space. Forward is -Z.
  part(batch,col,u,y,v,w,h,d,rx=0,rz=0){
    batch.add(col,this.x+u*this.cx-v*this.sx,y+this.floor,this.z+u*this.sx+v*this.cx,w,h,d,-this.a,rx,rz)
  }
  model(p){
    this.x=p.x;this.z=p.z;this.a=p.a;this.cx=cos(p.a);this.sx=sin(p.a)
    this.floor=inside(p)?.196:Math.max(Math.abs(p.x),Math.abs(p.z))<108&&!onRoad(p.x,p.z)?.17:.032
  }
  car(c,police=false,t=0){
    this.model(c)
    const type=c.type??(c.swat?1:2),paint=police?(c.swat?0x1c2940:0xe8e7da):rides[type].color,suv=type===1,race=type===0||type===3||type===4,h=suv?1.18:type===3?.78:.92
    const b=(...a)=>this.part(this.box,...a),g=(...a)=>this.part(this.glow,...a)
    this.part(this.shade,0x10121d,0,.025,0,2.84,1,5.84)
    b(black,0,.4,0,2.1,.33,4.48)
    b(paint,0,h*.66,0,2.14,h*.71,4.52)
    b(black,0,.61,-2.274,2.07,.41,.08)
    b(0x334052,0,.38,-2.31,2.2,.1,.17)
    const top=suv?.97:race?.59:.7,d=suv?3.3:2.64
    this.part(this.cab,glass,0,h+top/2-.015,.22,1.97,top,d)
    b(suv?navy:paint,0,h+top,.28,1.75,.13,d*.66)
    for(let k of [-1,1]){
      b(black,k*.945,h+.24,.29,.09,top*.87,.13)
      b(paint,k*1.1,h+.06,-.7,.24,.17,.35)
      g(0xfff3b7,k*.74,h-.19,-2.335,.48,.19,.08)
      g(0xff453a,k*.71,h-.18,2.27,.57,.19,.08)
      b(black,k*1.076,.44,0,.03,.12,2.82)
      if(race){
        b(black,k*.24,h+.02,-1.65,.32,.04,1.18)
        b(black,k*.24,h+top+.07,.28,.32,.018,d*.66)
        b(black,k*.24,h+.02,1.91,.32,.04,.68)
      }
      for(let v of [-1.42,1.42]){
        this.part(this.tire,0x161727,k*1.013,.427,v,.29,.85,.85)
        this.part(this.tire,0x9ba9ad,k*1.17,.427,v,.06,.53,.53)
        this.part(this.tire,0x344050,k*1.21,.427,v,.055,.31,.31)
      }
    }
    if(c.traffic){
      this.part(this.round,0xc98765,-.944,h+top*.54,-.41,.15,.36,.34)
      b(black,-.957,h+top*.76,-.37,.141,.14,.34)
      b(0xd88b48,-.954,h+.086,-.36,.155,.19,.51)
    }
    if(race)b(black,0,1.085,2.02,2.12,.1,.3)
    if(suv)b(navy,0,h+.98,.45,1.6,.26,1.9)
    b(white,0,.55,2.29,.55,.2,.06)
    if(type===4)for(let i=-1;i<=1;i++)g(white,i*.36,1.58,-.35,.23,.22,.14)
    if(type===3)b(black,0,1.22,2,2.38,.12,.31)
    if(police){
      b(navy,0,h+top+(suv?.22:.16),.19,1.72,.17,.4)
      b(navy,0,h+.05,-1.67,2.1,.09,1.14)
      for(let k of [-1,1]){
        g((sin(t*17)>0)===(k>0)?0x367aff:0xff1b32,k*.53,h+top+(suv?.36:.29),.19,.72,.23,.37)
        b(navy,1.08*k,h-.26,0,.045,.47,2.12)
        b(0xfac149,1.11*k,h-.24,-.2,.039,.3,.32)
      }
    }
  }
  human(p,role,id,t){
    this.model(p)
    const crew=role===0,cop=role===1,walk=p.staff!=null?0:role===2?(p.panic>0?1.25:.48):p.walk
    const shirt=crew?outfits[p.outfit].color:p.staff!=null?0x13737c:cop?(p.hit>0?0xf13637:p.swat?0x17212b:0x284979):[0xdb5151,0x55aaa3,0xe1ab32,0xffedce,0xdf739d,0x57476f][id%6]
    const pants=crew?black:cop?0x162944:[navy,0x48527c,0x84584a][id%3]
    const skin=[0xa96447,0xffbf88,0x844938,0xe59466][id%4]
    const b=(...a)=>this.part(this.box,...a),g=(...a)=>this.part(this.glow,...a),r=(...a)=>this.part(this.round,...a)
    if(p.dead||p.life){
      this.part(this.shade,black,0,.02,0,1.35,1,2.36)
      b(shirt,0,.244,-.24,.61,.42,.73)
      r(skin,0,.258,-.86,.5,.51,.52)
      b(cop?navy:black,0,.24,-1.067,.47,.46,.16)
      for(const k of [-1,1]){
        b(pants,k*.167,.182,.54,.26,.31,.88)
        b(black,k*.167,.14,.96,.28,.41,.24)
        b(shirt,k*.43,.143,-.11,.21,.245,.74)
      }
      return
    }
    const stride=sin(t*(walk>1.1?15:walk>.65?12:7)+id)*Math.min(1,walk),bob=Math.abs(stride)*.075
    this.part(this.shade,0x141023,0,.026,.03,1.21,1,.75)
    this.floor+=bob
    for(let k of [-1,1]){
      const step=stride*k
      b(pants,k*.147,.53,step*.135,.235,.79,.256,step*.48)
      b(crew?0x263041:black,k*.15,.113,step*.31-.064,.253,.176,.405,step*.12)
      b(crew?white:0x303543,k*.15,.045,step*.31-.064,.26,.064,.41)
    }
    b(shirt,0,1.182,0,.59,.665,.386)
    b(pants,0,.85,0,.58,.124,.38)
    b(0x302b36,0,.91,0,.607,.065,.406)
    const hood=crew&&p.masked?masks[p.mask].color:0
    r(hood||skin,0,1.781,-.02,.497,.62,.504)
    if(crew){
      if(hood){
      r(hood,0,1.89,-.02,.52,.436,.524)
      b(0x161925,0,1.772,-.021,.481,.085,.5)
      b(skin,0,1.795,-.279,.317,.085,.03)
      b(black,0,1.795,-.298,.05,.089,.03)
      }else{
        r(0x493029,0,1.988,.02,.54,.317,.57)
        for(const k of [-1,1])b(black,k*.1,1.8,-.25,.04,.05,.05)
      }
      if(p.chain){
        for(const k of [-1,1])b(0xffd852,k*.11,1.38,-.215,.048,.33,.04,0,k*.62)
        g(0xa3f8ff,0,1.215,-.22,.15,.15,.08,0,.78)
      }
      r(shirt,0,1.47,.11,.72,.28,.54)
      b(0x172234,0,1.206,.226,.126,.937,.062,0,-.75)
      b(0x222537,.085,1.046,.303,.65,.407,.28,.055,.055)
      b(0x364459,.085,1.026,.457,.51,.189,.035)
      b(0xfba734,.237,1.056,.484,.1,.047,.025)
      b(0xfff1da,0,1.194,-.2,.04,.578,.022)
    }else if(cop){
      if(p.swat){
        r(0x181e27,0,1.98,-.04,.65,.55,.65)
        b(0x292f36,0,1.22,0,.72,.66,.54)
        for(const k of [-1,1])b(0x434954,k*.15,1.1,.31,.23,.23,.12)
        b(0x324b69,0,1.84,-.288,.55,.2,.08)
      }
      b(navy,0,2.01,-.02,.52,.16,.51)
      b(black,0,1.94,-.23,.55,.052,.34)
      b(black,0,1.823,-.239,.43,.09,.072)
      b(0xfcbe40,.14,1.35,-.2,.1,.123,.03)
      b(black,0,1.289,.207,.53,.353,.046)
      for(let i=0;i<3;i++)b(white,(i-1)*.135,1.311,.239,.072,.093,.014)
    }else{
      r(id%2?0x452826:0x252435,0,1.934,.02,.53,.349,.525)
      for(let k of [-1,1])b(black,k*.09,1.8,-.253,.039,.046,.03)
    }
    if(p.staff!=null){
      b(white,.134,1.35,-.209,.19,.11,.03)
      b(0x263144,0,1.016,-.206,.54,.39,.05)
    }
    if(crew&&p.gun===6){
      for(const k of [-1,1]){
        const reach=k===1?sin(p.swing/.28*Math.PI)*.49:0
        b(shirt,k*.38,1.22,-.13-reach*.5,.2,.25,.54+reach,.34)
        b(black,k*.37,1.4,-.45-reach,.24,.29,.26)
      }
      return
    }
    if(crew||cop){
      const kick=p.flash>0?.1:0,gun=p.gun||0
      for(let k of [-1,1]){
        b(shirt,k*.366,1.312,-.19+kick,.215,.223,.587,k===1?.035:-.14)
        if(crew)b(white,k*.376,1.422,-.18+kick,.07,.019,.56)
        b(black,k*.351,1.326,-.512+kick,.196,.218,.19)
      }
      b(black,.01,1.31,-.522+kick,.61,.162,.173)
      if(gun===4||gun===5){r(gun===5?0xbbdeea:0x6d8044,.29,1.513,-.62,.24,.28,.25);b(0xffc034,.29,1.68,-.63,.11,.12,.14);return}
      if(gun===3){b(black,.29,1.5,-1.23,.11,.124,.72);b(black,.29,1.68,-.68,.115,.16,.36)}
      b(0x151727,.294,1.465,-.661+kick,.155,.18,gun?.89:.435)
      b(0x566071,.294,1.55,-.651+kick,.16,.058,gun?.65:.46)
      if(gun)b(gun===1?black:0xb56335,.294,1.325,-.77+kick,.165,.3,.154)
      if(p.flash>0)g(0xffc340,.294,1.462,gun?-1.23:-.989,.25,.23,.387)
    }else for(let k of [-1,1])b(shirt,k*.385,1.17,-stride*k*.17,.166,.67,.237,-stride*k*.58)
  }
  effect(e){
    const blast=e.type==='blast'
    for(let i=0;i<(blast?38:25);i++){
      const a=Math.random()*TAU,r=(.6+Math.random())*(blast?6:2.4)
      this.sparks.push({...e,blast,dx:sin(a)*r,dz:cos(a)*r,dy:1+Math.random()*(blast?9:3),age:0})
    }
  }
  details(s,p,t,dt){
    for(const l of locations){
      if(dist(p,l)>54)continue
      const job=s.jobs[l.site]
      if(l.kind==='dealer')this.car({x:l.x-4,z:l.z,a:l.sz===1?Math.PI:0,type:3})
      if(l.kind==='jewel')l.cases.forEach((c,k)=>{
        if(job.mask&(1<<k)){
          for(let j=0;j<8;j++)this.glow.add(0xb7deec,c.x+sin(j*4)*1.53,1.11,c.z+cos(j*9)*.54,.14,.046,.059,j)
          return
        }
        this.panes.add(0xb1f8ff,c.x,1.48,c.z,3.42,.81,1.33)
        for(const u of [-1,1])for(const v of [-1,1])this.box.add(0xefce99,c.x+1.66*u,1.48,c.z+.64*v,.055,.83,.055)
        for(const d of [-1,1])this.box.add(0xf9f0da,c.x,1.91,c.z+d*.66,3.45,.045,.05)
        this.panes.add(0x86daee,c.x,1.94,c.z,3.45,.036,1.35)
        for(let j=-1;j<=1;j++){
          this.box.add(0x281733,c.x+j,1.18,c.z,.59,.19,.55)
          this.glow.add([0xff58ba,0x6bf9ff,0xb8ff9c][j+1],c.x+j,1.49,c.z,.32,.32,.32,t+j,.74,.76)
        }
      })
      if(l.bank&&job.cool<=0)for(const k of [-1,1])for(let j=0;j<4;j++){
        this.box.add(0xe79c2b,l.x+k*(1.11+j*.42),1.57,l.z-l.sz*4.8,.39,.24,.66)
        if(j>0&&j<3)this.box.add(0xffba2e,l.x+k*(1.11+j*.42),1.78,l.z-l.sz*4.8,.36,.19,.62)
      }
      if(l.bank&&job.cool>0){
        this.box.add(0x0d1726,l.x,1.68,l.z-l.sz*6.18,3.88,2.29,.34)
        this.box.add(0xa5bec7,l.x+2.98,1.68,l.z-l.sz*6.09,2.14,2.29,.42)
      }
    }
    for(const b of s.bombs){
      const f=Math.min(1,b.age/1.06),x=b.x+f*b.dx,z=b.z+f*b.dz,y=1.5*(1-f)+sin(f*Math.PI)*3.75+.17
      this.round.add(b.smoke?0xbbe1ed:0x404c28,x,y,z,.32,.39,.32)
      this.glow.add(0xff6d2d,x,y+.18,z,.12,.12,.12)
    }
    for(const cloud of s.clouds)if(dist(p,cloud)<80){
      const scale=clamp(Math.min(cloud.life,9.05-cloud.life)*2,.15,1)
      for(let k=0;k<15;k++){
        const a=t*.12+k*2.4,l=Math.sqrt(k/15)*cloud.r*.74*scale,size=(5.3+sin(a))*scale
        this.mist.add(k%3?0xbed3dc:0x8294a3,cloud.x+cos(a)*l,1.18+sin(a*2)*.67,cloud.z+sin(a)*l,size,size,size,a)
      }
    }
    for(const e of this.sparks){
      const a=e.age+=dt,y=(e.blast?.5:1.5)+a*e.dy-a*a*9
      if(y<.15)continue
      const size=e.blast?1.75*(1-a):.105
      this.glow.add(e.blast?(a>.3?0xff6619:0xffdf61):0xcdf8ff,e.x+a*e.dx,y,e.z+a*e.dz,size,size,size*.4,a*8,e.dx,a*12)
    }
    this.sparks=this.sparks.filter(e=>e.age<.9)
  }
  smooth(key,o,dt,local=false){
    let v=this.cache.get(key)
    if(!v||dist(v,o)>5||local)v={...o}
    else{
      const f=1-Math.exp(-dt*18),x=v.x+(o.x-v.x)*f,z=v.z+(o.z-v.z)*f,a=v.a+turn(v.a,o.a)*f
      Object.assign(v,o,{x,z,a})
    }
    this.cache.set(key,v);return v
  }
  render(s,p,yaw,pitch,dt,guest){
    const t=s.time,auto=p.car>=0
    this.frames++;this.frameTime+=dt
    if(this.frames===80){
      if(this.frameTime>3.6&&this.r.getPixelRatio()>.8){this.quality=Math.max(.78,this.r.getPixelRatio()*.8);this.resize()}
      this.frames=0;this.frameTime=0
    }
    this.sky.position.set(p.x,0,p.z)
    const indoor=inside(p),f=innerWidth<innerHeight,back=auto?(f?9:7):indoor?3.25:f?5.1:4.25
    const h=auto?1.63:1.44
    const offset=auto?0:f?.55:.61
    let dx=-sin(yaw)*back+cos(yaw)*offset,dz=cos(yaw)*back+sin(yaw)*offset
    const mag=Math.hypot(dx,dz)
    dx/=mag;dz/=mag
    const arm=clamp(wall(p.x,p.z,dx,dz,mag,.35)-.08,.16,mag)
    const tilt=clamp(pitch+(auto?.105:indoor?.085:0),-.13,indoor?.51:.73)
    const cam=this.camera
    cam.position.set(p.x+dx*arm,Math.min(3.7,h+arm*Math.tan(tilt+.048))+(auto?Math.max(0,3-arm)*.47:0),p.z+dz*arm)
    cam.rotation.set(-tilt,-yaw,0,'YXZ');cam.updateMatrixWorld()
    const nearby=(o,d=70)=>dist(o,p)<d
    s.cars.forEach((c,i)=>{if(!c.sold&&nearby(c,98))this.car(this.smooth('c'+i,c,dt,!guest||p.car===i),c.badge,t)})
    s.players.forEach(o=>{
      if(o.car<0&&o.down<=0&&(o.id!==p.id||arm>1.08))this.human(this.smooth('p'+o.id,o,dt,!guest||p.id===o.id),0,o.id,t)
    })
    s.people.forEach((n,i)=>{if(nearby(n,55))this.human(this.smooth('n'+i,n,dt,!guest),2,i,t)})
    for(const o of s.bodies)if(nearby(o,65))this.human(o,o.cop?1:2,0,t)
    s.police.forEach(c=>{
      if(c.parked&&nearby(c.parked,104))this.car({...c.parked,swat:c.swat},true,t)
      if(nearby(c,122)){
        const o=this.smooth('u'+c.id,c,dt,!guest)
        if(c.motor)this.car(o,true,t)
        else this.human(o,1,c.id,t)
      }
    })
    this.details(s,p,t,dt)
    for(const b of this.bullets){
      b.life-=dt
      const length=Math.hypot(b.x-b.tx,b.z-b.tz),angle=Math.atan2(b.tx-b.x,b.tz-b.z)
      const frac=.86-Math.max(0,b.life)*3.6
      this.glow.add(b.id<0?0xff643a:0xffdb60,b.x+(b.tx-b.x)*frac,1.427,b.z+(b.tz-b.z)*frac,.037,.037,Math.max(.15,length*.27),-angle)
      if(b.hit)this.glow.add(0xffc24b,b.tx,1.432,b.tz,.21,.24,.202,-angle,0,t*16)
    }
    this.bullets=this.bullets.filter(b=>b.life>0)
    for(const b of [this.box,this.glow,this.round,this.cab,this.tire,this.shade,this.panes,this.mist])b.done()
    if(this.cache.size>120)this.cache.clear()
    for(const m of this.sections)m.visible=dist(p,m.boundingSphere.center)<165+m.boundingSphere.radius
    this.r.render(this.scene,cam)
  }
  project(x,y,z){
    const q=new V(x,y,z).project(this.camera)
    if(q.z>=1||q.z<=-1||Math.abs(q.x)>.94||Math.abs(q.y)>.96)return null
    return [(q.x*.5+.5)*innerWidth,(.5-q.y*.5)*innerHeight]
  }
}
