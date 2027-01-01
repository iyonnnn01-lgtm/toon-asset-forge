// Deterministic renderer: window.__init(video) once, then window.__seek(t).  1080x1920, any fps.
import {THREE,props,sets,kit,registerAssetModule} from './kit.js';
import {FX,ICONS,back} from './fx.js';
const W=1080,H=1920,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
// Camera easing measured from 38 reference moves: easeInOutSine (mean error .009), median length 1.1 s.
const snap=x=>{const c=1.15*1.525;return x<.5?(Math.pow(2*x,2)*((c+1)*2*x-c))/2:(Math.pow(2*x-2,2)*((c+1)*(x*2-2)+c)+2)/2};
const turn=(a,b,p)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*p; // shortest way round
const EASE={sine:x=>-(Math.cos(Math.PI*x)-1)/2,cubic:x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,linear:x=>x,out:x=>1-Math.pow(1-x,3),in:x=>x*x*x,back,
  bounce:x=>{const n=7.5625,d=2.75;return x<1/d?n*x*x:x<2/d?n*(x-=1.5/d)*x+.75:x<2.5/d?n*(x-=2.25/d)*x+.9375:n*(x-=2.625/d)*x+.984375}};
const PUSH=.052,DRIFT=9,MAX_ORBIT=28; // push-in %/s and sideways arc deg/s while "holding"
// default travel time: most of the gap to the next shot, so the camera arrives just before it leaves again
function moveOf(k){if(k.move!==undefined)return k.move;const i=V.camera.indexOf(k),n=V.camera[i+1];return clamp(((n?n.at:k.at+3)-k.at)*.96,.6,2.6)}
const lerp=(a,b,p)=>a.map((v,i)=>v+(b[i]-v)*p),num=(a,b,p)=>a+(b-a)*p;
let world,V,R,scene,cam,sun,hemi,qs,qc,pm,main,actors=[],effects=[],cams=[],insets=new Map();
const ov=document.getElementById('ov'),vig=document.getElementById('vig');
const normalMat=new THREE.MeshNormalMaterial();

const makeRT=(w,h)=>{const rt=d=>{const t=new THREE.WebGLRenderTarget(w,h,{samples:4});if(d)t.depthTexture=new THREE.DepthTexture(w,h);return t};return{w,h,c:rt(),n:rt(true)}};

window.__init=async video=>{
  V=video;await Promise.all([600,800,900].map(w=>document.fonts.load(`${w} 40px Poppins`)));
  R=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});R.setSize(W,H);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;document.body.prepend(R.domElement);
  scene=new THREE.Scene();scene.background=new THREE.Color(V.sky||'#93cbe8');
  cam=new THREE.PerspectiveCamera(38,W/H,.1,200);
  hemi=new THREE.HemisphereLight('#fff6e6','#8f93b8',1.85);scene.add(hemi);
  sun=new THREE.DirectionalLight('#fff0d4',1.55);sun.position.set(6,11,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,far:40});scene.add(sun);
  // external .js asset modules listed in storyboard.json `assets: [...]`
  for(const entry of V.assets||[]){
    const spec=typeof entry==='string'?{file:entry}:entry,raw=spec.file||spec.id,fname=raw.endsWith('.js')?raw:raw+'.js';
    registerAssetModule(await import(fname.startsWith('http')||fname.startsWith('/')?fname:`./assets/${fname}`),spec.as||null);
  }
  const setFn=sets[V.set||'yard'];if(!setFn)throw new Error('unknown set '+(V.set||'yard'));
  world=setFn(scene,V.setOptions||{});
  for(const a of V.actors||[]){if(!props[a.type])throw new Error('unknown type '+a.type);const g=props[a.type](a);scene.add(g);
    const nodes=[];g.traverse(o=>{if(o!==g)nodes.push(o)});actors.push({a,g,nodes,seed:actors.length,keys:[...(a.keys||[])].sort((x,y)=>x.at-y.at)});
    const x=actors[actors.length-1],box=new THREE.Box3();g.position.set(0,0,0);g.rotation.y=0;g.updateMatrixWorld(true);box.setFromObject(g);
    const sz=box.getSize(new THREE.Vector3()),sc=a.scale||1;x.half=Math.max(.22,Math.min(1.4,Math.max(sz.x,sz.z)/2/sc));x.grip={half:Math.min(.3,sz.x/2/sc),y:sz.y*.35/sc,...(a.grip||{})}} // where hands hold this object
  for(const s of V.fx||[]){if(s.type==='shake')continue;if(!FX[s.type])throw new Error('unknown fx '+s.type+'; known: '+Object.keys(FX).join(', '));const e=FX[s.type](s,kit);e.obj.visible=false;scene.add(e.obj);effects.push({s,...e})}
  const FPS=60,T=Math.ceil((V.duration||40)*FPS)+3;
  for(const x of actors){x.cum=new Float32Array(T);let pv=actorState(x,0).pos,d=0;for(let i=1;i<T;i++){const p=actorState(x,i/FPS).pos;d+=Math.hypot(p[0]-pv[0],p[2]-pv[2]);x.cum[i]=d;pv=p}}
  // camera: each move starts from wherever the previous shot actually was, so interrupted moves never jump
  V.camera.forEach((k,i)=>cams.push({k,from:i?camEval(i-1,k.at):null}));
  main=makeRT(W,H);qs=new THREE.Scene();qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  // ink outlines from depth + normal edges, paper grain, optional depth-of-field and rounded corners (inset cards)
  pm=new THREE.ShaderMaterial({transparent:true,uniforms:{c:{value:null},n:{value:null},d:{value:null},px:{value:new THREE.Vector2()},blur:{value:0},focus:{value:5},round:{value:0},size:{value:new THREE.Vector2(W,H)}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D c,n,d;uniform vec2 px,size;uniform float blur,focus,round;varying vec2 v;
    float z(vec2 u){float x=texture2D(d,u).x*2.-1.;return 40./(200.1-x*199.9);}
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){
      if(round>0.){vec2 q=abs(v*size-size*.5)-(size*.5-round);if(length(max(q,0.))>round)discard;}
      vec2 o=px*1.5;float z0=z(v);
      float l=z(v-vec2(o.x,0.)),r=z(v+vec2(o.x,0.)),u=z(v+vec2(0.,o.y)),b=z(v-vec2(0.,o.y));
      float de=step(.006,(abs(l+r-2.*z0)+abs(u+b-2.*z0))/z0);
      vec3 n0=texture2D(n,v).xyz;float ne=step(.3,distance(n0,texture2D(n,v+vec2(o.x,0.)).xyz)+distance(n0,texture2D(n,v+vec2(0.,o.y)).xyz));
      float e=max(de,ne*step(z0,28.));if(texture2D(c,v).a<.75)e=0.;
      vec3 col=mix(texture2D(c,v).rgb,vec3(.0018),e);
      float amt=blur*clamp(abs(z0-focus)/max(focus,1.)*1.6-.25,0.,1.);
      if(amt>.01){vec3 s=col;for(int i=1;i<=14;i++){float a=float(i)*2.39996,rr=sqrt(float(i)/14.)*amt*16.;s+=texture2D(c,v+vec2(cos(a),sin(a))*rr*px).rgb;}col=s/15.;}
      float lum=dot(col,vec3(.299,.587,.114));col=mix(vec3(lum),col,.84+.16*(1.-smoothstep(.06,.4,lum)));col*=1.045+.05*no(v*size/34.)+.022*no(v*size/3.);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`});
  qs.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),pm));
};

function actorState(x,t){
  const{a,keys}=x;
  let pos=a.pos||[0,0,0],rot=a.rot||0,scale=a.scale||1,anim=a.anim||'idle',prev=anim,animAt=-9,face=a.face||'neutral',show=!a.hidden,pop=null,xray=a.xray??1,land=-9,jy=0,tint=null,hold=null,place=null;
  const state={...(a.state||{})};let landAt=-9,anti=0,air=0,hop=0;let hands=null,handsAt=-9,lastHands=null;
  for(const k of keys){
    if(t<k.at)break;const dur=k.dur||.6,u=clamp((t-k.at)/dur),p=(EASE[k.ease]||EASE.sine)(u);
    const kFrom=pos;
    if(k.to){
      const person=a.type==='person',from=pos;
      if(k.jump){ // wind up, fly, land
        const wind=person?Math.min(.16,dur*.3):0,v=clamp((t-k.at-wind)/(dur-wind));
        if(t<k.at+wind)anti=Math.sin(Math.PI*.5*clamp((t-k.at)/wind));
        pos=lerp(pos,k.to,EASE.sine(v));jy+=4*k.jump*v*(1-v);if(v>0&&v<1)air=Math.sin(Math.PI*v);if(u>=1){land=k.at+dur;landAt=k.at+dur}
      }else pos=lerp(pos,k.to,p);
    }
    const rot0=rot;if(k.rot!==undefined)rot=turn(rot,k.rot,p);
    if(k.to&&!k.jump&&a.type==='person'&&(k.anim||anim)!=='push'){ // a real walk between spots: face the way, then turn to the work
      const dx=k.to[0]-kFrom[0],dz=k.to[2]-kFrom[2];
      if(Math.hypot(dx,dz)>.45){const h=turn(rot0,Math.atan2(dx,dz),EASE.sine(clamp((t-k.at)/.2)));rot=k.rot===undefined?h:turn(h,k.rot,EASE.sine(clamp((u-.68)/.32)))}}if(k.spin)rot+=k.spin*2*Math.PI*p;if(k.scale!==undefined)scale=num(scale,k.scale,p);if(k.xray!==undefined)xray=num(xray,k.xray,p);
    if(k.anim&&k.anim!==anim){prev=anim;anim=k.anim;animAt=k.at}
    if(k.face){if((k.face==='shocked'||k.face==='happy')&&k.face!==face){const q=(t-k.at)/.34;if(q>=0&&q<1)hop=Math.sin(Math.PI*q)*(k.face==='shocked'?1:.55)}face=k.face} // a change of feeling is a visible takeif(k.show!==undefined){show=k.show;pop=k.show?k.at:null}
    if(k.tint&&t<k.at+dur)tint={color:k.tint,k:Math.sin(Math.PI*u)};
    if(k.hands!==undefined){if(hands)lastHands=hands;hands=k.hands;handsAt=k.at}
    if(k.state)for(const n in k.state)state[n]=num(state[n]||0,k.state[n],u);
    if(k.hold){if(place)pos=place.place;hold=k;place=null}
    if(k.place)place=k;
  }
  if(a.buzz){const{r=.2,speed=1,seed=0}=a.buzz,q=t*speed+seed*1.7; // deterministic erratic flight
    pos=[pos[0]+r*(Math.sin(q*3.1)+.5*Math.sin(q*7.3+1)),pos[1]+r*.6*(Math.sin(q*4.7+2)+.4*Math.sin(q*9.1)),pos[2]+r*.7*Math.sin(q*2.3+4)];rot+=Math.sin(q*3.1+1.6)*1.1}
  let grip=null;
  if(hold){const carried=carry(x,hold,place,t,pos,rot,scale);pos=carried.pos;rot=carried.rot;grip=carried.grip}
  else if(place){const u=clamp((t-place.at)/(place.dur||.6));pos=lerp(pos,place.place,EASE.sine(u))}
  if(pop!==null)scale*=Math.max(.001,back(clamp((t-pop)/.3)));
  // squash & stretch: stretched in the air, squashed for a moment on landing
  let sx=1,sy=1;if(jy>0){sy=1+Math.min(.12,jy*.12);sx=1-(sy-1)*.5}else{const q=(t-land)/.22;if(q>=0&&q<1){const s=Math.sin(Math.PI*q)*(1-q);sy=1-.28*s;sx=1+.18*s}}
  return{pos:[pos[0],pos[1]+jy+(a.type==='person'?hop*.09:0),pos[2]],rot,scale,sx,sy,anim,prev,animAt,face,show,xray,tint,grip,state,hands,handsAt,lastHands,landAt,anti,air,hop};
}
// Object held by a character: hands reach (REACH s), lift to the carry point, follow the holder, then `place` it.
// Returns the object's position and where the holder's hands must be.
const REACH=.3,LIFT=.4;
function carry(x,hold,place,t,from,rot,scale){
  const h=actorBy(hold.hold);if(!h)throw new Error('hold: no actor with id '+hold.hold);if(h===x||h.keys.some(k=>k.hold))throw new Error('hold: '+hold.hold+' cannot be held itself');
  const s=actorState(h,t),one=hold.hand==='right'?0:hold.hand==='left'?1:null,off=hold.carry||[one===null?0:(one?.24:-.24),one===null?1.05:.82,one===null?.4:.18];
  const c=Math.cos(s.rot),n=Math.sin(s.rot),world=(dx,dy,dz)=>[s.pos[0]+(dx*c+dz*n)*s.scale,s.pos[1]+dy*s.scale,s.pos[2]+(-dx*n+dz*c)*s.scale];
  const gy=x.grip.y*scale,at=world(...off),held=[at[0],at[1]-gy,at[2]];
  const u=EASE.sine(clamp((t-hold.at-REACH)/(hold.dur||LIFT)));let pos=lerp(from,held,u),r=rot+s.rot*u,w=EASE.sine(clamp((t-hold.at)/REACH));
  if(place){const q=clamp((t-place.at)/(place.dur||.7));pos=lerp(pos,place.place,EASE.sine(q));pos[1]+=4*(place.arc??.12)*q*(1-q);w*=1-EASE.sine(clamp((t-place.at-(place.dur||.7))/.35));if(q>=1)pos=place.place.slice()}
  const half=x.grip.half*scale,centre=[pos[0],pos[1]+gy,pos[2]],side=d=>new THREE.Vector3(centre[0]+d*half*c,centre[1],centre[2]-d*half*n);
  const targets=one===null?[side(-1),side(1)]:one?[null,new THREE.Vector3(...centre)]:[new THREE.Vector3(...centre),null];
  return{pos,rot:r,grip:w>0?{who:h,targets,w}:null};
}
const actorBy=id=>actors.find(x=>x.a.id===id);
function anchor(o,t){ // world point of an actor (+offset) or of an explicit position
  const x=o.on?actorBy(o.on):null;if(o.on&&!x)throw new Error('no actor with id '+o.on);
  const base=x?actorState(x,t).pos:(o.pos||o.world||[0,0,0]);const off=o.offset||[0,0,0];return new THREE.Vector3(base[0]+off[0],base[1]+off[1],base[2]+off[2]);
}

// ---------- camera: sine-eased moves, slow push-in while holding, optional orbit / follow / focus blur ----------
function shot(k,t){
  const first=k===V.camera[0],age=Math.max(0,t-k.at-(first?0:moveOf(k)*.6));let pos=k.pos,look=k.look;
  if(k.follow){const x=actorBy(k.follow);if(!x)throw new Error('camera follow: no actor '+k.follow);const a=actorState(x,t).pos;pos=[a[0]+pos[0],a[1]+pos[1],a[2]+pos[2]];look=[a[0]+look[0],a[1]+look[1],a[2]+look[2]]}
  const orbit=k.orbit??(k.move===0?0:(V.camera.indexOf(k)%2?-DRIFT:DRIFT));
  if(orbit){const th=clamp(orbit*Math.max(0,t-k.at),-MAX_ORBIT,MAX_ORBIT)*Math.PI/180,dx=pos[0]-look[0],dz=pos[2]-look[2];pos=[look[0]+dx*Math.cos(th)+dz*Math.sin(th),pos[1],look[2]-dx*Math.sin(th)+dz*Math.cos(th)]}
  const push=Math.max(-.12,Math.min(.12,age*(k.push??PUSH)));pos=lerp(pos,look,push);
  if(k.fit){[pos,look]=fit(k,t,pos,look)}
  return{pos,look,fov:k.fov||38,blur:k.blur||0,keep:k.keep===false?0:1}; // keep:false = detail shot, no hero framing
}
// `fit: [actorIds]`: pan and pull back just enough that everything listed is inside the frame width
function fit(k,t,pos,look){
  let dx=look[0]-pos[0],dz=look[2]-pos[2];const n=Math.hypot(dx,dz)||1,rx=-dz/n,rz=dx/n;let lo=1e9,hi=-1e9;
  for(const id of k.fit){const x=actorBy(id);if(!x)throw new Error('camera fit: no actor '+id);const s=actorState(x,t);if(!s.show)continue;
    const u=(s.pos[0]-look[0])*rx+(s.pos[2]-look[2])*rz,h=x.half*s.scale;lo=Math.min(lo,u-h);hi=Math.max(hi,u+h)}
  if(lo>hi)return[pos,look];
  const mid=(lo+hi)/2,need=(hi-lo)/2*(k.margin??1.08)/(Math.tan((k.fov||38)*Math.PI/360)*W/H),dist=Math.hypot(pos[0]-look[0],pos[1]-look[1],pos[2]-look[2]),grow=Math.max(1,need/dist);
  const l=[look[0]+rx*mid,look[1],look[2]+rz*mid];
  return[[l[0]+(pos[0]-look[0])*grow,l[1]+(pos[1]-look[1])*grow,l[2]+(pos[2]-look[2])*grow],l];
}
function camEval(i,t){
  const{k,from}=cams[i];const to=shot(k,t);if(!from)return to;
  const m=moveOf(k),p=m?(EASE[k.ease]||EASE.sine)(clamp((t-k.at)/m)):1;
  return{pos:lerp(from.pos,to.pos,p),look:lerp(from.look,to.look,p),fov:num(from.fov,to.fov,p),blur:num(from.blur,to.blur,p),keep:num(from.keep,to.keep,p)};
}
const camAt=t=>{let i=0;while(i+1<cams.length&&cams[i+1].k.at<=t)i++;return camEval(i,t)};

// ---------- actors ----------
function poseActor(x,s,t){
  const{g,nodes}=x;const dist=u=>{const f=Math.min(x.cum.length-2,Math.max(0,u*60)),i=Math.floor(f);return x.cum[i]+(x.cum[i+1]-x.cum[i])*(f-i)};
  const d=dist(t),sp=(d-dist(Math.max(0,t-.1)))/.1,ph=2*Math.PI*d/(g.userData.stride||2);
  const blend=clamp((t-s.animAt)/.42),head=g.userData.head;
  if(t-s.animAt<.5&&g.userData.pose){ // blend from the old pose instead of snapping
    g.userData.pose(s.prev,t,ph,sp,s.face);const old=nodes.map(o=>[o.position.clone(),o.quaternion.clone()]);
    g.userData.pose(s.anim,t,ph,sp,s.face);const lead=snap(blend),lag=EASE.sine(clamp((t-s.animAt-.08)/.42));
    nodes.forEach((o,i)=>{const p=o===head?lag:lead,q=o.quaternion.clone();o.quaternion.copy(old[i][1]).slerp(q,p);o.position.lerpVectors(old[i][0],o.position.clone(),p)});
  }else g.userData.pose?.(s.anim,t,ph,sp,s.face);
  if(g.userData.motion&&s.anim!=='lie'){
    const since=t-s.landAt,land=since<0||since>.62?0:since<.07?since/.07:1-EASE.sine((since-.07)/.55); // drop fast, rise slowly
    g.userData.motion({land,anti:s.anti,air:s.air,hop:s.hop,speed:sp,phase:ph,seed:x.seed,moving:sp>.12,glide:sp>.25&&!s.air&&!['walk','run','push'].includes(s.anim)},t);
  }
  g.userData.tick?.(t);
}
function paint(x,xray,tint){ // x-ray see-through and colour flash use per-actor material clones
  if(!x.mats){if(xray>=1&&!tint)return;x.mats=[];x.g.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material)){o.material=o.material.clone();x.mats.push({o,m:o.material,tr:o.material.transparent,op:o.material.opacity,dw:o.material.depthWrite,em:o.material.emissive?.clone()})}})}
  for(const e of x.mats){const see=xray<1;e.m.transparent=see||e.tr;e.m.opacity=see?e.op*xray:e.op;e.m.depthWrite=see?false:e.dw;
    if(e.em)e.m.emissive.copy(tint?new THREE.Color(tint.color).multiplyScalar(tint.k*.75):e.em)}
}

// ---------- 2D overlays ----------
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function el(css,html='',parent=ov){const d=document.createElement('div');d.style.cssText='position:absolute;'+css;d.innerHTML=html;parent.appendChild(d);return d}
// Label colours and type measured from the references: Poppins Black 900, ink stroke .16 em, soft low shadow.
const COL={yellow:'#ffc434',orange:'#ff8c24',red:'#ff542c',coral:'#ff945c',blue:'#55c4e4',sky:'#8cccfc',cream:'#fdf3da',white:'#fff',green:'#5fd04f'};
const SIZE={s:55,m:100,l:140};
// Keyword label: letters pop in one by one with overshoot. Never wider than the widest reference label (~860 px).
function title(text,x,y,size,color,age,tilt=0){
  const chars=[...String(text)],step=Math.min(.035,.25/chars.length),stroke=size*.16;
  const row=(front)=>chars.map((ch,i)=>{const p=clamp((age-i*step)/.18),s=p<=0?0:back(p);return`<span style="display:inline-block;white-space:pre;transform:translateY(${(1-p)*size*.2}px) scale(${s.toFixed(3)});${front?'':`-webkit-text-stroke:${stroke}px #1b1515`}">${esc(ch)}</span>`}).join('');
  const box=el(`left:${x}%;top:${y}%;font-weight:900;font-size:${size}px;line-height:1.1;white-space:nowrap;filter:drop-shadow(0 ${size*.065}px 0 rgba(27,21,21,.38))`,
    `<div style="color:#1b1515">${row(false)}</div><div style="position:absolute;inset:0;color:${COL[color]||color}">${row(true)}</div>`);
  const fit=Math.min(1,860/box.offsetWidth);
  box.style.transform=`translate(-50%,-50%) rotate(${tilt}deg) scale(${fit.toFixed(3)})`;box.fit=fit;return box;
}
// `title` / `tag`: anchored to the world (on / world) it follows the object and grows with the camera like the
// references; without an anchor it stays at x,y on screen. `sub` is the small cream conversion line under a value.
function label(o,t){
  const age=t-o.at,dur=o.dur||1.6,anchored=o.on||o.world;
  let size=SIZE[o.size]||o.size||(o.type==='title'?SIZE.l:SIZE.m),x=o.x??50,y=o.y??(o.type==='title'?22:30);
  if(anchored){const p=anchor(o,t),v=project(p);if(v.behind)return;x=v.x;y=v.y;
    // `size` is the on-screen size half-way through the label's life; perspective scales it around that
    const mid=camAt(o.at+dur/2),d0=Math.hypot(mid.pos[0]-p.x,mid.pos[1]-p.y,mid.pos[2]-p.z),zoom=Math.tan(mid.fov*Math.PI/360)/Math.tan(cam.fov*Math.PI/360);
    size*=Math.max(.6,Math.min(1.5,d0/Math.max(.1,cam.position.distanceTo(p))*zoom))}
  const tilt=o.tilt??(([...String(o.text)].reduce((n,c)=>n+c.charCodeAt(0),0)%2?1:-1)*3);
  const fade=clamp((o.at+dur-t)/.15),subSize=size*.52,gap=(size*.5+subSize*.62)/H*100;
  const main=title(o.text,x,y,size,o.color||'yellow',age,tilt),boxes=[main];
  if(o.sub)boxes.push(title(o.sub,x,y+gap,subSize,'cream',age-.12,tilt));
  for(const b of boxes){const half=b.offsetWidth*b.fit/2+30;b.style.left=Math.max(half,Math.min(W-half,x/100*W))+'px';
    if(anchored){const dy=b===main?0:gap/100*H;b.style.top=(Math.max(170,Math.min(1130,y/100*H))+dy)+'px'} // stay in frame, above the captions
    b.style.opacity=fade}
}
const card='background:#fdf3da;border:6px solid #1b1b1b;box-shadow:0 8px 0 rgba(27,27,27,.55);';
function project(v){const p=v.clone().project(cam);return{x:(p.x*.5+.5)*100,y:(-p.y*.5+.5)*100,behind:p.z>1}}
function where(o,t,dx=50,dy=20){if(o.on||o.world){const p=project(anchor(o,t));return[p.x,p.y,!p.behind]}return[o.x??dx,o.y??dy,true]}
function overlay(o,t){
  const age=t-o.at,left=o.at+(o.dur||1.2)-t,pop=back(clamp(age/.22))*clamp(left/.1),at=(x,y,s=pop)=>`left:${x}%;top:${y}%;transform:translate(-50%,-50%) scale(${Math.max(0,s).toFixed(3)});white-space:nowrap;`;
  if(o.type==='title'||o.type==='tag')label(o,t);
  else if(o.type==='ff')el(at(50,o.y??11,1)+`opacity:${.65+.35*Math.sin(t*9)};width:130px;height:70px`,`<svg viewBox="0 0 130 70" width="130" height="70" fill="#fdf3da" stroke="#1b1b1b" stroke-width="7" stroke-linejoin="round"><path d="M6 6L62 35 6 64zM66 6l56 29-56 29z"/></svg>`);
  else if(o.type==='pill')el(at(o.x??50,o.y??12)+card+'border-radius:30px;padding:6px 30px;font-weight:800;font-size:54px;color:#1b1b1b',esc(o.text));
  else if(o.type==='label')el(at(o.x??50,o.y??10,1)+`display:flex;align-items:center;gap:14px;font-weight:800;font-size:40px;letter-spacing:2px;color:#fdf3da;-webkit-text-stroke:7px #1b1b1b;paint-order:stroke fill;opacity:${.92*clamp(age/.15)*clamp(left/.15)}`,`<span style="width:44px;height:44px">${ICONS.clock}</span>${esc(o.text)}`);
  else if(o.type==='emote'){const[x,y,on]=where({on:o.on,offset:o.offset||[.24,2.02,0],world:o.world},t),s=o.size||86;if(on)el(at(x,y+Math.sin(age*9)*.25)+`width:${s}px;height:${s}px`,ICONS[o.icon]||ICONS.question)}
  else if(o.type==='icon'){const[x,y,on]=where(o,t,50,28),s=o.size||170;if(on)el(at(x,y)+`width:${s}px;height:${s}px`,ICONS[o.icon]||ICONS.exclaim)}
  else if(o.type==='badge'){const[x,y,on]=where(o,t,50,24),s=o.size||128;if(!on)return;const inner=ICONS[o.icon]||`<div style="font-weight:800;font-size:${s*.55}px;text-align:center;line-height:${s-12}px">${esc(o.icon||'!')}</div>`;
    el(at(x,y)+card+`width:${s}px;height:${s}px;border-radius:50%;box-sizing:border-box`,`<div style="position:absolute;inset:${ICONS[o.icon]?s*.14:0}px">${inner}</div>${o.crossed?`<div style="position:absolute;inset:-6px">${ICONS.no}</div>`:''}`)}
  else if(o.type==='bubble'){const[x,y,on]=where(o,t,50,26);if(!on)return;const d=el(at(x,y)+'width:250px;height:230px');
    el('inset:0 0 50px 0;background:#fdfaf2;border:6px solid #1b1b1b;border-radius:46%',`<div style="position:absolute;inset:28px 45px">${ICONS[o.icon]||`<div style="font:800 66px Poppins;text-align:center">${esc(o.text||'?')}</div>`}</div>`,d);
    for(const[l,tp,s]of[[62,188,34],[42,218,20]])el(`left:${l}px;top:${tp}px;width:${s}px;height:${s}px;background:#fdfaf2;border:5px solid #1b1b1b;border-radius:50%`,'',d)}
  else if(o.type==='counter'){const[x,y,on]=where(o,t,50,16);if(!on)return;const d=el(at(x,y)+'width:240px;height:200px');
    el('left:0;top:70px;width:240px;height:130px',`<svg viewBox="0 0 240 130" stroke="#1b1b1b" stroke-width="6" stroke-linejoin="round"><rect x="14" y="44" width="212" height="70" rx="14" fill="#c98b55"/><path d="M14 56q18 24 36 0t36 0 36 0 36 0 36 0 32 0V46q0-14-16-14H30q-16 0-16 14z" fill="#f48fb1"/><ellipse cx="120" cy="116" rx="114" ry="10" fill="#eee4cf"/></svg>`,d);title(o.value,x,y-1.2,104,'yellow',age)}
  else if(o.type==='rec'){const s=el('inset:0;opacity:'+clamp(age/.12));const c='position:absolute;width:110px;height:110px;border-color:#fff;border-style:solid;';
    el(c+'left:60px;top:250px;border-width:9px 0 0 9px','',s);el(c+'right:60px;top:250px;border-width:9px 9px 0 0','',s);el(c+'left:60px;bottom:420px;border-width:0 0 9px 9px','',s);el(c+'right:60px;bottom:420px;border-width:0 9px 9px 0','',s);
    el('left:100px;top:290px;font:800 46px Poppins;color:#fff;display:flex;align-items:center;gap:16px',`<span style="width:30px;height:30px;border-radius:50%;background:#e8392f;opacity:${Math.floor(t*2)%2?1:.25}"></span>REC`,s);
    el('right:100px;top:290px;font:600 40px Poppins;color:#fff',new Date(Math.floor(age*1000)).toISOString().slice(14,22),s)}
  else if(o.type==='fade'){const q=clamp(age/(o.dur||.6));el(`inset:0;background:${o.color||'#fffaf0'};opacity:${Math.pow(Math.sin(Math.PI*q),.7).toFixed(3)}`)}
  else if(o.type==='flash')el(`inset:0;background:${o.color||'#fff'};opacity:${(.85*clamp(1-age/(o.dur||.25))).toFixed(3)}`);
  else if(o.type!=='inset')throw new Error('unknown overlay '+o.type);
}

// ---------- render ----------
function pass(camera,rt,round,blur,focus,dst=[0,0,W,H]){
  R.setRenderTarget(rt.c);R.render(scene,camera);
  const hidden=[];scene.traverse(o=>{if((o.isMesh||o.isLine)&&o.visible&&(o.material.isMeshBasicMaterial||o.material.transparent||o.userData.noInk)){o.visible=false;hidden.push(o)}}); // unlit/see-through: no ink edges
  const bg=scene.background;scene.background=null;scene.overrideMaterial=normalMat;R.setRenderTarget(rt.n);R.render(scene,camera);scene.overrideMaterial=null;scene.background=bg;hidden.forEach(o=>o.visible=true);
  const u=pm.uniforms;u.c.value=rt.c.texture;u.n.value=rt.n.texture;u.d.value=rt.n.depthTexture;u.px.value.set(1/rt.w,1/rt.h);u.size.value.set(rt.w,rt.h);u.blur.value=blur;u.focus.value=focus;u.round.value=round;
  R.setRenderTarget(null);R.setViewport(...dst);R.autoClear=false;R.render(qs,qc);R.autoClear=true;R.setViewport(0,0,W,H);
}
function inset(o,t){ // rounded picture-in-picture card showing another viewpoint of the same world
  const age=t-o.at,s=clamp(back(clamp(age/.25)),0,1.2)*clamp((o.at+(o.dur||2)-t)/.12);if(s<=.02)return;
  const bw=o.w||520,bh=o.h||520,w=Math.round(bw*s),h=Math.round(bh*s),cx=(o.x??50)/100*W,cy=(o.y??23)/100*H;
  let rt=insets.get(o);if(!rt){rt=makeRT(bw,bh);insets.set(o,rt)}
  const c=new THREE.PerspectiveCamera(o.fov||34,bw/bh,.05,200);
  let pos=o.pos,look=o.look;if(o.on){const a=anchor({on:o.on},t);pos=[a.x+pos[0],a.y+pos[1],a.z+pos[2]];look=[a.x+look[0],a.y+look[1],a.z+look[2]]}
  c.position.set(...pos);c.lookAt(...look);
  pass(c,rt,46,0,5,[Math.round(cx-w/2),Math.round(H-cy-h/2),w,h]);
  el(`left:${cx-w/2}px;top:${cy-h/2}px;width:${w}px;height:${h}px;box-sizing:border-box;border:9px solid #1b1b1b;border-radius:${46*s}px;box-shadow:0 10px 0 rgba(0,0,0,.35)`);
  if(o.title)title(o.title,o.x??50,(cy+h/2)/H*100,55*s,'cream',age-.1);
}

window.__seek=t=>{
  const grips=new Map();
  for(const x of actors){const s=actorState(x,t),g=x.g;g.visible=s.show;g.position.set(...s.pos);g.rotation.y=s.rot;g.scale.set(s.scale*s.sx,s.scale*s.sy,s.scale*s.sx);g.userData.state?.(s.state,t);poseActor(x,s,t);paint(x,s.xray,s.tint);
    if(s.grip){const q=grips.get(s.grip.who)||{targets:[null,null],weights:[0,0]};s.grip.targets.forEach((p,i)=>{if(p&&s.grip.w>q.weights[i]){q.targets[i]=p;q.weights[i]=s.grip.w}});grips.set(s.grip.who,q)}}
  // `hands: [x,y,z]` (world point) on a person key: both hands go there; `hands: null` lets go
  for(const x of actors){const s=actorState(x,t),pt=s.hands||s.lastHands;if(!pt||!x.g.userData.grip)continue;
    const k=EASE.sine(clamp((t-s.handsAt)/.3)),w=s.hands?k:1-k;if(w<=0)continue;
    const c=Math.cos(s.rot),n=Math.sin(s.rot),q=grips.get(x)||{targets:[null,null],weights:[0,0]};
    [-1,1].forEach((d,i)=>{q.targets[i]=new THREE.Vector3(pt[0]+d*.11*c,pt[1],pt[2]-d*.11*n);q.weights[i]=w});grips.set(x,q)}
  for(const[h,q]of grips){if(!h.g.userData.grip)throw new Error('hold: actor '+h.a.id+' has no hands');h.g.userData.grip(q.targets,q.weights)}
  world?.userData?.tick?.(t);
  const c=camAt(t);cam.position.set(c.pos[0]+Math.sin(t*.8)*.008,c.pos[1]+Math.sin(t*1.1+1)*.007,c.pos[2]);cam.fov=c.fov;cam.updateProjectionMatrix();cam.lookAt(...c.look);
  for(const s of V.fx||[])if(s.type==='shake'&&t>=s.at&&t<s.at+(s.dur||.5)){const k=(s.amp||.09)*(1-(t-s.at)/(s.dur||.5));cam.position.x+=Math.sin(t*71)*k;cam.position.y+=Math.sin(t*89+2)*k;cam.rotation.z+=Math.sin(t*57)*k*.12}
  for(const o of V.overlays||[])if((o.type==='tag'||o.type==='title')&&o.punch!==false){const q=(t-o.at)/.42;if(q>=0&&q<1){cam.fov*=1-(o.punch||.055)*Math.sin(Math.PI*Math.pow(q,.6))*(1-q*.5);cam.updateProjectionMatrix()}}
  cam.updateMatrixWorld();
  // keep the hero whole: if they are half out of frame, turn toward them (fades out for deliberate detail shots)
  const hero=V.hero&&actorBy(V.hero);if(hero&&hero.g.visible){
    const x=new THREE.Vector3(hero.g.position.x,hero.g.position.y+1.1*hero.g.scale.y,hero.g.position.z).project(cam);
    const over=Math.abs(x.x)-.64,w=clamp((1.75-Math.abs(x.x))/.45)*c.keep;
    if(x.z<1&&over>0&&w>0){const half=Math.tan(cam.fov*Math.PI/360)*cam.aspect;cam.rotateOnWorldAxis(new THREE.Vector3(0,1,0),-Math.sign(x.x)*Math.atan(over*half)*w);cam.updateMatrixWorld()}}
  if(hero&&hero.g.visible&&actorState(hero,t).anim!=='lie'){ // head above the frame: tilt up, unless it is a deliberate low detail shot
    const h=new THREE.Vector3(hero.g.position.x,hero.g.position.y+1.82*hero.g.scale.y,hero.g.position.z).project(cam),over=h.y-.8,w=clamp((2.0-h.y)/.45)*clamp((1.3-Math.abs(h.x))/.3)*c.keep;
    if(h.z<1&&over>0&&w>0){cam.rotateX(Math.atan(over*Math.tan(cam.fov*Math.PI/360))*w);cam.updateMatrixWorld()}}
  for(const e of effects){const tau=t-e.s.at,on=tau>=0&&tau<(e.s.dur??1e9);e.obj.visible=on;if(on){e.obj.position.copy(anchor(e.s,t));e.update(tau,t,cam)}}
  const night=(V.night||[]).reduce((m,[a,b,k=1])=>Math.max(m,k*clamp((t-a)/.4)*clamp((b-t)/.4)),0);
  vig.style.opacity=night;hemi.intensity=1.85-night*.8;sun.intensity=1.6-night*.95;
  scene.background.set(V.sky||'#93cbe8').lerp(new THREE.Color('#2a3766'),night);
  pass(cam,main,0,c.blur,Math.hypot(c.pos[0]-c.look[0],c.pos[1]-c.look[1],c.pos[2]-c.look[2]));
  ov.innerHTML='';
  for(const o of V.overlays||[])if(t>=o.at&&t<o.at+(o.dur||1.2)){if(o.type==='inset')inset(o,t);else overlay(o,t)}
  const g=(V.captions||[]).find(g=>t>=g.s&&t<g.e);
  if(g){const s=(.8+.2*EASE.out(clamp((t-g.s)/.066))).toFixed(3); // reference: pops from ~80 % in 4 frames at 60 fps
    el(`left:50%;top:68.5%;transform:translate(-50%,-50%) scale(${s});white-space:nowrap;font-weight:600;font-size:${V.captionSize||82}px;color:#fff;-webkit-text-stroke:11px #121010;paint-order:stroke fill`,esc(g.text))}
};
window.__kit=kit;
window.__ready=true;
